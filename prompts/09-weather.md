# 09 · 天气（顶栏右侧）

## 数据来源
- 地点读 `config/site.yaml` 的 `weather`。
- 用 Open-Meteo（免费、无需 key），例如：
  `curl -s "https://api.open-meteo.com/v1/forecast?latitude=<lat>&longitude=<lon>&timezone=<tz>&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,precipitation_sum,sunrise,sunset&hourly=temperature_2m,precipitation_probability,weather_code&forecast_days=1"`

## 字段
- `location`、`source`（"Open-Meteo"）、`fetched_at`（带时区的时间）
- `current`：`temp_c`、`apparent_c`、`code`（WMO 天气代码）、`text`（中文，如「少云」）
- `today`：`high_c`、`low_c`、`code`、`text`、`precip_prob`、`precip_mm`、`sunrise`、`sunset`（"HH:MM"）
- `hourly`：从 08:00 到 22:00 每 2 小时一条：`time`、`temp_c`、`precip_prob`、`code`
- `line`：≤ 30 字的一句提醒，结合今天的任务说实用的话（带伞、加衣），不写空话

温度取整数。API 拿不到就写 `{"status": "unavailable", "reason": "…"}`，不要凭感觉估。
