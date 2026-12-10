#!/usr/bin/env bash
# 每天早上在你的 Linux 上跑一次：生成日报 JSON → 推到 GitHub → Pages 自动更新。
# cron 示例（每天 6:40）：40 6 * * * /path/to/fengyue-daily/scripts/run_daily.sh >> /path/to/fengyue-daily/logs/daily.log 2>&1
#
# 说明：
# - claude -p 是 Claude Code 的非交互模式，用的是你自己的 Claude 订阅或 API 额度。
# - --allowedTools 决定它能不能联网搜索、写文件；参数写法以 `claude --help` 为准，版本变了就改这里。
# - 本地试跑、不想推送：NO_PUSH=1 scripts/run_daily.sh
# - 补跑某一天：DATE=2026-12-01 scripts/run_daily.sh

set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p logs docs/data/daily

# cron 的 PATH 很短，常常找不到 claude；把常见安装位置加进来
export PATH="$HOME/.local/bin:$HOME/.claude/local:$HOME/.npm-global/bin:/usr/local/bin:/opt/homebrew/bin:$PATH"

# 同一时间只跑一份（cron 和手动撞上时不会互相覆盖）
LOCK="logs/.daily.lock"
if ! mkdir "$LOCK" 2>/dev/null; then
  echo "[$(date '+%F %T')] 已有一份在跑（$LOCK 存在），跳过。如果确定没有在跑，删掉这个目录再试。"
  exit 0
fi
trap 'rmdir "$LOCK"' EXIT

# 逻辑日：凌晨 4 点前算前一天。GNU date（Linux）和 BSD date（macOS）写法不同，两种都支持
if [ -n "${DATE:-}" ]; then
  TODAY="$DATE"
elif date -d '-4 hours' +%F >/dev/null 2>&1; then
  TODAY=$(date -d '-4 hours' +%F)
else
  TODAY=$(date -v-4H +%F)
fi
OUT="docs/data/daily/${TODAY}.json"

echo "[$(date '+%F %T')] 开始生成 ${TODAY}"

command -v claude >/dev/null || { echo "找不到 claude 命令，请检查安装位置并加到上面的 PATH"; exit 1; }
if grep -q 'level: TODO' config/interests.yaml; then
  echo "提醒：config/interests.yaml 里还有 level: TODO，论文和补课的难度会不准。"
fi

git pull --rebase --quiet || echo "git pull 失败，继续用本地版本生成"

# 记下开始时间：生成完要确认文件是这次写的，不是上次留下的
STAMP="logs/.daily.start"
touch "$STAMP"

claude -p "按 prompts/00-daily.md 生成 ${TODAY} 的日报。" \
  --allowedTools "Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,Bash(curl:*),Bash(python3:*),Bash(date:*)"

# 校验；不通过就不推送，网站保留昨天的页面
python3 - "$OUT" "$TODAY" "$STAMP" <<'PY'
import json, os, sys
path, today, stamp = sys.argv[1:4]
if not os.path.exists(path):
    sys.exit(f"没有生成 {path}")
if os.path.getmtime(path) < os.path.getmtime(stamp):
    sys.exit(f"{path} 不是这次生成的（比开始时间旧）")
data = json.load(open(path, encoding="utf-8"))
need = ["date", "issue", "generated_at", "fx", "tasks", "frontier", "talks", "gaps", "cheer", "keywords", "papers"]
missing = [k for k in need if k not in data]
if missing:
    sys.exit(f"缺字段：{missing}")
if data["date"] != today:
    sys.exit(f"date 字段是 {data['date']}，应该是 {today}")
if data.get("sample"):
    sys.exit("生成的日报带着 sample: true，应该去掉")
optional = ["weather"]  # 顶栏天气：缺了不拦发布，只提醒（今日一卦在网页上现场起卦，不用生成）
lacking = [k for k in optional if k not in data]
if lacking:
    print("提醒：没有生成 " + "、".join(lacking) + "，顶栏会显示「今天没拿到数据」")
if "en" not in data:
    print("提醒：没有 en 英文版，切到 EN 时会显示中文")
down = [k for k in need[3:] + optional if isinstance(data.get(k), dict) and data[k].get("status") == "unavailable"]
print("降级的模块：" + ("、".join(down) if down else "无"))
try:
    import jsonschema
    jsonschema.validate(data, json.load(open("schema/daily.schema.json", encoding="utf-8")))
    print("schema 校验通过")
except ImportError:
    print("未安装 jsonschema，只做了基本检查（pip install jsonschema 可开启完整校验）")
PY

# 重建 docs/data/index.json：不依赖 Claude 记得去改。
# 有真实日报之后，示例数据（sample: true）不再出现在日期列表里。
python3 - <<'PY'
import json, glob, os
daily = []
for f in glob.glob("docs/data/daily/*.json"):
    try:
        d = json.load(open(f, encoding="utf-8"))
    except Exception as e:
        print(f"跳过坏文件 {f}：{e}")
        continue
    daily.append((os.path.basename(f)[:-5], bool(d.get("sample"))))
real = sorted((d for d, s in daily if not s), reverse=True)
dates = real or sorted((d for d, _ in daily), reverse=True)
weeks = sorted((os.path.basename(f)[:-5] for f in glob.glob("docs/data/weekly/*.json")), reverse=True)
idx = {"latest": dates[0] if dates else None, "dates": dates, "weeks": weeks}
with open("docs/data/index.json", "w", encoding="utf-8") as fh:
    json.dump(idx, fh, ensure_ascii=False, indent=2)
    fh.write("\n")
print(f"index.json：latest={idx['latest']}，共 {len(dates)} 天")
PY

if [ -n "${NO_PUSH:-}" ]; then
  echo "[$(date '+%F %T')] NO_PUSH：已生成 ${OUT}，没有提交和推送"
  exit 0
fi

git add docs/data state
git commit -m "chore(daily): ${TODAY}" --quiet || echo "没有变化，跳过提交"
git push --quiet

echo "[$(date '+%F %T')] 完成：${OUT}"
