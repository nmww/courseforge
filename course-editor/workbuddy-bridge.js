#!/usr/bin/env node
/**
 * WorkBuddy 侧 · 本地 WebSocket 桥接服务端（参考实现）
 * ---------------------------------------------------------------
 * 职责（单一）：接收编辑器发来的「生成互动 HTML」请求，
 * 调用大模型产出自包含的互动页面，回传给编辑器。
 * 不接收/不存储课件其它内容，只拿 prompt + 尺寸主题，回传 HTML 片段。
 *
 * 协议见 README 第四节。
 *
 * 依赖：npm i ws
 * 运行：node workbuddy-bridge.js
 *       （可选）export LLM_ENDPOINT=...  LLM_API_KEY=...  LLM_MODEL=...
 *        未配置时返回占位互动页，便于联调。
 */
const { WebSocketServer } = require('ws');

const PORT = 7788;
const HOST = '127.0.0.1';

const wss = new WebSocketServer({ host: HOST, port: PORT });
console.log(`[WorkBuddy-bridge] listening on ws://${HOST}:${PORT}`);

wss.on('connection', (ws) => {
  console.log('[WorkBuddy-bridge] editor connected');
  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (msg.type !== 'generate') return;

    const rid = msg.requestId;
    const send = (m) => ws.send(JSON.stringify({ ...m, requestId: rid }));

    try {
      send({ type: 'progress', message: 'WorkBuddy 正在生成互动页面…' });
      const html = await generateHTML(msg.prompt, msg.theme, msg.size);
      send({ type: 'result', title: (msg.prompt || '互动').slice(0, 20), html });
      console.log(`[ok] request ${rid} generated (${html.length} bytes)`);
    } catch (e) {
      send({ type: 'error', message: String(e && e.message || e) });
      console.error(`[err] request ${rid}:`, e);
    }
  });
  ws.on('close', () => console.log('[WorkBuddy-bridge] editor disconnected'));
});

/**
 * 生成自包含的互动 HTML。
 * 真实接入：当配置了 LLM_ENDPOINT + LLM_API_KEY，调用大模型，
 * 要求模型只返回 <!doctype html> 开头的完整自包含页面。
 * 未配置：返回占位互动页，便于联调。
 */
async function generateHTML(prompt, theme = {}, size = { w: 320, h: 200 }) {
  const endpoint = process.env.LLM_ENDPOINT;
  const key = process.env.LLM_API_KEY;
  if (endpoint && key) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.LLM_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: '你是课件互动页面生成器。只输出一个完整、自包含的 HTML 页面（内联 CSS/JS，不引用外部资源），可直接用 iframe srcdoc 渲染。主题色：' + (theme.primary || '#2563eb') },
          { role: 'user', content: prompt }
        ],
        temperature: 0.6
      })
    });
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || '';
    // 抽取首个 <!doctype html> … </html>
    const m = text.match(/<!doctype html[\s\S]*<\/html>/i);
    return (m ? m[0] : text).trim();
  }
  // 占位实现：按关键词返回可演示互动
  const p = (prompt || '').toLowerCase();
  if (p.includes('投票') || p.includes('调查')) return tplVote(prompt);
  if (p.includes('配对') || p.includes('拖拽') || p.includes('分类')) return tplDrag(prompt);
  return tplQuiz(prompt);
}

function tplQuiz(p) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  body{margin:0;font-family:'Microsoft YaHei';background:#f8fafc;color:#0f172a;display:flex;align-items:center;justify-content:center;height:100%;padding:14px;box-sizing:border-box}
  .q{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:16px;width:100%;box-shadow:0 4px 16px rgba(0,0,0,.06)}
  h3{margin:0 0 10px;font-size:15px}.opt{padding:8px 10px;border:1px solid #e5e7eb;border-radius:8px;margin:6px 0;cursor:pointer;font-size:13px}
  .opt:hover{background:#eff6ff}.opt.ok{background:#dcfce7;border-color:#16a34a}.opt.no{background:#fee2e2;border-color:#dc2626}
  .bar{height:6px;background:#e5e7eb;border-radius:4px;margin-top:10px;overflow:hidden}.bar>i{display:block;height:100%;background:#16a34a;width:0;transition:.4s}</style></head><body>
  <div class="q"><h3>📝 ${esc(p)}</h3>
  <div class="opt" onclick="answer(this,true)">A. 正确选项</div>
  <div class="opt" onclick="answer(this,false)">B. 干扰项</div>
  <div class="opt" onclick="answer(this,false)">C. 干扰项</div>
  <div class="bar"><i id="b"></i></div></div>
  <script>function answer(o,ok){document.querySelectorAll('.opt').forEach(x=>x.style.pointerEvents='none');o.classList.add(ok?'ok':'no');if(ok){document.getElementById('b').style.width='100%';setTimeout(()=>alert('🎉 答对了！'),200);}else setTimeout(()=>alert('再想想~'),200);}<\/script></body></html>`;
}
function tplVote(p) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:'Microsoft YaHei';background:#eef2ff;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:10px;padding:14px;box-sizing:border-box}
  h3{margin:0;font-size:15px;color:#1e3a8a}.b{display:flex;gap:14px}.v{padding:14px 22px;border-radius:12px;background:#fff;border:2px solid #2563eb;cursor:pointer;font-size:22px}.v:hover{background:#dbeafe}.s{font-size:12px;color:#64748b}</style></head><body>
  <h3>🗳 ${esc(p)}</h3><div class="b"><div class="v" onclick="this.nextElementSibling.textContent=+this.nextElementSibling.textContent+1">👍 <span class="s">0</span></div><div class="v" onclick="this.nextElementSibling.textContent=+this.nextElementSibling.textContent+1">👎 <span class="s">0</span></div></div></body></html>`;
}
function tplDrag(p) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:'Microsoft YaHei';background:#f0fdf4;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:12px;padding:14px;box-sizing:border-box}
  h3{margin:0;font-size:15px;color:#166534}.row{display:flex;gap:10px}.chip{padding:10px 14px;background:#fff;border:2px solid #16a34a;border-radius:10px;cursor:grab;font-size:14px}
  .drop{width:120px;height:60px;border:2px dashed #16a34a;border-radius:10px;display:flex;align-items:center;justify-content:center;color:#16a34a;font-size:12px}</style></head><body>
  <h3>🔀 ${esc(p)}</h3><div class="row"><div class="chip" draggable="true">卡片A</div><div class="chip" draggable="true">卡片B</div></div>
  <div class="row"><div class="drop" ondragover="event.preventDefault()" ondrop="this.textContent='✓'">区域1</div><div class="drop" ondragover="event.preventDefault()" ondrop="this.textContent='✓'">区域2</div></div>
  <script>document.querySelectorAll('.chip').forEach(c=>c.ondragstart=e=>e.dataTransfer.setData('t',c.textContent));<\/script></body></html>`;
}
function esc(s){ return String(s).replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])); }
