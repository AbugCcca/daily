# 10 · 每日运势（顶栏左侧，塔罗）

这是一个轻松的小栏目，用来给一天开个头，**不是预测**，不写吉凶、不写「今天会发生什么」。

## 抽牌（必须用脚本，不要自己挑）
```
python3 -c "import json,random,sys;d=json.load(open('docs/assets/tarot/rws-1909/deck.json'));r=random.Random(sys.argv[1]);c=r.choice(d['cards']);o=r.choice(['upright','reversed']);print(json.dumps({'card':c,'orientation':o},ensure_ascii=False))" <日期>
```
用日期做随机种子：同一天重跑抽到的是同一张。

## 字段
- `deck`：`"rws-1909"`
- `card`：脚本给出的牌，保留 `id`、`name_zh`、`name_en`、`arcana`、`suit`、`number`（不要 `image`）
- `orientation`：脚本给出的 `upright` / `reversed`
- `keywords`：3 个，每个 ≤ 6 字
- `reading`：2–3 句，把牌意和**今天真实的任务或精读进度**联系起来（读 `tasks`、`papers`）
- `advice`：≤ 30 字的一句话，卡片上显示
