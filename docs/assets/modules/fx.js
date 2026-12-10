import {
  el,
  isUnavailable,
  renderExtLink,
  renderLineChart,
  renderUnavailable,
} from "../components.js";
import { t } from "../i18n.js";

function formatChange(val) {
  if (val === null || val === undefined) return { text: "—", cls: "" };
  const n = Number(val);
  const sign = n > 0 ? "+" : "";
  const arrow = n > 0 ? "↑" : n < 0 ? "↓" : "";
  const cls = n > 0 ? "is-up" : n < 0 ? "is-down" : "";
  return { text: `${arrow} ${sign}${n.toFixed(4)} (${t("fxSevenDay")})`, cls };
}

export default {
  id: "fx",
  no: "01",
  get title() {
    return t("mod_fx");
  },
  slot: "grid",
  span: 2,

  summary(data) {
    if (isUnavailable(data)) return `${t("unavailablePrefix")}${data?.reason || ""}`;
    const chg =
      data.latest.change_7d !== null && data.latest.change_7d !== undefined
        ? `${data.latest.change_7d > 0 ? "+" : ""}${data.latest.change_7d.toFixed(4)}`
        : "";
    return `${data.latest.spot.toFixed(4)}${chg ? ` (${t("fxSevenDay")} ${chg})` : ""} · ${data.summary}`;
  },

  renderCard(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const chg = formatChange(data.latest.change_7d);
    const fixStr =
      data.latest.fix !== null && data.latest.fix !== undefined
        ? `${t("fxFixRate")} ${data.latest.fix.toFixed(4)}`
        : t("fxFixClosed");

    const series = Array.isArray(data.series) ? data.series : [];
    const miniChart = renderLineChart({
      labels: series.map((d) => d.date.slice(5)),
      series: [
        { values: series.map((d) => d.spot), color: "var(--accent)", strokeWidth: 2 },
        { values: series.map((d) => d.fix), color: "var(--text-muted)", strokeWidth: 1.4, dashed: true },
      ],
      width: 340,
      height: 86,
      smooth: false,
      showAxes: false,
    });

    return el("div", { className: "m-fx-card" }, [
      el("div", { className: "m-fx-card-top" }, [
        el("div", { className: "m-fx-numbers" }, [
          el("div", { className: "m-fx-spot-row" }, [
            el("span", { className: "m-fx-spot" }, data.latest.spot.toFixed(4)),
            el("span", { className: `m-fx-change ${chg.cls}` }, chg.text),
          ]),
          el("div", { className: "m-fx-fix num" }, `${fixStr} · ${data.latest.date}`),
        ]),
        el("div", { className: "m-fx-chart-box" }, [
          el("div", { className: "m-fx-legend" }, [
            el("span", { className: "m-fx-legend-item" }, [
              el("span", { className: "m-fx-swatch m-fx-swatch--spot" }),
              t("fxSpot30d"),
            ]),
            el("span", { className: "m-fx-legend-item" }, [
              el("span", { className: "m-fx-swatch m-fx-swatch--fix" }),
              t("fxFixRate"),
            ]),
          ]),
          miniChart,
        ]),
      ]),
      el("p", { className: "m-fx-summary" }, data.summary),
    ]);
  },

  renderDetail(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const wrap = el("div", { className: "m-fx-detail" });
    const chg = formatChange(data.latest.change_7d);
    const fixStr =
      data.latest.fix !== null && data.latest.fix !== undefined
        ? data.latest.fix.toFixed(4)
        : t("fxFixClosed");

    wrap.appendChild(
      el("div", { className: "m-fx-card-top" }, [
        el("div", { className: "m-fx-numbers" }, [
          el("div", { className: "m-fx-spot-row" }, [
            el("span", { className: "m-fx-spot" }, data.latest.spot.toFixed(4)),
            el("span", { className: `m-fx-change ${chg.cls}` }, chg.text),
          ]),
          el(
            "div",
            { className: "m-fx-fix num" },
            `${t("fxFixRate")} ${fixStr} · ${data.latest.source} · ${data.latest.date}`
          ),
        ]),
        el("div", { className: "m-fx-legend" }, [
          el("span", { className: "m-fx-legend-item" }, [
            el("span", { className: "m-fx-swatch m-fx-swatch--spot" }),
            t("fxSpotFull"),
          ]),
          el("span", { className: "m-fx-legend-item" }, [
            el("span", { className: "m-fx-swatch m-fx-swatch--fix" }),
            t("fxFixFull"),
          ]),
        ]),
      ])
    );

    const series = Array.isArray(data.series) ? data.series : [];
    if (series.length > 0) {
      const bigChart = renderLineChart({
        labels: series.map((d) => d.date.slice(5)),
        series: [
          { values: series.map((d) => d.spot), color: "var(--accent)", strokeWidth: 2.2 },
          { values: series.map((d) => d.fix), color: "var(--text-muted)", strokeWidth: 1.6, dashed: true },
        ],
        width: 760,
        height: 220,
        smooth: false,
        showAxes: true,
        formatY: (v) => v.toFixed(3),
      });
      wrap.appendChild(el("section", { className: "detail-section" }, [bigChart]));
    }

    wrap.appendChild(
      el("section", { className: "detail-section" }, [
        el("h3", { className: "detail-section-title" }, t("fxAnalysis")),
        el("p", { className: "m-fx-analysis" }, data.analysis),
      ])
    );

    if (data.for_you) {
      wrap.appendChild(
        el("section", { className: "detail-section" }, [
          el("h3", { className: "detail-section-title" }, t("fxForYou")),
          el("div", { className: "quote-block" }, data.for_you),
        ])
      );
    }

    if (Array.isArray(data.drivers) && data.drivers.length > 0) {
      wrap.appendChild(
        el("section", { className: "detail-section" }, [
          el("h3", { className: "detail-section-title" }, t("fxDrivers")),
          el(
            "div",
            { className: "m-fx-drivers" },
            data.drivers.map((drv) => {
              const isUp = drv.direction === "up";
              return el("div", { className: "m-fx-driver" }, [
                el("div", { className: "m-fx-driver-head" }, [
                  el("div", { className: "m-fx-driver-title" }, [
                    el(
                      "span",
                      { className: `m-fx-dir ${isUp ? "is-up" : "is-down"}` },
                      isUp ? "↑" : "↓"
                    ),
                    el("span", {}, drv.title),
                  ]),
                  renderExtLink(drv.source_url, t("fxSource")),
                ]),
                el("p", { className: "m-fx-driver-detail" }, drv.detail),
              ]);
            })
          ),
        ])
      );
    }

    if (Array.isArray(data.forecasts) && data.forecasts.length > 0) {
      const table = el("table", { className: "m-fx-table" }, [
        el("thead", {}, [
          el("tr", {}, [
            el("th", {}, t("fxColOrg")),
            el("th", {}, t("fxColTarget")),
            el("th", {}, t("fxColHorizon")),
            el("th", {}, t("fxColPublished")),
            el("th", {}, t("fxColSource")),
          ]),
        ]),
        el(
          "tbody",
          {},
          data.forecasts.map((f) =>
            el("tr", {}, [
              el("td", {}, f.org),
              el("td", { className: "num" }, f.target),
              el("td", {}, f.horizon),
              el("td", { className: "num" }, f.published || "—"),
              el("td", {}, renderExtLink(f.source_url, t("fxReport")) || "—"),
            ])
          )
        ),
      ]);

      wrap.appendChild(
        el("section", { className: "detail-section" }, [
          el("h3", { className: "detail-section-title" }, t("fxForecasts")),
          el("div", { className: "m-fx-table-wrap" }, [table]),
        ])
      );
    }

    return wrap;
  },
};
