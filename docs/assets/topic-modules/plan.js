import {
  el,
  renderEmptyState,
  renderKindIcon,
  renderLocalDot,
  renderResourceLink,
} from "../components.js";
import { getTopicToday } from "../topic-state.js";

const WEEKDAYS_ZH = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

let viewMode = "list";
let scrollToDayNum = null;

function weekdayLabel(dateStr) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return WEEKDAYS_ZH[new Date(y, (m || 1) - 1, d || 1).getDay()];
}

function findResource(topic, resourceId) {
  if (!resourceId) return null;
  return (topic.resources || []).find((r) => r.id === resourceId) || null;
}

export default {
  id: "plan",
  title: "计划",

  summary(topic, ui) {
    let total = 0;
    let done = 0;
    (topic.phases || []).forEach((p) => {
      (p.days || []).forEach((d) => {
        (d.items || []).forEach((it) => {
          total += 1;
          if (ui.isDone(it.id)) done += 1;
        });
      });
    });
    return `${(topic.phases || []).length} 个阶段 · 已完成 ${done} / ${total} 项`;
  },

  render(topic, ui) {
    const todayStr = getTopicToday(topic);
    const phases = topic.phases || [];
    if (phases.length === 0) {
      return renderEmptyState("暂无学习计划安排");
    }

    const wrap = el("div", { className: "t-plan" });

    // 大屏列表 / 日历切换
    const toolbar = el("div", { className: "t-plan-toolbar" }, [
      el("div", { className: "t-plan-legend" }, [
        el("span", { className: "t-legend-chip is-today" }, "今天"),
        el("span", { className: "t-legend-chip is-past" }, "过去未完成"),
      ]),
      el("div", { className: "mode-switch t-plan-view-switch", role: "group", "aria-label": "视图切换" }, [
        el(
          "button",
          {
            type: "button",
            className: viewMode === "list" ? "mode-btn is-active" : "mode-btn",
            onClick: () => {
              viewMode = "list";
              ui.navigate("plan");
            },
          },
          "列表"
        ),
        el(
          "button",
          {
            type: "button",
            className: viewMode === "calendar" ? "mode-btn is-active" : "mode-btn",
            onClick: () => {
              viewMode = "calendar";
              ui.navigate("plan");
            },
          },
          "日历"
        ),
      ]),
    ]);
    wrap.appendChild(toolbar);

    // 日历视图（4 行 × 7 列）
    if (viewMode === "calendar") {
      const allDays = [];
      phases.forEach((phase, pIdx) => {
        (phase.days || []).forEach((dayObj) => {
          allDays.push({ phaseIdx: pIdx + 1, phaseTitle: phase.title, dayObj });
        });
      });

      const calGrid = el(
        "div",
        { className: "t-plan-cal" },
        allDays.map(({ phaseIdx, dayObj }) => {
          const items = dayObj.items || [];
          const doneCount = items.filter((it) => ui.isDone(it.id)).length;
          const ratio = items.length > 0 ? doneCount / items.length : 0;
          const level = ratio === 0 ? 0 : ratio < 0.5 ? 1 : ratio < 1 ? 2 : 3;
          const isToday = dayObj.date === todayStr;

          return el(
            "button",
            {
              type: "button",
              className: [
                "t-cal-cell",
                `phase-${phaseIdx}`,
                `fill-${level}`,
                isToday ? "is-today" : "",
              ]
                .filter(Boolean)
                .join(" "),
              "aria-label": `第 ${dayObj.day} 天（${dayObj.date}），完成 ${doneCount}/${items.length}`,
              onClick: () => {
                scrollToDayNum = dayObj.day;
                viewMode = "list";
                ui.navigate("plan");
              },
            },
            [
              el("div", { className: "t-cal-top" }, [
                el("span", { className: "t-cal-day num" }, `D${dayObj.day}`),
                el("span", { className: "t-cal-date num" }, dayObj.date.slice(5)),
              ]),
              el("div", { className: "t-cal-count num" }, `${doneCount}/${items.length}`),
            ]
          );
        })
      );

      wrap.appendChild(calGrid);
      return wrap;
    }

    // 列表视图（按阶段分组）
    const phasesWrap = el("div", { className: "t-plan-phases" });
    phases.forEach((phase, pIdx) => {
      const phaseIdx = pIdx + 1;
      const phaseSection = el("section", { className: "t-card t-plan-phase" }, [
        el("div", { className: "t-plan-phase-head" }, [
          el("span", { className: `phase-pill phase-${phaseIdx}` }, `阶段 ${phaseIdx}`),
          el("h2", { className: "t-plan-phase-title" }, phase.title),
        ]),
        el("p", { className: "t-phase-goal" }, phase.goal),
      ]);

      const daysList = el("div", { className: "t-plan-days" });
      (phase.days || []).forEach((dayObj) => {
        const isToday = dayObj.date === todayStr;
        const isPast = dayObj.date < todayStr;
        const dayBlock = el(
          "div",
          {
            className: isToday ? "t-plan-day is-today" : "t-plan-day",
            dataset: { planDay: dayObj.day },
          },
          [
            el("div", { className: "t-plan-day-head" }, [
              el(
                "span",
                { className: "t-plan-day-title num" },
                `第 ${dayObj.day} 天 · ${dayObj.date} · ${weekdayLabel(dayObj.date)}`
              ),
              isToday ? el("span", { className: "chip chip--accent" }, "今天") : null,
            ]),
            el(
              "ul",
              { className: "t-checklist" },
              (dayObj.items || []).map((item) => {
                const checked = ui.isDone(item.id);
                const pastUndone = isPast && !checked;
                const res = findResource(topic, item.resource_id);
                const inputId = `plan-${item.id}`;
                return el(
                  "li",
                  {
                    className: [
                      "t-check-item",
                      checked ? "is-done" : "",
                      pastUndone ? "is-past-undone" : "",
                    ]
                      .filter(Boolean)
                      .join(" "),
                  },
                  [
                    el("input", {
                      type: "checkbox",
                      id: inputId,
                      className: "t-checkbox",
                      checked,
                      onChange: () => ui.toggle(item.id),
                    }),
                    el("div", { className: "t-check-body" }, [
                      el("div", { className: "t-check-top" }, [
                        renderKindIcon(item.kind),
                        el("label", { for: inputId, className: "t-check-title" }, item.title),
                        renderLocalDot(ui.hasLocalChange(item.id)),
                        el("span", { className: "t-check-min num" }, `${item.minutes} 分钟`),
                      ]),
                      res ? el("div", { className: "t-check-meta" }, [renderResourceLink(res)]) : null,
                    ]),
                  ]
                );
              })
            ),
          ]
        );
        daysList.appendChild(dayBlock);
      });
      phaseSection.appendChild(daysList);

      if (phase.checkpoint) {
        const cp = phase.checkpoint;
        const cpId = `plan-cp-${cp.id}`;
        phaseSection.appendChild(
          el("div", { className: "t-phase-cp" }, [
            el("div", { className: "t-phase-cp-label" }, "阶段检查点"),
            el("div", { className: "t-check-item" }, [
              el("input", {
                type: "checkbox",
                id: cpId,
                className: "t-checkbox",
                checked: ui.isDone(cp.id),
                onChange: () => ui.toggle(cp.id),
              }),
              el("label", { for: cpId, className: "t-check-title" }, [
                cp.prompt,
                renderLocalDot(ui.hasLocalChange(cp.id)),
              ]),
            ]),
          ])
        );
      }

      phasesWrap.appendChild(phaseSection);
    });

    wrap.appendChild(phasesWrap);

    if (scrollToDayNum !== null) {
      const targetNum = scrollToDayNum;
      scrollToDayNum = null;
      requestAnimationFrame(() => {
        const elTarget = wrap.querySelector(`[data-plan-day="${targetNum}"]`);
        if (elTarget) {
          elTarget.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    }

    return wrap;
  },
};
