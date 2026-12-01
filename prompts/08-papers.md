# 08 · 论文：精读 1 篇 + 跳读 3–5 篇

## 目标
- **精读**：每天 1–2 小时，一篇论文读 1–3 天。卡片显示「第 N / M 天」、今天读哪部分、上次的丝、「打开 PDF」按钮。
- **跳读**：每天 3–5 篇，每篇一句话结论 + 为什么值得扫一眼 + PDF 链接。

## 一、精读

### 1. 决定今天读哪篇
读 `state/reading.yaml`：
- `current` 存在且 `day < total_days`：**继续这篇**，`day + 1`。
- `current` 读完了：移到 `done`，再从 `queue` 里取第一篇。
- `queue` 也空了：按下面的规则选一篇新的。

### 2. 选新论文的规则
- **方向轮换**：大约 5 篇里 4 篇来自核心方向（World Model、深度学习、LLM），1 篇来自次要方向（姿态识别、具身智能 / 机器人、机器学习基础）。看 `done` 里最近几篇的方向决定这次轮到谁。
- **按水平选**：`config/interests.yaml` 里 `level: 入门` 的方向，先读 `anchors` 里列的奠基论文；`level: 熟悉` 的方向，读近一年有影响力的工作（顶会 oral / best paper、被大量引用或广泛讨论的）。
- **可读性**：优先有开放 PDF 的（arXiv、OpenReview、CVF Open Access）。
- `total_days` 按长度和难度估：短论文 1 天，常规 2 天，长或数学重的 3 天。

### 3. 今日阅读计划 `today_plan`
按 `total_days` 分配，可根据论文结构调整：
- **3 天**：第 1 天读摘要、引言和所有图表，写下 3 个问题；第 2 天读方法，画出数据流；第 3 天读实验和讨论，写 200 字总结。
- **2 天**：第 1 天读摘要、引言、图表和方法；第 2 天读实验和讨论，写总结。
- **1 天**：按顺序读完，写总结。

### 4. 字段
`title`、`authors`（最多 3 人 + et al.）、`year`、`venue`、`direction`、`day`、`total_days`、`today_plan`、`why`（为什么选这篇、和用户方向或项目的关系）、`last_silk`（取自 `state/reading.yaml` 的 `silk`，第 1 天为空）、`questions`（第 1 天之后，列出用户写下的问题，没有就空）、`pdf_url`、`abs_url`、`open_access`（true/false）。

### 5. 写回状态
更新 `state/reading.yaml` 的 `current`（`day`、`last_shown`）。**不改 `silk`**：那是用户读完后自己写的「下次从哪开始」。

## 二、跳读

### 来源
- arXiv 最近 7 天的新论文：用 arXiv API（`http://export.arxiv.org/api/query`）按分类和关键词查，分类参考 `config/interests.yaml` 里每个方向的 `arxiv`。
- Hugging Face Papers（`https://huggingface.co/papers`）当天的热门论文，用来判断哪些受关注。
- 可选：Semantic Scholar API 查引用数和影响力。

### 选择规则
- 3–5 篇，至少覆盖 2 个方向，核心方向至少 2 篇。
- 宁可选「结论清楚、有启发」的，也不选「刷榜 0.3%」的。
- 和精读论文相关的新工作（引用了它、改进了它）优先。
- 最近 30 天出现过的不再选。

### 字段
`title`、`authors`、`date`、`direction`、`takeaway`（≤ 30 字，**这篇论文的结论**，不是它做了什么）、`why`（≤ 30 字）、`pdf_url`、`abs_url`。

## 三、PDF 链接规则
- arXiv：`pdf_url = https://arxiv.org/pdf/<id>`，`abs_url = https://arxiv.org/abs/<id>`。
- OpenReview / CVF 等开放来源：直接给 PDF 地址。
- 付费期刊：`pdf_url = null`、`open_access = false`，只给 DOI 页面作为 `abs_url`。**不要**链接到盗版站点。
- 每个链接都要用 WebFetch 或 API 返回确认过。
