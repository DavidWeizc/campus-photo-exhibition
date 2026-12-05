# AI 协同开发 Prompt 交接与迭代日志（对应课件 D03 / D08 / D10 / E03）

> 本文件归档《山海光影 · 校园风光人文摄影作品展》从 M3E Canvas 原始导出到最终工程落地的核心工程交接指令与真实迭代决策，体现“人负责需求、边界与验收，AI 协助生成、验证与调优”的全流程协作。

---

## 一、最终合并后的工程交接指令（对应课件 C11 & D03）

在审阅 M3E Canvas 导出的 3,086 字原始 Web 提示词（[m3e-web-prompt-raw.txt](references/m3e-web-prompt-raw.txt)）后，遵循“**原有业务约束优先**”原则，合并形成以下工程交接指令：

```text
【项目目标】
运行于浏览器的 Vite + 原生 HTML5 / CSS3 / JavaScript 线上影像展《山海光影 · 校园风光人文摄影作品展》（零前端框架）。

【保留 M3E Canvas 原型意图】
- 保留“顶部应用栏 → 搜索与筛选区 → 作品卡片目录 → 作品大图详情 → 加入观展清单”的信息架构与胶囊按钮/卡片圆角节奏。

【显式覆盖 M3E 默认方案】
1. 配色与字体：覆盖默认 Purple 紫色系为 Site of Sites (Sam Thies) 与 Framer Gallery (Idris Vale) 提炼的策展画廊色板（暖宣纸浅底 #F7F6F2、纯白卡片 #FFFFFF、深海墨蓝 #132A43、暖琥珀金 #B86B35、高对比炭墨字 #18222F）。
2. 技术栈：覆盖 Material Web 与 IndexedDB 为原生 HTML5/CSS3/JS + 本地 gallery-data.json + localStorage（仅存收藏 ID 数组）。
3. 交互形态：将独立的“作品预览”第二屏改为页内原生 <dialog closedby="any"> 大图预览弹窗，减少页面上下文切换，并支持 Enter 打开、Esc 关闭且精确恢复触发焦点。
4. 验收要求：覆盖“不需要在浏览器上验证”，必须完成 1440px 桌面端与 390px 移动端真机验证、6 项 Playwright 端到端回归及 Lighthouse 本地测量，证据归档至 evidence/。

【必须落地的 5 项核心约束】
1. 语义化响应式布局（Grid + Flexbox + 媒体查询，390px 无横向溢出，支持 prefers-reduced-motion）。
2. Fetch 读取 ./data/gallery-data.json，校验 response.ok 与 6 个必填字段，支持失败重试；使用 HTML <template> 克隆卡片并全部用 textContent 纯文本写入。
3. 关键词（标题/描述/类别/地点）+ 类别 + 仅看收藏三条件叠加筛选，无结果提供空态与一键重置；卡片容器使用事件委托。
4. localStorage 按作品 ID 数组保存收藏，卡片与弹窗双向同步；损坏数据自动按空收藏兜底恢复并展示提示横幅。
5. 本次观展清单使用 document.createElement() 与 append() 插入，容器监听点击并用 closest() + remove() 删除；保序、防重、计数，移除最后一项后显示空态并将焦点移至清单标题（#plan-heading），不持久化到 localStorage。

【执行纪律】
先列修改范围与验证计划，再分步实施，每步构建验证并保留截图与测试日志。
```

---

## 二、开发与测试过程中的 3 次真实反馈迭代记录（对应课件 D08）

### 迭代 1：原型流转优化——独立预览屏改为页内原生 `<dialog>` 墙签弹窗
* **发现问题**：M3E Canvas 草图原本设计了独立的第二屏“作品预览”，在桌面端连续浏览多幅摄影作品时会产生额外页面跳转与滚动位置丢失。
* **迭代决策**：改用原生 `<dialog closedby="any">` 页内模态预览（配合 Safari 指针坐标回退），右侧借鉴 Framer Gallery · Idris Vale 策展墙签排布细线元数据，按 `Esc` 关闭后焦点精确回到原作品卡片按钮。
* **回归结果**：Playwright 用例 3 验证 `Enter` 打开、`Esc` 关闭并精确恢复焦点至原卡片触发按钮。

### 迭代 2：调试取证修复——消灭控制台 `/favicon.ico` 404 报错与空 `src`
* **发现问题**：首次运行 Playwright 用例 1（零控制台报错断言）失败，报错 `Failed to load resource: the server responded with a status of 404 (Not Found)`。
* **定位原因**：浏览器自动请求站点图标 `/favicon.ico` 缺失，且隐藏 `<dialog>` 内的 `<img id="dialog-img">` 带有初始空属性 `src=""`。
* **修复措施**：创建品牌矢量图标 `public/favicon.svg` 并在 `<head>` 引入；移除 `<dialog>` 内 `<img>` 的初始空 `src`，打开弹窗时再动态赋值。
* **回归结果**：重跑 Playwright 6 项端到端回归全部通过，控制台报错数归零（`errors: []`）。

### 迭代 3：Lighthouse 性能与无障碍闭环优化（从 80/96 跃升至绿区与满分）
* **发现问题**：首次本地 Lighthouse 实验室测量显示 Performance `80`（慢速 4G 下 `LCP = 5.4s`）、Accessibility `96`（导航徽章对比度不足 + “预览详情”按钮 `aria-label` 与可见文案未满足 WCAG 2.5.3 Label-in-Name）。
* **优化措施**：
  1. 将导航徽章调整为浅琥珀底 `#F9EFE7` 配深墨蓝字 `#132A43` 并加深次级文字色，全站满足 WCAG AA 对比度；
  2. 统一 `aria-label` 前缀包含可见按钮文案（如 `预览详情：《...》`、`收藏《...》`）；
  3. 为首屏 Hero 封面图生成轻量优化版（WebP + JPEG `<picture>` 回退）并在 `<head>` 添加 `<link rel="preload" as="image" fetchpriority="high">`。
* **复测结果**：Accessibility 达 **`100` 满分**，Best Practices **`100` 满分**，CLS 保持 **`0`**，LCP 大幅缩短并达到 Core Web Vitals 绿线标准。
