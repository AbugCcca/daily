import {
  el,
  isUnavailable,
  renderLineChart,
  renderUnavailable,
  renderWeatherIcon,
} from "../components.js";
import { t } from "../i18n.js";

function toFahrenheit(c) {
  return Math.round((Number(c) * 9) / 5 + 32);
}

function formatFetchedTime(iso) {
  if (!iso || typeof iso !== "string") return "";
  const match = iso.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : iso;
}

export default {
  id: "weather",
  no: "00",
  get title() {
    return t("mod_weather");
  },
  slot: "header-right",
  span: 1,

  summary(data) {
    if (isUnavailable(data)) return `${t("unavailablePrefix")}${data?.reason || ""}`;
    const cur = data.current ? `${data.current.temp_c}°C` : "";
    const range = `${data.today.low_c}–${data.today.high_c}°C`;
    return `${cur ? cur + " · " : ""}${range} · ${data.line}`;
  },

  renderCard(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data, true);
    }

    const tempC = data.current ? data.current.temp_c : data.today.high_c;
    const tempF = toFahrenheit(tempC);
    const code = data.current ? data.current.code : data.today.code;

    return el("div", { className: "m-weather-top" }, [
      el("div", { className: "m-weather-top-row" }, [
        el("span", { className: "m-weather-icon" }, [renderWeatherIcon(code, 24)]),
        el("div", { className: "m-weather-temps" }, [
          el("span", { className: "m-weather-c" }, `${tempC}°C`),
          el("span", { className: "m-weather-f" }, `${tempF}°F`),
        ]),
        el(
          "span",
          { className: "m-weather-range" },
          `${data.today.low_c}° / ${data.today.high_c}°`
        ),
      ]),
      el("p", { className: "m-weather-line" }, data.line),
    ]);
  },

  renderDetail(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const wrap = el("div", { className: "m-weather-detail" });
    const tempC = data.current ? data.current.temp_c : data.today.high_c;
    const tempF = toFahrenheit(tempC);
    const code = data.current ? data.current.code : data.today.code;
    const text = (data.current && data.current.text) || data.today.text || "";
    const apparentText =
      data.current && data.current.apparent_c !== null && data.current.apparent_c !== undefined
        ? t("feelsLike", data.current.apparent_c, toFahrenheit(data.current.apparent_c))
        : null;

    wrap.appendChild(
      el("div", { className: "m-weather-detail-hero" }, [
        el("div", { className: "m-weather-detail-main" }, [
          el("span", { className: "m-weather-icon" }, [renderWeatherIcon(code, 42)]),
          el("div", {}, [
            el("div", { className: "m-weather-detail-temp" }, `${tempC}°C · ${tempF}°F`),
            el(
              "div",
              { className: "m-weather-detail-sub" },
              [data.location, text, apparentText].filter(Boolean).join(" · ")
            ),
          ]),
        ]),
        el("p", { className: "m-weather-line" }, data.line),
      ])
    );

    const precipText =
      data.today.precip_prob !== null && data.today.precip_prob !== undefined
        ? `${data.today.precip_prob}%${
            data.today.precip_mm !== null && data.today.precip_mm !== undefined
              ? ` · ${data.today.precip_mm} mm`
              : ""
          }`
        : "—";

    const metrics = el("div", { className: "detail-section m-weather-metrics" }, [
      el("div", { className: "m-weather-metric" }, [
        el("div", { className: "m-weather-metric-label" }, t("todayHighLow")),
        el(
          "div",
          { className: "m-weather-metric-val" },
          `${data.today.high_c}°C / ${data.today.low_c}°C`
        ),
      ]),
      el("div", { className: "m-weather-metric" }, [
        el("div", { className: "m-weather-metric-label" }, t("precipLabel")),
        el("div", { className: "m-weather-metric-val" }, precipText),
      ]),
      el("div", { className: "m-weather-metric" }, [
        el("div", { className: "m-weather-metric-label" }, t("sunLabel")),
        el(
          "div",
          { className: "m-weather-metric-val" },
          `${data.today.sunrise || "—"} / ${data.today.sunset || "—"}`
        ),
      ]),
    ]);
    wrap.appendChild(metrics);

    if (Array.isArray(data.hourly) && data.hourly.length > 0) {
      const points = data.hourly.slice(0, 8);
      const chart = renderLineChart({
        labels: points.map((h) => h.time),
        series: [
          {
            values: points.map((h) => h.temp_c),
            color: "var(--accent)",
            strokeWidth: 2,
            showPoints: true,
          },
        ],
        width: 620,
        height: 150,
        smooth: true,
        showAxes: true,
        formatY: (v) => `${Math.round(v)}°`,
      });

      const strip = el(
        "div",
        { className: "m-weather-hourly-strip" },
        points.map((h) =>
          el("div", { className: "m-weather-hour-cell" }, [
            el("span", { className: "m-weather-hour-time" }, h.time),
            el("span", { className: "m-weather-icon" }, [renderWeatherIcon(h.code, 18)]),
            el("span", { className: "m-weather-hour-temp" }, `${h.temp_c}°`),
            el(
              "span",
              { className: "m-weather-hour-pop" },
              h.precip_prob !== null && h.precip_prob !== undefined ? `${h.precip_prob}%` : "—"
            ),
          ])
        )
      );

      wrap.appendChild(
        el("section", { className: "detail-section m-weather-hourly-wrap" }, [
          el("h3", { className: "detail-section-title" }, t("hourlyTitle")),
          chart,
          strip,
        ])
      );
    }

    const hhmm = formatFetchedTime(data.fetched_at);
    wrap.appendChild(
      el(
        "p",
        { className: "m-weather-footnote num" },
        `${data.source || "Open-Meteo"} · ${hhmm ? t("forecastAt", hhmm) : t("forecastFallback")}`
      )
    );

    return wrap;
  },
};
