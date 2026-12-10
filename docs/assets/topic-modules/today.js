import {
  el,
  renderChip,
  renderEmptyState,
  renderKindIcon,
  renderLocalDot,
  renderQuoteBlock,
  renderResourceLink,
} from "../components.js";
import { getTopicToday } from "../topic-state.js";

function findResource(topic, resourceId) {
  if (!resourceId) return null;
  return (topic.resources || []).find((r) => r.id === resourceId) || null;
}

function getLatestLog(topic) {
  const list = [...(topic.log || [])];
  list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return list[0] || null;
}

export default {
  id: "today",
  title: "今天",

  summary(topic, ui) {
    const todayStr = getTopicToday(topic);
    let todayItems = [];
    for (const p of topic.phases || []) {
      const found = (p.days || []).find((d) => d.date === todayStr);
      if (found) {
        todayItems = found.items || [];
        break;
      }
    }
    const undone = todayItems.filter((it) => !ui.isDone(it.id));
    if (todayItems.length === 0) return "今天暂无排期任务";
    if (undone.length === 0) return `今天 ${todayItems.length} 项已全部完成`;
    return `待完成 ${undone.length} 项 · ${undone[0].title}`;
  },

  render(topic, ui) {
    const todayStr = getTopicToday(topic);
    let currentPhase = null;
    let currentPhaseIdx = 1;
    let todayDay = null;
    const pastUndone = [];

    (topic.phases || []).forEach((phase, idx) => {
      (phase.days || []).forEach((dayObj) => {
        if (dayObj.date === todayStr) {
          currentPhase = phase;
          currentPhaseIdx = idx + 1;
          todayDay = dayObj;
        } else if (dayObj.date < todayStr) {
          (dayObj.items || []).forEach((item) => {
            if (!ui.isDone(item.id)) {
              pastUndone.push({ item, dayObj });
            }
          });
        }
      });
    });

    if (!currentPhase && (topic.phases || []).length > 0) {
      currentPhase = topic.phases[0];
      currentPhaseIdx = 1;
    }

    const wrap = el("div", { className: "t-today" });
    const mainCol = el("div", { className: "t-today-main" });
    const sideCol = el("aside", { className: "t-today-side" });

    // 1. 今天的计划条目
    const todaySection = el("section", { className: "t-card" });
    const todayItems = (todayDay && todayDay.items) || [];
    const totalMinutes = todayItems.reduce((sum, it) => sum + (Number(it.minutes) || 0), 0);

    todaySection.appendChild(
      el("div", { className: "t-section-head" }, [
        el("h2", { className: "t-section-title" }, [
          todayDay ? `第 ${todayDay.day} 天 · ${todayDay.date}` : `今天 · ${todayStr}`,
        ]),
        el(
          "button",
          {
            type: "button",
            className: "t-btn t-btn--primary",
            onClick: () => ui.navigate("log", { openNew: true }),
          },
          "写今天的记录"
        ),
      ])
    );

    if (todayItems.length === 0) {
      todaySection.appendChild(renderEmptyState("今天没有排期任务，可以去学习记录或补一补前几天内容。"));
    } else {
      const list = el(
        "ul",
        { className: "t-checklist" },
        todayItems.map((item) => {
          const checked = ui.isDone(item.id);
          const res = findResource(topic, item.resource_id);
          const inputId = `today-${item.id}`;
          return el(
            "li",
            { className: checked ? "t-check-item is-done" : "t-check-item" },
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
      );
      todaySection.appendChild(list);
      todaySection.appendChild(
        el("div", { className: "t-today-total num" }, `今天约 ${totalMinutes} 分钟`)
      );
    }
    mainCol.appendChild(todaySection);

    // 2. 上次的丝
    const latestLog = getLatestLog(topic);
    if (latestLog && (latestLog.next || latestLog.stuck)) {
      const silkCard = el("section", { className: "t-card" }, [
        el("h3", { className: "t-card-subhead" }, "上次的丝"),
        latestLog.next
          ? renderQuoteBlock(latestLog.next, "上次说下次从这里开始")
          : renderEmptyState("上次未填写下一步提示"),
        latestLog.stuck
          ? el("p", { className: "t-today-stuck" }, `上次卡在：${latestLog.stuck}`)
          : null,
      ]);
      mainCol.appendChild(silkCard);
    }

    // 3. 补一补（过去未完成，最多 3 条折叠）
    if (pastUndone.length > 0) {
      const shown = pastUndone.slice(0, 3);
      const details = el("details", { className: "t-card t-today-catchup" }, [
        el(
          "summary",
          { className: "t-catchup-summary" },
          `补一补（前几天还有 ${pastUndone.length} 项未勾，先列 ${shown.length} 项）`
        ),
        el(
          "ul",
          { className: "t-checklist", style: "margin-top: 12px;" },
          shown.map(({ item, dayObj }) => {
            const inputId = `catchup-${item.id}`;
            const res = findResource(topic, item.resource_id);
            return el("li", { className: "t-check-item is-past-undone" }, [
              el("input", {
                type: "checkbox",
                id: inputId,
                className: "t-checkbox",
                checked: ui.isDone(item.id),
                onChange: () => ui.toggle(item.id),
              }),
              el("div", { className: "t-check-body" }, [
                el("div", { className: "t-check-top" }, [
                  renderKindIcon(item.kind),
                  el("label", { for: inputId, className: "t-check-title" }, item.title),
                  renderLocalDot(ui.hasLocalChange(item.id)),
                  el("span", { className: "t-check-min num" }, `第 ${dayObj.day} 天 · ${item.minutes} 分钟`),
                ]),
                res ? el("div", { className: "t-check-meta" }, [renderResourceLink(res)]) : null,
              ]),
            ]);
          })
        ),
      ]);
      mainCol.appendChild(details);
    }

    // 4. 当前阶段 + 检查点（放右侧/底部）
    if (currentPhase) {
      const cp = currentPhase.checkpoint;
      const cpChecked = cp ? ui.isDone(cp.id) : false;
      const cpId = cp ? `today-cp-${cp.id}` : "";

      const phaseBox = el("section", { className: `t-card t-phase-card phase-${currentPhaseIdx}` }, [
        el("div", { className: "t-phase-tag-row" }, [
          el("span", { className: `phase-pill phase-${currentPhaseIdx}` }, `阶段 ${currentPhaseIdx}`),
        ]),
        el("h3", { className: "t-phase-title" }, currentPhase.title),
        el("p", { className: "t-phase-goal" }, currentPhase.goal),
        cp
          ? el("div", { className: "t-phase-cp" }, [
              el("div", { className: "t-phase-cp-label" }, "阶段检查点"),
              el("div", { className: "t-check-item" }, [
                el("input", {
                  type: "checkbox",
                  id: cpId,
                  className: "t-checkbox",
                  checked: cpChecked,
                  onChange: () => ui.toggle(cp.id),
                }),
                el("label", { for: cpId, className: "t-check-title" }, [
                  cp.prompt,
                  renderLocalDot(ui.hasLocalChange(cp.id)),
                ]),
              ]),
            ])
          : null,
      ]);
      sideCol.appendChild(phaseBox);
    }

    wrap.appendChild(mainCol);
    wrap.appendChild(sideCol);
    return wrap;
  },
};
