# CourseForge × Bento 对比分析报告

> 分析对象：`nyblnet/bento`（用户下载的 `bento-main.zip`，约 8.4MB 源码）
> 分析目的：找出可借鉴/可借用的能力，完善我们的离线网页课件编辑器 CourseForge
> 状态：**仅分析，未改动 CourseForge 任何代码**（按你的要求，先讨论再决定升级）

---

## 一、Bento 是什么

Bento 是一个"**单个 HTML 文件 = 文档 + 查看器 + 编辑器**"的 PowerPoint 替代品。它的核心哲学是：文件自己保存自己（self-saving），不需要服务器、不需要后端，双击即开。

| 维度 | Bento | CourseForge（我们） |
|---|---|---|
| 载体 | 单个 HTML 文件，内置全部 JS/CSS | 单 HTML 文件（standalone 版已实现） |
| 内容模型 | 纯文本 JSON 块 `<script id="bento-doc">` | JS 内存对象（App.doc），JSON 工程文件 |
| 画布交互 | `moveable` + `selecto`（拖拽/缩放/旋转/橡皮筋多选） | `Fabric.js`（拖拽/缩放） |
| 原生元素 | text/shape/image/svg/**chart**/table/media | text/image/shape/interaction(iframe 容器) |
| AI 集成 | `window.bento.doc` / `loadDoc()` 可被 AI 直接读写 | 本地 WorkBuddy WebSocket 仅生成交互 H5 |
| 图表 | 零依赖 `charts-lite` 自研引擎 | 无（靠老师自己写进 HTML） |
| 动画 | fx：fade/slide/countUp/kenburns/motion-path + morph 跨页变形 | 无（PPT 原生动画按图层保留） |
| 自保存 | 启动快照 shell + 替换 `#bento-doc` + `<` 转义 | 工程文件另存 + 导出离线课件包 |
| 版本历史 | IndexedDB 自动保存 + 版本快照 | 无 |
| 协作/加密 | E2EE CRDT 实时协作、签名自更新 | 无（不需要） |

---

## 二、Bento 的 7 个可借鉴点（逐条对照）

### ① 纯文本 JSON 文档模型 + 自保存机制 ⭐⭐⭐（最高价值）

Bento 把整份文档存成文件里一个**明文 JSON 脚本块**：

```html
<script type="application/bento+json" id="bento-doc">
{ "title":"...", "slides":[ ... ] }
</script>
```

**自保存的巧妙做法**（已读 `kernel/src/save.ts` 确认）：
- 启动时 `capturePristine()` 把整个 `<html>` 克隆一份作"纯净外壳"；
- 保存时只把新的 JSON 拼回 `#bento-doc` 块，其余外壳原封不动；
- 写回时对 `<` 做 `\u003c` 转义，保证 JSON 不会包含 `</script>` 破坏文件；
- 优先用 File System Access API 直接改写原文件，失败则回退到下载。

> **对我们的启发**：我们目前"工程文件 = 另存的 JSON"和"课件包 = 导出的 HTML"是**两套路径**。可以借鉴 Bento 把"文档即文件"——让 CourseForge 导出的课件包本身也能被重新打开编辑（最少改动：课件包内嵌一份 `<script id="cf-doc">` 工程 JSON，双击即可回到编辑器）。这能直接消灭你之前遇到的"导出后无法再编辑"痛点。

### ② `window.bento` 脚本化表面（AI 可读写文档）⭐⭐⭐

Bento 在 `main.ts` 暴露了一个稳定的编程接口（已读源码确认）：

```ts
window.bento = {
  doc,                       // 当前文档对象
  loadDoc(json: string): boolean,   // 用 JSON 字符串整体替换文档（可撤销）
  validate(doc?),            // 只读校验：溢出/越界/坏链接/图表选项
  measure(textSpec),         // 预排版：先量文字高度再下笔，避免反复调试
  serialize(),               // 序列化当前文件
  updates: { check(), build(), apply() },  // 自更新
  sync: { share(), peers() },// 协作
}
```

AI 集成有两种模式（`docs/agents.md`）：
1. **文件直接编辑**：AI 就地改 `#bento-doc` 的 JSON（`<` 转义后）；
2. **对话往返**：AI 调 `window.bento.doc` 读取、`loadDoc(json)` 写回，且**写回可撤销**。

> **对我们的启发**：这正是我们"WorkBuddy 联动"可以升级的方向。现在 WorkBuddy 只负责**生成交互 H5 片段**。可以借鉴 Bento 暴露 `window.courseforge` 表面，让 WorkBuddy 不仅能生成交互，还能：
> - 读取当前课件结构（`cf.doc`）做"按章节批量插入答题页"；
> - 用 `cf.loadDoc()` 整体替换/重排（带撤销），避免逐框手动拖；
> - 生成前用 `cf.validate()` 自查排版是否溢出。
> 这把 AI 从"只能做交互素材"升级成"能指挥整本课件编排"，但**仍不把 PPT 解析塞进 WorkBuddy**，符合你定的 Plan B 分层原则。

### ③ 画布交互：moveable + selecto ⭐⭐

Bento 用 `moveable`（拖拽/缩放/旋转/贴边吸附）配 `selecto`（点击 + 橡皮筋框选多选），在 `slides/src/editor/canvas.ts` 接线。

> **对我们的启发**：我们目前用 `Fabric.js`，能力够用且已稳定。Bento 的方案在"框选多选 + 旋转 + 吸附"上更顺手，但**替换画布引擎风险高、收益中等**。建议：**先不动 Fabric**，只补"框选多选 + 网格吸附"两个高频缺失点（Fabric 自带 group/align，无需换库）。

### ④ fx 动画 + morph 跨页变形 ⭐⭐

Bento 元素带 `fx` 字段：进入动画（fade/slide）、`countUp`（数字滚动）、`kenburns`（缓慢推拉）、`motion-path`（沿路径运动），以及 `morph`（同 `morphId` 元素跨页平滑变形）、`showOnHover`。

> **对我们的启发**：课件里"数字滚动 / 强调动画"很实用。但 PPT 导入后我们已有底层动画，**重复造动画引擎收益有限**。建议：只补一个轻量 `countUp` + `kenburns`（用于图片教学素材），morph 暂不做。

### ⑤ 零依赖 charts-lite 图表引擎 ⭐⭐⭐

Bento 自研 `kernel/src/charts.ts`（约 35KB，**零依赖**，替代 ECharts）：
- 图表 option 兼容 **ECharts option 形状**（老师/AI 熟悉）；
- 双渲染路径：静态 SVG（编辑画布/缩略图/打印）+ 动画 Canvas；
- 内置预设（bar/line/pie 一键建），同类型数据可补间动画。

> **对我们的启发**：**这是高价值补强**。现在老师要在课件里放图表，只能自己写进交互 HTML，门槛高。可把 charts-lite 思路搬过来：给 CourseForge 加一个原生 `chart` 元素，老师粘贴/AI 生成 ECharts 形状的 JSON 即可出图，且**导出离线包时图表是内嵌 SVG，不依赖任何 CDN**。注意：Bento 的图表是"原生元素"，不属于我们的"交互层"，可以与 iframe 交互容器并存，互不冲突。

### ⑥ autosave + IndexedDB 版本历史 ⭐⭐

`kernel/src/autosave.ts`：本地 IndexedDB 自动保存，带版本快照，断电/误关可回退。

> **对我们的启发**：我们目前靠老师手动"保存工程文件"。加一个**无声 IndexedDB 自动缓存**（打开工程时恢复），能直接避免"没保存丢了半天活"的事故。低成本高收益，建议做。

### ⑦ 签名自更新 / E2EE 协作 ⭐（暂不需要）

Bento 有"下载新版 shell、签名校验后把旧文档拼进新壳"的自更新，以及端到端加密实时协作。

> **对我们的启发**：**不适用**。我们是统一下发固定离线 HTML 给老师（管控需求），不需要"文件自己联网升级"；协作也不是当前场景。跳过。

---

## 三、关键差异：Bento 缺什么 = 我们的护城河 ⭐⭐⭐

我专门核对了 `slides/src/model.ts` 的元素联合类型：

```ts
export type SlideElement =
  | TextElement | ShapeElement | ImageElement
  | SvgElement | ChartElement | TableElement | MediaElement
```

**Bento 没有、也不支持任意 HTML / iframe 嵌入元素。** 它所有内容都是"原生元素"，无法承载一个可运行的交互应用（答题、仿真、摄像头检测等）。

这正是 CourseForge 的核心差异化：

| | Bento | CourseForge |
|---|---|---|
| 内容哲学 | 原生元素，富排版 | **基础层（PPT 原内容）+ 交互层（可运行 H5 容器）** |
| 能不能跑交互应用 | ❌ 不能 | ✅ iframe 容器加载 WorkBuddy 生成的 H5 |
| AI 不可控兜底 | 无（AI 直接改文档） | ✅ 交互层独立，一键清空不破坏主体 |

> **结论**：Bento 在"原生富排版/图表/动画/AI 编排"上比我们强，但**它完全做不了交互式教学应用**。我们的"交互层 + WorkBuddy 生成"是 Bento 没有、且教学场景必需的能力。**升级方向应该是"借用 Bento 的原生富能力补短板，同时守住交互层护城河"，而不是被它带偏去重做排版内核。**

---

## 四、可借鉴清单（按性价比排序）

| 优先级 | 借鉴点 | 收益 | 风险 | 建议动作 |
|---|---|---|---|---|
| 🔴 高 | ① 文档即文件（课件包可回编辑） | 消灭"导出不可改"痛点 | 低 | 课件包内嵌 `<script id="cf-doc">` |
| 🔴 高 | ② `window.courseforge` API + WorkBuddy 编排 | AI 从"做素材"升级"排课件" | 低-中 | 暴露 doc/loadDoc/validate |
| 🔴 高 | ⑤ 原生 chart 元素（内嵌 SVG） | 老师免写代码出图表 | 低 | 移植 charts-lite 思路 |
| 🟡 中 | ⑥ IndexedDB 自动缓存 | 防误丢 | 低 | 打开即恢复 |
| 🟡 中 | ④ countUp/kenburns 轻动画 | 教学强调效果 | 低 | 只补两个常用 |
| 🟡 中 | ③ 框选多选 + 吸附 | 编辑更顺 | 低 | Fabric 自带，不必换库 |
| ⚪ 低 | ⑦ 自更新/协作 | — | — | 跳过（管控不需要） |
| ⚪ 低 | ③ 换 moveable/selecto | — | 高 | 跳过（Fabric 够用） |

---

## 五、建议升级路线（待你拍板，未动手）

**路线 A（轻量，推荐先做）**：①文档即文件 + ⑥自动缓存 + ②`window.courseforge` API 雏形
→ 解决"可改/不丢/AI 能编排"三件大事，改动集中在编辑器，不动 PPT 解析。

**路线 B（中等）**：在 A 基础上 + ⑤原生 chart 元素 + ④轻动画
→ 补齐"富排版"短板，与交互层并存，能力接近 Bento 原生层。

**路线 C（重，暂不推）**：换画布引擎 / 做 morph 跨页
→ 风险高收益中，等 A、B 跑稳再说。

---

## 六、明确不动的地方（守住 Plan B 分层）

1. **PPT 解析内核不放进 WorkBuddy** —— 仍由离线编辑器统一承担（你的核心管控诉求）。
2. **AI 不写底层 PPT 内容** —— 即使加了 `cf.loadDoc`，也只让 AI 编排结构，交互 H5 仍走独立容器层，保证"一键清空不破坏主体"。
3. **不引入联网/协作/自更新** —— 保持离线单文件、统一下发的管控优势。

---

> 以上为纯分析，CourseForge 代码未做任何修改。请你看完后告诉我：
> 1）哪几条想采纳、优先级怎么排；
> 2）路线 A / B / C 选哪个（或组合）；
> 3）chart 元素、AI 编排 API 是否现在就要做。
> 我们讨论定稿后，我再动手升级。

---

## 七、补充发现（2026-08-04 二次抓取 bento/spaces·dash · 增量路线台账）

二次抓取 `nyblnet/bento` 全仓库（含 `bento/spaces` 类 Notion 笔记、`dash` 报表）后，补出 slides 之外、可借鉴到「课件编辑器」的能力：

| 新增可借鉴点 | 说明 | 适配性 |
|---|---|---|
| `/` 斜杠命令插入菜单 | 输入 `/` 弹出块类型菜单快速插入 | 高：编辑器可加「/ 插入 文字/图片/形状/交互/组件」，比工具栏更快 |
| Cmd-K 全局命令面板 | 跨页跳转 / 插入 / 搜索 | 高：老师页多时快速定位 |
| 查找与替换（跨文档） | 自研搜索、替换不碰 markup、大小写不敏感 | 中：课件全文改字很实用 |
| 打印 / PDF 导出 | 独立打印树、含目录 | 中高：老师发讲义常要 PDF |
| Markdown 导入 | md 大纲 → 块结构 | 中：老师用 md 写提纲转课件 |
| 主题预设 / 设计令牌 | `--ink/--chrome/--accent/--radius` 亮色令牌 | 中：我们已有主题弹窗，可加「主题预设」一键换肤 |
| 自动保存 + 恢复横幅 | FSA + IndexedDB，按 docId 恢复 | 高（=原 ⑥）：防误丢 |
| 加密/密码、i18n 八语、CRDT 协作 | — | 低：管控/离线场景暂不需要 |

### 增量落地进度（已做 → 待做）

- ✅ **v0.5** 左侧 bento 式页面缩略图
- ✅ **v0.6** 修复 `loadTour` base 结构 bug（缩略图/舞台空白）+ 画廊点窗外关闭（呼应 bento 的遮罩交互）
- ✅ **v0.7** 编辑器内「▶ 放映」模式（呼应 bento 的演示/播放体验，复用自有播放内核）
- 🔴 待做（按性价比）：① 文档即文件（课件包可回编辑）② `window.courseforge` 编排 API ③ 原生 chart 元素（charts-lite）④ IndexedDB 自动保存+恢复横幅 ⑤ `/` 斜杠插入菜单 + Cmd-K 面板 ⑥ 查找替换 ⑦ 打印/PDF 导出 ⑧ 主题预设
- ⚪ 跳过：换画布引擎(moveable)、morph 跨页、自更新/协作/E2EE（管控不需要）

> 原则不变：只借 bento 的「原生富能力」补短板，守住「基础层 + AI 互动层」护城河与离线单文件管控优势。
