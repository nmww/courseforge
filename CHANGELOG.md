# Changelog

## v0.3 — 2026-08-04（借鉴 bento，强化示例与编辑灵活性）

- **🏠 示例画廊（打开即见）**：启动即弹出示例画廊，11 套跨学科示例课件（物理/数学/语文/英语/化学/生物/历史/信息技术/企业培训/AI 素养/空白），点「打开并编辑」即可载入编辑器在基础上改。预览页（GitHub Pages）用户一打开就能看到丰富示例。
- **示例课件从 3 套扩到 11 套**：每套均为完整多页课件（封面 + 内容 + 预填互动），覆盖答题 / 投票 / 拖拽三类原生互动组件。
- **声明式示例构建器**：`buildExample(spec)` + `sCover/sContent` + `mkQuiz/mkVote/mkDrag` 工厂，新增示例只需写数据 spec，便于持续扩充。
- **🌐 `window.CourseForge` 编程接口（借鉴 bento 的 `window.bento` 表面）**：暴露 `getDoc() / loadDoc() / openExample() / examples() / addPage / addEl`，便于 WorkBuddy/外部脚本编排整本课件，提升编辑灵活性（AI 从"做互动素材"升级为"可指挥课件编排"，仍不把 PPT 解析塞进 WorkBuddy）。
- 顶部新增「🏠 示例画廊」按钮，可随时重开画廊；原「📚 模板库」「✨ 示例课件」入口保留。

## v0.2 — 2026-08-04

- **模板库**：内置「超能AI工坊·第04单元 点亮创意表达」「浮力示例」「空白课件」三套模板。
- **版本与备份管理**：一键「备份当前」可编辑源文件（localStorage 快照，可回滚），支持导出 / 导入 `.cfbak` 备份包。
- **组件权限开关**：每个互动容器可单独开启「摄像头 / 麦克风 / 允许同源」。
- **内置组件离线插入**：答题 / 投票 / 拖拽三类合规 H5，离线即用。
- **Widget 主题与生命周期**：渲染互动 iframe 时注入 `--cf-*` 主题变量，翻页发 `cf:activate`，接收 `cf:event` / `cf:ready` / `cf:error`。
- **iframe 同源修复**：互动 HTML 默认放开 `allow-same-origin`，解决导出课件后 `localStorage` 等被沙箱拦截、点击无反应的问题。
- **手动导入本地 HTML**：工具栏「📂 导入本地HTML」支持直接把写好的 HTML 网页放进容器。

## v0.1 — 初始原型

- 离线单文件编辑器骨架（Fabric.js 画布 + 分层渲染）。
- PPT 标准化导入（pptxjs）。
- 本地 WorkBuddy WebSocket 通信协议（端口 7788）与 `workbuddy-bridge.js` 参考实现。
- 内置 Mock 生成器，未接 WorkBuddy 也能体验互动。
- `build_singlefile.js` 生成真·单文件版 `CourseForge.standalone.html`。
- `WIDGET_SPEC.md` 互动组件规范 v0.1。
