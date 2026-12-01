#!/usr/bin/env bash
# 每周一早上跑一次，汇总上周的日报。
# cron 示例（周一 7:10）：10 7 * * 1 /path/to/fengyue-daily/scripts/run_weekly.sh >> /path/to/fengyue-daily/logs/weekly.log 2>&1

set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p logs docs/data/weekly

# 上周的 ISO 周号，例如 2026-W47
WEEK=$(date -d 'last week' +%G-W%V)

git pull --rebase --quiet || true

claude -p "按 prompts/weekly.md 生成 ${WEEK} 的周报。" \
  --allowedTools "Read,Write,Edit,Glob,Grep,WebFetch,Bash(curl:*),Bash(python3:*),Bash(date:*)"

python3 -c "import json,sys; json.load(open('docs/data/weekly/${WEEK}.json', encoding='utf-8'))"

git add docs/data
git commit -m "chore(weekly): ${WEEK}" --quiet || echo "没有变化，跳过提交"
git push --quiet
