#!/usr/bin/env bash
# 每天早上在你的 Linux 上跑一次：生成日报 JSON → 推到 GitHub → Pages 自动更新。
# cron 示例（每天 6:40）：40 6 * * * /path/to/fengyue-daily/scripts/run_daily.sh >> /path/to/fengyue-daily/logs/daily.log 2>&1
#
# 说明：
# - claude -p 是 Claude Code 的非交互模式，用的是你自己的 Claude 订阅或 API 额度。
# - --allowedTools 决定它能不能联网搜索、写文件；参数写法以 `claude --help` 为准，版本变了就改这里。

set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p logs docs/data/daily

# 逻辑日：凌晨 4 点前算前一天
TODAY=$(date -d '-4 hours' +%F)
OUT="docs/data/daily/${TODAY}.json"

echo "[$(date '+%F %T')] 开始生成 ${TODAY}"

git pull --rebase --quiet || true

claude -p "按 prompts/00-daily.md 生成 ${TODAY} 的日报。" \
  --allowedTools "Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,Bash(curl:*),Bash(python3:*),Bash(date:*)"

# 生成失败就不推送，保留昨天的页面
python3 - "$OUT" <<'PY'
import json, sys
path = sys.argv[1]
data = json.load(open(path, encoding="utf-8"))
need = ["date", "fx", "tasks", "frontier", "talks", "gaps", "cheer", "keywords", "papers"]
missing = [k for k in need if k not in data]
if missing:
    sys.exit(f"缺字段：{missing}")
try:
    import jsonschema
    jsonschema.validate(data, json.load(open("schema/daily.schema.json", encoding="utf-8")))
    print("schema 校验通过")
except ImportError:
    print("未安装 jsonschema，只做了基本检查（pip install jsonschema 可开启完整校验）")
PY

git add docs/data state
git commit -m "chore(daily): ${TODAY}" --quiet || echo "没有变化，跳过提交"
git push --quiet

echo "[$(date '+%F %T')] 完成：${OUT}"
