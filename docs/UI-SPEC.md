# UI 设计规范与工程交接文档（完整落地课件 UI 设计专题 A–E）

> 本文档基于**真实访问、源码核对与原型导出**沉淀而成，全部参考截图、MIT 开源源码与 M3E 原始提示词均归档于 `docs/references/` 目录，可直接用于实验报告取证。

---

## A. 真实设计灵感采样与视觉约束提炼（不依赖原站素材）

| 来源平台 | 真实案例与链接 | 本地截图证据 | 提炼为本项目的可验证设计约束 |
| :--- | :--- | :--- | :--- |
| **MotionSites** | **Nature Portfolio**（分类：`Portfolios` / 标签：`Photography`，可见 `Copy prompt` 入口）<br>入口：https://motionsites.ai/?prompt=nature-portfolio | [motionsites-nature-portfolio.png](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/references/motionsites-nature-portfolio.png) | 1. 顶部极简导航（左品牌字标、右精简菜单）不抢摄影作品焦点；<br>2. 衬线主标题 + 影像画幅 + 策展说明与年份标注（`2026`）形成清晰人文策展叙事层级。 |
| **Site of Sites** | **Sam Thies**（标签：`Design`、`Culture & Entertainment`、`Photography & Video`、`Portfolio`）<br>入口：https://www.siteofsites.co/websites/sam-thies | [siteofsites-sam-thies.png](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/references/siteofsites-sam-thies.png) | 1. 影像为主角、信息克制不喧宾夺主；<br>2. 深海蓝影调与浅色高对比文字搭配，Hero 首屏大视觉突出“山海校园”气质。 |
| **Framer Gallery** | **Idris Vale**（by Secnd Studio，分类：`Portfolio > Art`，标签：`Art`、`Editorial`、`Minimal`）<br>入口：https://www.framer.com/community/gallery/idris-vale/ | [framer-gallery-idris-vale.png](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/references/framer-gallery-idris-vale.png) | 1. **画廊墙签与策展色板**：暖宣纸/象牙浅底 `#F7F6F2` + 纯白卡片装裱感 + 炭墨深字 `#18222F`；<br>2. **元数据细分隔线**：在 `<dialog>` 大图预览弹窗中采用细线分隔的“地点 / 拍摄时段 / 分类”策展墙签；<br>3. **编号序列感**：在“本次观展清单”中采用 `01 / 02 / 03` 编号呈现加入顺序。 |
| **Codrops** | **InlineHoverReveals**（官方 GitHub 仓库，MIT 协议）<br>仓库：https://github.com/codrops/InlineHoverReveals | 许可存档：[codrops-InlineHoverReveals-LICENSE.txt](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/references/codrops-InlineHoverReveals-LICENSE.txt) | 吸收“复杂交互探索与原生降级”原则：用原生 HTML5 `<details>/<summary>` 实现“观展与快捷键说明”，默认收起不占首屏，`Tab`/`Enter` 天然可达，在 `prefers-reduced-motion` 下完整可用。 |

---

## B. Uiverse / Galaxy 真实开源组件源码审查与封装改写（MIT 协议）

> 开源仓库：https://github.com/uiverse-io/galaxy ｜ 协议存档：[uiverse-galaxy-LICENSE.txt](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/references/uiverse-galaxy-LICENSE.txt)

| 选中组件 | 原始 GitHub 文件与本地副本 | 源码审查发现的问题 | 本项目工程改造方案 |
| :--- | :--- | :--- | :--- |
| **胶囊箭头主按钮** | [`Buttons/0x-Sarthak_hungry-penguin-30.html`](https://github.com/uiverse-io/galaxy/blob/main/Buttons/0x-Sarthak_hungry-penguin-30.html)<br>副本：[uiverse-button-0x-Sarthak.html](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/references/uiverse-button-0x-Sarthak.html) | 1. 硬编码紫色 `#552da8` 与外链字体 `Montserrat`；<br>2. 写了 `margin: auto` 影响外部排版；<br>3. 缺少 `:focus-visible` 键盘等价反馈；<br>4. 过渡时间 `2s` 过长，且无 `prefers-reduced-motion` 降级；<br>5. 装饰性 `<svg>` 未标 `aria-hidden="true"`。 | 封装为局部作用域类 `.cta-pill-btn`：替换为主色深海墨蓝 `#132A43` 与悬停态 `#1D3E63`，移除 `margin: auto`，将动效收敛至 `0.25s`，补齐 `:focus-visible` 高对比轮廓、SVG `aria-hidden="true"` 及减弱动效规则。 |
| **仅看收藏拨动开关** | [`Toggle-switches/AIVIIID_spicy-horse-27.html`](https://github.com/uiverse-io/galaxy/blob/main/Toggle-switches/AIVIIID_spicy-horse-27.html)<br>副本：[uiverse-toggle-AIVIIID_spicy-horse-27.html](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/references/uiverse-toggle-AIVIIID_spicy-horse-27.html) | 1. 宽度 `90px` 偏大、写了 `margin: 20px`；<br>2. `input` 设为 `width: 0; height: 0; opacity: 0` 但未在关联 `<label>` 上绑定 `:focus-visible` 焦点高亮；<br>3. 激活色为纯黑 `#000`，文字硬编码白色。 | 改写为局部作用域类 `.fav-toggle`：精简尺寸为 `44px × 24px`，保留原生 `<input type="checkbox">` 语义以便键盘空格切换，使用 `:focus-within` / `:focus-visible` 在轨道上呈现清晰焦点框，激活态切换为暖琥珀金 `#B86B35`。 |

---

## C. M3E Canvas 真实双屏原型与 Web 提示词工程合并（对应课件 C01–C11）

已在浏览器中真实使用 **M3E Canvas 在线版**（https://lnkiai.github.io/m3e-canvas/）搭建两屏桌面草图（“校园摄影展目录” → 点击“查看作品”触发跳转 → “作品预览”含“加入观展清单”），并导出 **3,086 字 Web 提示词原文**：
* 双屏原型连接截图：[m3e-canvas-screens.png](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/references/m3e-canvas-screens.png)
* Web 目标提示词面板截图：[m3e-canvas-web-prompt.png](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/references/m3e-canvas-web-prompt.png)
* 原始 Web 提示词归档：[m3e-web-prompt-raw.txt](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/references/m3e-web-prompt-raw.txt)

### M3E 原始导出 vs 本项目工程交接合并对照（原有业务约束优先）

| 维度 | M3E Canvas 原始 Web 导出默认值 | 本项目最终工程交接约束（保留 / 覆盖 / 补齐） |
| :--- | :--- | :--- |
| **结构与流转** | 两屏（“校园摄影展目录” + “作品预览”）、顶部栏、搜索栏、卡片、按钮及跳转关联 | **保留意图 + 交互升级**：保留顶部栏→搜索筛选→作品目录→作品预览→加入观展清单的信息架构；将独立的“作品预览”第二屏改为**页内原生 `<dialog>` 大图预览弹窗**，减少上下文跳转并支持 `Enter` 打开、`Esc` 关闭恢复焦点。 |
| **色彩与排版** | Material 3 默认 Purple 紫色系 + Roboto | **显式覆盖**：覆盖为 Site of Sites & Framer Gallery 提炼的策展画廊色板——暖宣纸底 `#F7F6F2`、纯白卡片 `#FFFFFF`、深海墨蓝 `#132A43`、暖琥珀金 `#B86B35`、高对比炭墨字 `#18222F`（中英文系统衬线标题 + 无衬线正文）。 |
| **圆角与节奏** | 胶囊按钮、卡片 `20px` 圆角、对话框 `24–28px` 圆角、`16px` 外边距 | **保留**：延续 M3 Expressive 舒展的胶囊按钮与温润卡片圆角节奏。 |
| **技术栈与组件** | Material Web 组件库、IndexedDB | **显式覆盖**：严格使用 **`Vite + 原生 HTML5 / CSS3 / JavaScript`**（零框架、零第三方 UI 库），完整落地 `<template>`、`<dialog>`、`fetch`、`localStorage`、容器事件委托、`createElement/append/closest/remove`。 |
| **数据与验收** | “不要放入示例数据”、“不需要在浏览器上验证” | **显式覆盖 + 补齐**：必须从本地 `./data/gallery-data.json` 读取 8 幅校园摄影作品并校验字段；必须完成桌面端（1440px）与手机端（390px）**真实谷歌浏览器验证**、DevTools 异常流程实测、Lighthouse 与生产构建。 |

---

## D. 色彩 Token 与双视口低保真线框图

* `--bg-canvas`: `#F7F6F2` ｜ `--bg-surface`: `#FFFFFF` ｜ `--bg-subtle`: `#EFECE4`
* `--text-primary`: `#18222F` ｜ `--text-secondary`: `#525E6D`
* `--brand-primary`: `#132A43` ｜ `--brand-primary-hover`: `#1D3E63`
* `--accent-amber`: `#B86B35` ｜ `--accent-amber-soft`: `#F9EFE7`
* `--border-subtle`: `#E2DED3` ｜ `--danger`: `#B42318` ｜ `--focus-ring`: `#1D5B9B`
* 桌面端低保真线框图：[wireframe-desktop.svg](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/wireframe-desktop.svg)
* 手机端低保真线框图：[wireframe-mobile.svg](file:///Users/davidwei/Documents/Antigravity/campus-photo-exhibition/docs/wireframe-mobile.svg)

---

## E. 设计质量审核检查项（上线前逐条验收）

- [x] 视觉层级清晰：导航、Hero 与指标、筛选区、作品目录、观展清单主次分明
- [x] Uiverse 按钮与拨动开关均为局部作用域改写，无全局样式污染且具备键盘焦点反馈
- [x] 390px 移动端与 1440px 桌面端对照检查，无横向溢出（`scrollWidth = 390 <= innerWidth = 390`）
- [x] `Tab` / `Enter` / `Esc` 键盘全流程可达，关闭 `<dialog>` 与删空清单焦点落点正确
- [x] `prefers-reduced-motion: reduce` 下内容与动作完整保留
- [x] DevTools / Playwright 实测空结果、404 重试、非法 JSON、`localStorage` 损坏均正常兜底
- [x] 全部设计参考来源、开源许可协议、M3E 导出与实测证据完整归档（Lighthouse：Performance 100 / Accessibility 100 / Best Practices 100 / LCP 1.8s / CLS 0）
