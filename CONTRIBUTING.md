# 贡献指南（Contributing to CourseForge）

欢迎参与 CourseForge 的开发！这是一个**离线单文件网页课件编辑器**，目标是把传统 PPT 升级成「基础层 + AI 互动层」的可互动网页课件。

## 本地开发
无需后端，只需 Node：

```bash
cd course-editor
node build_singlefile.js      # 重新生成 CourseForge.standalone.html（依赖内联，零外部依赖）
```

`_smoke.cjs` 是 Playwright 冒烟测试（开发用，可删）。

## 代码布局
- `course-editor/`：编辑器本体（Fabric.js 拖拽画布 + 分层渲染）
  - `index.html`：开发版（引用 `libs/`）
  - `CourseForge.standalone.html`：真正单文件分发版（统一下发给老师用）
  - `libs/`：离线依赖（jQuery / D3 / JSZip / pptxjs / Fabric 等）
  - `widgets/`：内置合规互动组件（quiz / vote / drag）+ 提示词框架
  - `WIDGET_SPEC.md`：互动组件规范 v0.1
  - `workbuddy-bridge.js`：WorkBuddy 侧 WebSocket 服务端参考实现
- `docs/`：给 AI / WorkBuddy 的集成指南（`agents.md`）、对标项目 Bento 的借鉴分析（`borrowing-bento.md`）

## 互动组件规范
新增内置组件请遵循 [`course-editor/WIDGET_SPEC.md`](course-editor/WIDGET_SPEC.md)：
接收 `--cf-*` 主题变量、响应 `cf:activate/deactivate` 生命周期、回传 `cf:event`。
组件必须是**自包含 HTML**（内联 CSS/JS），可离线以 `iframe srcdoc` 加载。

## 与 WorkBuddy / AI 协作
编辑器与本地 WorkBuddy 通过 `127.0.0.1` WebSocket 通信，AI 只回传 HTML 片段，不持有完整课件。
集成协议见 [`docs/agents.md`](docs/agents.md)。

## 提交 PR
1. Fork 并新建分支（`feat/xxx` / `fix/xxx`）。
2. 保持 `CourseForge.standalone.html` 由 `build_singlefile.js` 生成，**不要手改产物**。
3. 在 `CHANGELOG.md` 记录变更。
4. 发起 PR，描述清楚「为什么」和「改了什么」。

规划中的方向见 README 的 Roadmap 与 [`docs/borrowing-bento.md`](docs/borrowing-bento.md)（我们对标项目 Bento 的借鉴清单，含图表引擎、文档即文件、AI 编排 API 等升级路线）。
