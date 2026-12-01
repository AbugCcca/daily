# 周报 prompt

> 每周一由 `scripts/run_weekly.sh` 调用，汇总上周（周一到周日）的 7 份日报。
> 输出 `docs/data/weekly/<年>-W<周>.json`，并更新 `docs/data/index.json` 的 `weeks`。

## 输入
- `docs/data/daily/` 里这一周的日报（缺几天就用几天，`note` 里注明）
- `state/tasks.yaml`、`state/reading.yaml`

## 输出字段
- `range`：如「11/16 – 11/22」
- `one_liner`：本周一句话主线，≤ 40 字
- `done`：本周完成或推进的事（只写真发生的）
- `next`：下周三件事
- `keywords`：6–10 个标签，带 `weight` 和 `meaning`
- `fx`：本周即期区间、中间价区间、一句话结论
- `tasks_board`：按状态分组的任务看板
- `papers`：本周精读完成的论文（标题、方向、用户写的总结如果有）、跳读过的论文数
- `talks`：本周推荐过的讲座清单（网页上可以打勾标记看完）
- `gaps`：按急迫度汇总，去掉已经补上的
- `cheer`：一段写给这一周的话 + 下周一招

## 规则
与 `prompts/00-daily.md` 的全局铁律相同。周报**只汇总，不新增**：不引入日报里没有的新链接或新数字，唯一的例外是 `fx` 可以重新拉一次整周数据。
