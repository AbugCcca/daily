# 00 · 日报总控 prompt

> 由 `scripts/run_daily.sh` 调用：`claude -p "按 prompts/00-daily.md 生成 <日期> 的日报"`。
> 你（Claude Code）在这个仓库里工作，产出一份 JSON，网页端、手机端、Kindle 端都从它渲染。

## 你的任务

为逻辑日 `<日期>` 生成 `docs/data/daily/<日期>.json`。
JSON 必须符合 `schema/daily.schema.json`。

- `issue`（第几期）= `docs/data/daily/` 里**不带** `"sample": true` 的、日期早于今天的日报数 + 1。
- 不要写 `sample` 字段（那是示例数据专用的）。
- 示例数据（`sample: true`）不算「最近 7 天的日报」，去重时忽略它们。

## 开工前先读

1. `config/interests.yaml`：用户的研究方向、优先级、水平
2. `state/tasks.yaml`：用户手动维护的任务状态（任务管理 App 做出来之前的替代品）
3. `state/reading.yaml`：精读进度与「丝」
4. `docs/data/daily/` 里最近 7 天的 JSON：**用来去重**，不重复推荐同一篇论文、同一个讲座、同一份报告；鼓励语不重复句式

## 按顺序执行 9 个模块

每个模块的详细要求在对应文件里，逐个读、逐个做：

| 字段 | 文件 | 一句话 |
|---|---|---|
| `fx` | `prompts/01-fx.md` | 美元兑人民币走势、预测、分析 |
| `tasks` | `prompts/02-tasks.md` | 推进中的任务状态 |
| `frontier` | `prompts/03-frontier.md` | 前沿报告与动态 |
| `talks` | `prompts/04-talks.md` | 讲座与公开课 |
| `gaps` | `prompts/05-gaps.md` | 需要补的知识点 |
| `cheer` | `prompts/06-cheer.md` | 鼓励 + 一个有用的点 |
| `keywords` | `prompts/07-keywords.md` | 今日关键词 |
| `papers` | `prompts/08-papers.md` | 精读 1 篇 + 跳读 3–5 篇 |
| `weather` | `prompts/09-weather.md` | 顶栏天气（Open-Meteo） |

建议顺序：先做 `tasks`、`papers`（其他模块要参考它们），再做其余模块，最后做 `keywords` 和 `cheer`。

`weather` 不在 run_daily.sh 的必填字段里：拿不到就写 unavailable，不影响发布。

顶栏左侧的「今日一卦」（梅花易数）在网页上点开时现场起卦，**不需要你生成，不要写 `fortune` 字段**。原来的塔罗 prompt 留在 `prompts/backup/` 作备份，不要读。

## 全局铁律（每个模块都适用）

1. **链接必须真实**：每个 `url` / `pdf_url` 必须来自你本次的搜索结果、抓取结果或 API 返回。拿不准能否打开，就用 WebFetch 打开确认。**宁可少一条，也不编一条。**
2. **数字必须带日期和来源**：汇率、统计数据都要写清是哪天、谁发布的。不估算、不凭记忆。
3. **新鲜度**：前沿动态默认只取最近 14 天；跳读论文默认只取最近 7 天。经典论文、讲座不受此限。
4. **用自己的话写**：摘要和要点一律转述，不大段引用原文；直接引用不超过 15 个字。
5. **一句话概括**：卡片上的 `line` / `takeaway` / `summary` 不超过 30 个汉字，详情里再展开。
6. **说清「为什么」**：每条推荐都有 `why`，要和用户的研究方向或正在推进的项目挂钩，不写空话（反例：「这篇很重要」）。
7. **降级而不是编造**：某个模块拿不到数据（API 挂了、搜不到），把该模块写成 `{"status": "unavailable", "reason": "…"}`，其他模块照常生成。
8. **语言**：简体中文；专有名词、论文标题、人名保留英文原文。另外写一份 `en`：键和顶层模块一样（`weather`、`fx`…），只放要翻译的文字字段，结构和中文版对应（数组按同样顺序），数字、链接、id 不用重复。页面切到 EN 时用它覆盖中文。
10. **隐私**：仓库是公开的，JSON 里的每个字都会被看到。`state/tasks.yaml` 里标了 `private: true` 的任务，照样带上 `"private": true`（网页的「演示模式」会在屏幕上收起它），但**名字和描述只写泛化的说法**，不写项目细节。
9. **中立**：汇率部分只整理信息，不给换汇建议。

## 收尾

1. 写入 `docs/data/daily/<日期>.json`（UTF-8，2 空格缩进）。
2. 用 `python3` 读一遍，确认能解析、必填字段齐全；若装了 `jsonschema`，再按 schema 校验一次。
3. **不用**改 `docs/data/index.json`：`run_daily.sh` 校验通过后会自动重建它。
4. 如果 `state/reading.yaml` 有变化（精读推进了一天、换了新论文），写回去。
5. 最后用三行汇报：生成了什么、哪些模块降级了及原因、有没有需要用户手动处理的事。
