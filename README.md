# 山海光影 · 校园风光人文摄影作品展

> 大连海事大学《Web 前端设计》课程大作业  
> 技术路线：**Vite + 原生 HTML5 / CSS3 / JavaScript**（零前端框架，100% 原生 Web API）

---

## 一、项目简介与核心功能

1. **语义化响应式页面**：采用 `<header>`、`<nav>`、`<main>`、`<search>`、`<section>`、`<article>`、`<dl>`、`<details>`、`<template>`、`<dialog>`、`<footer>`；使用 CSS Grid、Flexbox 与媒体查询适配 1440px 桌面端与 390px 手机端（零横向溢出），支持 `prefers-reduced-motion`。
2. **数据读取与安全渲染**：通过 `fetch('./data/gallery-data.json')` 读取本地 JSON，校验 `response.ok`、数组结构及 6 个必填字段；使用 HTML `<template>` 克隆生成卡片，全部标题与描述使用 `textContent` 纯文本写入；异常（404 / 非法 JSON）提供报错说明与“重新加载数据”按钮。
3. **组合筛选、事件委托与键盘预览**：支持关键词（标题/描述/类别/地点）× 类别 × “仅看收藏”实时叠加，无匹配时显示空态与一键重置；卡片容器统一事件委托；原生 `<dialog>` 预览支持 `Enter` 打开、`Esc` 关闭并精确恢复触发焦点。
4. **本地收藏持久化与容错**：以作品 ID 数组保存至 `localStorage`（`campus_gallery_favorites_v1`），卡片与弹窗状态实时同步、刷新恢复；本地数据损坏时自动按空收藏安全兜底并提示。
5. **原生 DOM 观展清单**：严格使用 `createElement()`、`append()` 创建插入，容器监听点击并用 `closest()` 定位、`remove()` 删除；保持加入顺序（`01/02`）、自动防重、三处实时计数、删空后恢复空态并将焦点移至清单标题（`#plan-heading`），仅在本次浏览保留。

---

## 二、快速运行与验收方式

> 请务必通过本地 HTTP 服务打开（不要双击 `index.html` 以 `file://` 打开，否则浏览器会拦截 `fetch` 请求）。

### 方式 1：开发模式运行（推荐）
```bash
npm install
npm run dev
```
在谷歌浏览器打开终端提示的 `http://127.0.0.1:5173/`。

### 方式 2：生产构建与本地生产预览
```bash
npm run build
npm run preview
```
在谷歌浏览器打开 `http://127.0.0.1:4173/`。

### 方式 3：零依赖直接验收已构建产物 `dist/`
```bash
python3 -m http.server 8000 --directory dist
# 或使用 VS Code Live Server 打开 dist/index.html
```

### 运行 Playwright 6 项端到端回归测试（需先启动 `npm run preview`）
```bash
npm run test:e2e
```

---

## 三、目录结构说明

```text
campus-photo-exhibition/
├── index.html                  # 主页面（含 <template> 与 <dialog>）
├── package.json                # 依赖与 scripts（dev / build / preview / test:e2e）
├── vite.config.js              # Vite 配置（base: './' 保障相对路径通用性）
├── vercel.json                 # Vercel 静态部署与缓存头配置
├── playwright.config.js        # Playwright 端到端测试配置
├── public/
│   ├── favicon.svg             # 网站 SVG 图标
│   ├── data/
│   │   └── gallery-data.json   # 8 幅展品结构化数据
│   └── assets/images/          # 展品高清图片（相对路径，含首屏优化封面）
├── src/
│   ├── main.js                 # 应用主控与事件委托
│   ├── styles/main.css         # 响应式样式与局部作用域组件样式
│   └── js/
│       ├── data.js             # Fetch 读取与字段校验
│       ├── storage.js          # localStorage 收藏持久化与损坏容错
│       ├── gallery.js          # 组合筛选、<template> 渲染与 dialog 回退
│       └── plan.js             # 原生 DOM 观展清单与无障碍焦点管理
├── tests/
│   └── exhibition.spec.js      # 6 项端到端回归测试（含异常与 390px 验证）
├── dist/                       # 生产构建成品（纯静态可直接部署）
├── docs/                       # PRD、UI-SPEC、双视口线框图、许可登记与真实参考留证
└── evidence/                   # 桌面/手机/异常截图、构建与回归日志、Lighthouse 报告
```

---

## 四、部署说明（GitHub & Vercel）

本项目已配置好 [vercel.json](vercel.json) 并通过本地生产构建与 `http://127.0.0.1:4173/` 全量验收。如需公网发布，将项目推送至个人 GitHub 仓库并在 Vercel 导入后自动执行 `npm run build` 发布 `dist/` 即可。
