# Fengyue Daily：Claude Code 工作指南

> 这个仓库做的是用户本人的**日报 / 周报**：网页大屏（电脑、平板）、手机网页、Kindle PDF 三端，同一份数据。
> 用户是正在学习的 vibe coder：每完成一步，用一两句话说明「为什么这么做」。
> **一次只做一个阶段**，做完对照验收标准自检，再汇报。

---

## 1. 整体结构

```
fengyue-daily/
├── CLAUDE.md               ← 本文件
├── README.md               ← 给人看的说明
├── prompts/                ← 生成日报内容的 prompt（00-daily.md 是总控）
├── schema/daily.schema.json← 日报 JSON 的结构（网页只认这个）
├── config/interests.yaml   ← 研究方向
├── state/                  ← 用户手动维护：tasks.yaml、reading.yaml
├── scripts/                ← run_daily.sh、run_weekly.sh、（阶段 5）build_kindle.py
└── docs/                   ← 网站根目录，GitHub Pages 从这里发布
    ├── index.html          ← 日报（大屏 + 手机，同一页响应式）
    ├── weekly.html         ← 周报
    ├── assets/             ← app.js、style.css
    └── data/
        ├── index.json      ← {"latest": "2026-11-25", "dates": [...], "weeks": [...]}
        ├── daily/<日期>.json
        └── weekly/<年>-W<周>.json
```

**为什么网站放在 `docs/`**：GitHub Pages 可以直接「从 main 分支的 /docs 目录发布」，不需要写部署流水线。

---

## 2. 技术选择（铁律，改之前先问用户）

1. **纯静态，无构建步骤**：原生 HTML + CSS + JavaScript（ES modules），不用 React / Vue / 打包工具。
   *为什么*：GitHub Pages 只托管静态文件；没有构建步骤，用户改一行 CSS 刷新就能看到。
2. **网页只读 JSON**：所有内容来自 `docs/data/`，页面里不写死任何日报内容。
3. **所有路径用相对路径**（`./data/index.json`，不是 `/data/index.json`）。
   *为什么*：Pages 的地址是 `https://<用户名>.github.io/<仓库名>/`，以 `/` 开头的路径会指到错误的位置。
4. **图表用内联 SVG 自己画**（折线图就是一条 polyline），不引入图表库。
5. **不引入任何第三方脚本**，只允许 Google Fonts 一个外链。
6. **能离线降级**：某个模块是 `{"status": "unavailable"}` 时，卡片显示「今天没拿到数据：<reason>」，不报错、不空白。
7. **可访问性**：卡片和按钮用真正的 `<button>` / `<a>`，键盘能用；文字对比度 ≥ 4.5:1。

---

## 3. 设计参考

设计稿画布：https://claude.ai/artifact/FYKStkg5bS4LiLnTXm8Exy （用户会把截图或导出的 HTML 给你；以画布为准）

### 日报 · 大屏（≥ 760px）：设计稿「格式 A · 便当格」
- 顶部：期号、日期、一句问候；右上角切换「日报 / 周报 / Kindle PDF」
- 卡片网格：`grid-template-columns: repeat(auto-fit, minmax(min(340px,100%), 1fr))`，汇率卡和任务卡占两列
- **点卡片进入详情视图**（同一页，用 URL hash 记住：`#fx`、`#tasks`…，浏览器返回键能回到总览）
- 详情顶部有「← 返回总览」和 8 个模块的标签栏
- 配色：底 `#F3F4F0`，卡片白，正文 `#18211C`，次要文字 `#5B655F`，强调 `#0E6B58`，暖色 `#B4470F`
- 字体：Noto Sans SC；数字用 Space Grotesk

### 日报 · 手机（< 760px）：设计稿「手机网页 · 日报」
- 同一个 `index.html`，媒体查询切换成单列列表：每个模块一行（编号 + 标题 + 一句话），**点一下原地展开**，一次只展开一个
- 设计稿是深色的；是否深色由用户决定，先跟随系统 `prefers-color-scheme`

### 周报：设计稿「格式 C · 周报工作台」
- 左侧模块列表，右侧显示选中模块；默认打开「周总结 · 关键词」
- 讲座清单可打勾，勾选状态存 `localStorage`（只是本机便利，丢了也无妨，读写包在 try/catch 里）

### 新模块 08 · 论文（设计稿里还没有，按这个做）
- **卡片**：
  - 上半：精读。论文标题、方向标签、进度「第 2 / 3 天」（小进度条）、今天读哪部分（`today_plan`）、上次的丝（`last_silk`，有就显示成引用样式）、按钮「打开 PDF」（`pdf_url`；为 null 时按钮变成「打开论文页」指向 `abs_url`，并标注「非开放获取」）
  - 下半：跳读列表，每篇一行：方向标签 + 标题 + 一句话结论，右侧「PDF」小链接
- **详情**：精读的完整信息（作者、会议、为什么选、问题列表）+ 跳读每篇的结论和「为什么值得扫一眼」
- 所有 PDF 链接 `target="_blank" rel="noopener"`
- 大屏网格里：论文卡占两列，放在任务卡下面

---

## 4. 阶段与验收

### 阶段 1 · 静态页面 + 示例数据
- 按 `schema/daily.schema.json` 手写一份示例 `docs/data/daily/2026-11-25.json`，所有字段都填，**并在 `issue` 旁加 `"sample": true`**，页面上显示「示例数据」角标
- 做 `docs/index.html` + `assets/app.js` + `assets/style.css`：读 `data/index.json` → 加载最新一天 → 渲染 8 个模块
- 日期切换：顶部可以前一天 / 后一天

**验收**：`python3 -m http.server -d docs 8000` 打开能看到 8 张卡片；每张都能点开详情、能返回；浏览器宽度拉到 390px 变成手机列表；把某个模块改成 unavailable 时页面不崩。

### 阶段 2 · 部署到 GitHub Pages
- 仓库设置 → Pages → Source: Deploy from a branch → `main` / `/docs`
- README 里写上网址

**验收**：`https://<用户名>.github.io/<仓库名>/` 能打开，和本地一样。

### 阶段 3 · 跑通每日生成
- 在用户的 Linux 上跑 `scripts/run_daily.sh`，检查生成的 JSON、页面显示、git 推送
- 跑通后再加 cron

**验收**：连续 3 天自动生成；某个模块失败时其他模块照常显示。

### 阶段 4 · 周报
- `docs/weekly.html` + `scripts/run_weekly.sh`

### 阶段 5 · Kindle PDF
- `scripts/build_kindle.py`：用 Playwright（Chromium）打开 `docs/kindle.html?date=<日期>`，打印成 PDF
- `kindle.html` 是专门的打印版：**只用黑白**（不用灰底，墨水屏上会发脏），衬线正文 18–19px，第 1 页目录（每行是到对应页的内部链接），之后每个模块一页，页脚「← 目录 · N / 总页数」
- 页面尺寸按用户的 Kindle 型号定（Paperwhite 6.8" 是 1236×1648 像素，比例 3:4），**做之前先问用户型号**
- 精读论文的 PDF 不嵌入，只放链接和「今日计划 + 上次的丝」

**验收**：PDF 用 USB 拷进 Kindle 能打开，目录能跳页，字不需要放大就能读。

---

## 5. 工作方式

- 汇报格式：做了什么 → 为什么这么做（1–2 句）→ 怎么验证 → 下一步建议。
- 遇到这份文档没写到、或设计稿和这里矛盾的地方：**停下来问用户**。
- 提交信息用 Conventional Commits（`feat:`、`fix:`、`docs:`、`chore:`），一个提交只做一件事。
- **不要**把 API key、token 写进仓库；仓库是公开的（见 README「隐私」）。
