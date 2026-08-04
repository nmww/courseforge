<h1 align="center">CourseForge · 把 PPT 课件升级成「可互动的网页课件」</h1>

<p align="center">
  <b>一个离线单文件 HTML 编辑器</b> —— 把传统 PPT 变成「基础层 + AI 互动层」的网页课件，<b>离线、零安装、零服务器</b>，配合本地 WorkBuddy 一键生成互动 H5。
</p>

---

> 🌐 **在线体验（无需下载，浏览器直接打开）：[courseforge 在线版](https://nmww.github.io/courseforge/)**
> 基础编辑、PPT 导入、内置互动组件（答题 / 投票 / 拖拽）即开即用；「调用 WorkBuddy 生成新互动」需本机运行 WorkBuddy。

**10 秒上手：** 双击打开 [`course-editor/CourseForge.standalone.html`](course-editor/CourseForge.standalone.html)（或 `index.html`）→ 选一套模板 / 导入你的 PPT → 在需要互动的页面拖一个「🌐 HTML 交互容器」→ 点「调用 WorkBuddy 生成」或直接「插入内置组件」。全程不需要装任何软件，断网也能用。

**下载即用：** 把整个仓库（或只取 `course-editor/` 文件夹）拷到任意电脑即可。分发给学生时，导出「离线课件包」单 HTML，U 盘 / 微信发送，解压直接打开，**断网可运行**。

---

## 为什么做这个（Why this exists）

老师的课件长期被困在两个极端之间：

- **PPT 很好编辑，但动不起来** —— 想插个答题、仿真、摄像头检测？PPT 做不到，只能另开网页、另切窗口。
- **网页互动很灵活，但失控** —— 把课件整体交给 AI 去转，排版错乱、版本混乱、AI 不可控，老师反而不敢改。

CourseForge 走中间路线，核心是一个**分层设计**：

- **底层基础层（固定、可控）**：PPT 导入的文字 / 图表 / 图片，或栅格化后的图片，不受 AI 影响，永久可编辑。
- **上层互动层（可替换）**：AI 生成的 HTML 交互容器是独立图层，可增删改、可清空重生成，**一键删除不破坏课件主体**。

> 它不把复杂的 PPT 转换逻辑塞进 AI 助手 —— WorkBuddy 只负责「生成互动 HTML 素材」这一件单一职责。课件编辑、PPT 解析、排版统一全部交给这个离线编辑器。这样老师操作简单、管控统一、迭代成本低。

## 里面有什么（What's inside）

| 能力 | 说明 |
|---|---|
| **PPT 标准化导入** | 内置统一解析内核（pptxjs），字体 / 尺寸 / 图层渲染规则全局锁定；导入后提供「全局统一样式」一键抹平不同 PPT 的风格差异。 |
| **分层课件模型** | 基础层（PPT 内容）+ 互动层（HTML 容器）完全解耦。AI 出错 = 删一个互动框，主体毫发无损。 |
| **拖拽式画布** | 仿 PPT 操作：左侧幻灯片缩略图增删页、中间主画布拖拽排版、任意元素都是图层。 |
| **AI 互动生成** | 选中容器 → 调用本地 WorkBuddy → 输入需求生成互动 H5 → 预览确认后回填；支持重生成 / 更换 / 清空 / 复制复用。 |
| **内置离线组件** | 答题 / 投票 / 拖拽三类合规 H5 离线即用，无需联网、无需 WorkBuddy，打开就看效果。 |
| **本地安全通信** | 编辑器与 WorkBuddy 通过本地 WebSocket（`127.0.0.1`）通信，AI **只回传 HTML 片段**，不持有完整课件，数据全程不上云。 |
| **工程 / 导出分离** | 「保存工程」= JSON（便于二次编辑）；「导出课件包」= 单 HTML（互动内联为 iframe `srcdoc`，便于离线分发）。 |
| **真·单文件** | `CourseForge.standalone.html` 把所有 JS/CSS 内联，零外部依赖，双击即开，适合统一下发给所有老师。 |

## 与 AI 协作（Use it with AI）

CourseForge 的互动内容由**本地 WorkBuddy** 生成，二者通过本地 WebSocket 通信（仅本机 `127.0.0.1`，默认 `ws://127.0.0.1:7788`）。

编辑器发请求：

```json
{
  "type": "generate",
  "requestId": 1,
  "prompt": "做一个浮力知识点的选择题小测验，3道题",
  "theme": { "primary": "#2563eb", "bodyFont": "Microsoft YaHei" },
  "size": { "w": 340, "h": 200 }
}
```

WorkBuddy 回传自包含的 HTML 片段（内联 CSS/JS，可离线 `srcdoc` 加载）：

```json
{ "type": "result", "requestId": 1, "title": "浮力小测验", "html": "<!doctype html>…完整自包含HTML…" }
```

- 未连接 WorkBuddy 时，内置 **Mock 生成器** 按关键词返回可用的答题 / 投票 / 拖拽小游戏，先体验后接入。
- 互动组件遵循 [`WIDGET_SPEC.md`](course-editor/WIDGET_SPEC.md)：接收 `--cf-*` 主题变量、响应 `cf:activate/deactivate` 生命周期、回传 `cf:event`。
- 给 AI 助手的完整集成指南见 [`docs/agents.md`](docs/agents.md)。

## 架构一句话（Architecture）

`course-editor/index.html` 是编辑器主体（Fabric.js 拖拽画布 + 分层渲染），PPT 解析走浏览器端 pptxjs，互动容器用受控 `iframe sandbox` 加载 WorkBuddy 生成的 H5；`build_singlefile.js` 把依赖内联成 `CourseForge.standalone.html`；`workbuddy-bridge.js` 是 WorkBuddy 侧 WebSocket 服务端的参考实现。详见 [`course-editor/README.md`](course-editor/README.md)。

## 安全防护（Security model）

- 互动 iframe 默认 `sandbox="allow-scripts allow-forms allow-popups allow-modals allow-same-origin"`；需要摄像头 / 麦克风时，老师在容器属性里**显式开启**「摄像头 / 麦克风 / 允许同源」，开启后追加 `allow-same-origin` 与 `allow="camera; microphone"`。
- AI 生成的内容只存在独立容器，**不写入底层基础层**；出错一键清空即可，不污染课件主体。
- 编辑器与 WorkBuddy 的通信仅限本机回环地址，互动素材生成后立刻回传，AI 不持有完整课件数据。

## 从源码构建（Build from source）

只需 Node（无需后端）：

```bash
cd course-editor
node build_singlefile.js     # → 重新生成 CourseForge.standalone.html（所有 JS/CSS 内联，零外部依赖）
```

`_smoke.cjs` 是 Playwright 冒烟测试（开发用，可删）。

## 目录结构（Layout）

```
courseforge/
├── README.md                      # 本文档（产品介绍）
├── README_EN.md                   # English version
├── LICENSE                        # MIT
├── CHANGELOG.md
├── assets/
│   └── tip-qrcode.png             # 微信打赏二维码
├── course-editor/                 # 编辑器本体（产品 + 开发文件）
│   ├── index.html                 # 编辑器主体（双击即用，引用 libs/）
│   ├── CourseForge.standalone.html# 真正单文件版（依赖内联，统一分发用）
│   ├── libs/                      # 离线依赖（jquery/d3/jszip/pptxjs 等）
│   ├── widgets/                   # 内置合规组件（quiz/vote/drag）+ 提示词框架
│   ├── build_singlefile.js        # 内联依赖 → 重新生成单文件版
│   ├── workbuddy-bridge.js        # WorkBuddy 侧 WS 服务端参考实现
│   ├── WIDGET_SPEC.md             # 互动组件规范 v0.1
│   └── README.md                  # 开发 / 架构 / 协议详细说明
└── docs/
    ├── agents.md                  # 给 AI / WorkBuddy 的集成指南
    └── borrowing-bento.md         # 竞品 Bento 的借鉴分析（设计参考）
```

## 路线图（Roadmap）

- **PPT 导入栅格化**：用 LibreOffice Headless 把每页转 PNG 作为基础层，保真度与离线稳定性远超浏览器端 DOM 渲染。
- **原生图表元素**：参考 Bento 的零依赖图表引擎，让老师免写代码出内嵌 SVG 图表。
- **AI 编排 API**：暴露 `window.courseforge` 脚本化表面（doc / loadDoc / validate），让 WorkBuddy 从「做素材」升级为「编排整本课件」。
- **互动模板市场**：把优质 H5 沉淀为可复用模板，单独导出 / 导入。
- **文档即文件**：让导出课件包内嵌工程 JSON，双击即可回编辑器二次编辑。

## 致谢与参考（Acknowledgments & References）

本项目在设计与开发过程中参考了以下优秀开源项目，特此致谢：

| 项目 | 参考/借鉴内容 | 许可证 |
|---|---|---|
| [nyblnet/bento](https://github.com/nyblnet/bento) | 编辑器 UI 交互范式（缩略图预览、示例画廊、放映模式）、斜杠命令菜单、主题令牌等设计思路 | MIT |
| [pptxjs](https://github.com/nickmoss404/pptxjs) | 浏览器端 PPTX 文件解析渲染核心 | MIT |
| [Fabric.js](http://fabricjs.com/) | 画布拖拽、图层管理、对象序列化 | MIT |
| [jQuery](https://jquery.com/) | DOM 操作与事件处理 | MIT |
| [D3.js](https://d3js.org/) | 数据可视化绑定（图表/时间轴等组件底层） | BSD-3-Clause |
| [JSZip](https://stuk.github.io/jszip/) | PPTX ZIP 包解析 | MIT / GPLv3 |

> **著作权声明**：如果您在项目中引用了 CourseForge 的代码或设计思路，请在您的项目中保留本仓库链接及上述致谢信息，注明参考来源。尊重原创，共同推动教育工具生态发展。

## 参与贡献（Contributing）

欢迎每一位对教育工具有热情的开发者参与！您可以通过以下方式参与：

- 💡 **提出优化建议** —— 在 [Issues](https://github.com/nmww/courseforge/issues) 中提交功能建议或改进思路。
- 🐛 **反馈问题** —— 发现 Bug 请提 Issue，附上复现步骤和截图。
- 💬 **讨论交流** —— 在 [Discussions](https://github.com/nmww/courseforge/discussions) 中分享使用心得、教学场景或技术方案。
- 🔧 **提交 PR** —— 欢迎 Fork 后提交 Pull Request，我们会在第一时间 Review。

> 本项目面向教育场景，特别欢迎一线教师提出真实教学中的痛点与需求——你们的声音是产品迭代的最高优先级。

## ☕ 打赏支持（Support the Project）

如果 CourseForge 对你的教学工作有帮助，欢迎打赏鼓励持续创作！

<p align="center">
  <img src="assets/tip-qrcode.png" alt="微信打赏" width="160" />
</p>
<p align="center">
  <small>微信扫一扫 · 每一份打赏都是创作的动力 🙏</small>
</p>

## License

CourseForge 基于 [MIT License](LICENSE) 开源 —— © 2026 The CourseForge authors。内置运行时组件（jQuery、D3、JSZip、pptxjs、Fabric.js）各自保留其开源许可证。
