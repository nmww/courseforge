const { chromium } = require('/root/.nvm/versions/node/v22.13.1/lib/node_modules/playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const url = 'file://' + path.resolve('index.html');
  const errors = [];
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);

  await page.click('#btnDemo');
  await page.waitForTimeout(300);

  // 切到第2页（含交互容器）
  await page.$$eval('#pageList .pg', els => els[1].click());
  await page.waitForTimeout(200);
  const hasInter = await page.$('#stage .el.interaction');
  console.log('page2 has interaction el:', !!hasInter);

  // 选中交互容器
  await page.evaluate(() => {
    const el = document.querySelector('#stage .el.interaction');
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
  });
  await page.waitForTimeout(150);
  const hasGenBtn = await page.$('#genBtn');
  console.log('gen button present after select:', !!hasGenBtn);

  // 生成（Mock）
  if (hasGenBtn) {
    await page.click('#genBtn');
    await page.fill('#genPrompt', '做一个浮力知识点的选择题小测验');
    await page.click('#genGo');
    await page.waitForTimeout(1200);
    const sd = await page.$eval('#stage .el.interaction iframe', f => f.getAttribute('srcdoc') || '');
    console.log('iframe srcdoc len:', sd.length, '| contains quiz:', sd.includes('小测验'));
  }

  // 捕获“导出课件包”下载
  const [ dlexp ] = await Promise.all([
    page.waitForEvent('download', { timeout: 5000 }).catch(()=>null),
    page.click('#btnExport')
  ]);
  let expOk=false;
  if (dlexp) {
    const p = '/tmp/课件.html'; await dlexp.saveAs(p);
    const t = fs.readFileSync(p,'utf8');
    expOk = t.includes('离线课件') && t.includes('var DATA') && t.includes('requestFullscreen');
    console.log('export file bytes:', t.length, '| valid player:', expOk);
  } else console.log('export: no download captured');

  // 捕获“保存工程”下载
  const [ dlsv ] = await Promise.all([
    page.waitForEvent('download', { timeout: 5000 }).catch(()=>null),
    page.click('#btnSave')
  ]);
  let svOk=false;
  if (dlsv) {
    const p='/tmp/工程.json'; await dlsv.saveAs(p);
    const d=JSON.parse(fs.readFileSync(p,'utf8'));
    svOk = d.pages && d.pages.length===3 && d.pages[1].elements.some(e=>e.type==='interaction' && e.html && e.html.length>0);
    console.log('save json pages:', d.pages.length, '| interaction got html:', svOk);
  } else console.log('save: no download captured');

  await browser.close();
  console.log('\n=== ERRORS ('+errors.length+') ==='); errors.forEach(e=>console.log(e));
  console.log(errors.length===0 && expOk && svOk ? '\n✅ ALL CHECKS PASSED' : '\n⚠️ CHECK RESULT');
})();
