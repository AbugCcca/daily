# Fengyue Daily · 风月日报

**网址：<https://abugccca.github.io/daily/>**（GitHub Pages，从 `main` 分支的 `/docs` 目录发布）

每天早上自动生成一份日报（周一加一份周报），三端阅读：

| 端 | 怎么看 | 来自 |
|---|---|---|
| 网页大屏 | 电脑、平板浏览器 | `docs/index.html` |
| 手机网页 | 手机浏览器（同一个网址，自动切换布局） | `docs/index.html` |
| Kindle | USB 拷入 PDF | `scripts/build_kindle.py`（阶段 5） |

## 模块

顶栏：今日一卦（梅花易数，点开那一刻按农历年月日时起卦，当天不变；原塔罗模块备份在 `docs/assets/modules/backup/`）· 天气（地点在 `config/site.yaml`）

01 美元 / 人民币 · 02 推进中的任务 · 03 前沿报告与动态 · 04 讲座与公开课 · 05 需要补的知识 · 06 给你的一句话 · 07 关键词 · 08 论文（精读 1 篇 + 跳读 3–5 篇）· 09 专题（`topic.html`，短期速成学习计划）

页面右上角可以一键切换中 / 英文。

## 怎么运作

```
cron（每天早上）
  └─ scripts/run_daily.sh
       ├─ claude -p 按 prompts/00-daily.md 生成内容
       │    ├─ 读 config/interests.yaml（研究方向）
       │    ├─ 读 state/tasks.yaml、state/reading.yaml（你手动维护）
       │    └─ 搜索 / 抓取 / 调 API → 写 docs/data/daily/<日期>.json
       ├─ 检查 JSON
       └─ git push → GitHub Pages 自动更新网页
```

## 你每天要做的事（2 分钟）

- **任务有变化**：改 `state/tasks.yaml`，更新 `updated` 日期
- **精读完一段**：在 `state/reading.yaml` 的 `silk` 写一句「下次从哪开始」，第二天日报会把它放在论文卡最上面
- **跳读看到想精读的**：把它加到 `state/reading.yaml` 的 `queue`

## 第一次使用

1. 填 `config/interests.yaml` 里每个方向的 `level`（入门 / 了解一些 / 熟悉）
2. 把 `state/tasks.yaml` 改成你真实的进度
3. 让 Claude Code 按 `CLAUDE.md` 从阶段 1 开始做网页
4. 在 GitHub 新建**公开**仓库，推上去，Settings → Pages → `main` / `/docs`
5. 网址：`https://<你的用户名>.github.io/<仓库名>/`

## 隐私：先看这一段

免费的 GitHub Pages **只支持公开仓库**，私有仓库要付费套餐。公开仓库意味着：

- 网站任何人知道网址都能打开
- **仓库里的所有文件也是公开的**，包括 `state/tasks.yaml`、`state/reading.yaml` 和每天的日报 JSON

日报里的汇率、论文、讲座、前沿动态都是公开信息，没有问题。需要你自己判断的是**任务**和**鼓励**这两个模块：项目名和进度你介意公开吗？如果介意，有两个办法：

- 任务里只写泛化的名字（例如「App 项目 · 存储验证」），不写细节
- 网页上的「演示模式」按钮只是在屏幕上收起标了 `private: true` 的任务，**不是加密**：数据文件照样公开
- 以后换一个支持私有仓库、还能加访问密码的免费托管，代码不用改，因为整个网站是纯静态的

**绝对不要**把任何 API key、密码、token 提交到仓库里。

## 费用

- GitHub Pages：免费
- 汇率数据：Frankfurter API，免费、不需要 key
- 论文：arXiv API、Hugging Face Papers，免费
- 内容生成：`claude -p` 用的是你自己的 Claude 订阅或 API 额度，每天跑一次会消耗一些用量
