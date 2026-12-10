import { el, renderEmptyState, renderLocalDot, svgEl } from "../components.js";
import { computeTopicStats, formatLocalDateStr, getTopicToday } from "../topic-state.js";

let showNewForm = false;

export function requestOpenNewLogForm() {
  showNewForm = true;
}

function parseLocalDate(dateStr) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function buildPlanLookups(topic) {
  const itemTitleMap = new Map();
  const dateInfoMap = new Map();
  (topic.phases || []).forEach((phase, pIdx) => {
    (phase.days || []).forEach((dayObj) => {
      dateInfoMap.set(dayObj.date, { day: dayObj.day, phaseIdx: pIdx + 1 });
      (dayObj.items || []).forEach((it) => {
        itemTitleMap.set(it.id, it.title);
      });
    });
  });
  return { itemTitleMap, dateInfoMap };
}

function computeStreak(loggedDatesSet, todayStr, startStr) {
  let cursor = parseLocalDate(todayStr);
  const startD = parseLocalDate(startStr);
  if (!loggedDatesSet.has(todayStr)) {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  let streak = 0;
  while (cursor >= startD) {
    const key = formatLocalDateStr(cursor);
    if (loggedDatesSet.has(key)) {
      streak += 1;
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function renderMinutesBarChart(topic, logsByDate, dateInfoMap, todayStr) {
  const startD = parseLocalDate(topic.start);
  const todayD = parseLocalDate(todayStr);
  const days = [];
  const cur = new Date(startD);
  while (cur <= todayD) {
    const ds = formatLocalDateStr(cur);
    const info = dateInfoMap.get(ds) || { day: days.length + 1, phaseIdx: 1 };
    const mins = logsByDate.get(ds) || 0;
    days.push({ date: ds, day: info.day, phaseIdx: info.phaseIdx, minutes: mins });
    cur.setDate(cur.getDate() + 1);
  }

  if (days.length === 0) return null;

  const maxMin = Math.max(topic.daily_minutes || 60, ...days.map((d) => d.minutes), 30);
  const width = Math.max(320, days.length * 36 + 24);
  const height = 132;
  const padX = 14;
  const padTop = 18;
  const padBottom = 24;
  const plotH = height - padTop - padBottom;
  const stepW = (width - padX * 2) / days.length;
  const barW = Math.min(22, Math.max(8, stepW * 0.62));

  const svg = svgEl("svg", {
    viewBox: `0 0 ${width} ${height}`,
    class: "t-log-svg",
    role: "img",
    "aria-label": "每日学习分钟柱状图",
  });

  days.forEach((d, idx) => {
    const cx = padX + idx * stepW + stepW / 2;
    const x = cx - barW / 2;
    if (d.minutes > 0) {
      const barH = Math.max(4, (d.minutes / maxMin) * plotH);
      const y = padTop + (plotH - barH);
      svg.appendChild(
        svgEl("rect", {
          x: x.toFixed(1),
          y: y.toFixed(1),
          width: barW.toFixed(1),
          height: barH.toFixed(1),
          rx: "2",
          fill: `var(--phase-${d.phaseIdx})`,
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: cx.toFixed(1),
            y: (y - 4).toFixed(1),
            "text-anchor": "middle",
            fill: "var(--text-muted)",
            "font-size": "10",
            "font-family": "var(--font-num)",
          },
          String(d.minutes)
        )
      );
    } else {
      const emptyH = 12;
      const y = padTop + (plotH - emptyH);
      svg.appendChild(
        svgEl("rect", {
          x: x.toFixed(1),
          y: y.toFixed(1),
          width: barW.toFixed(1),
          height: emptyH,
          rx: "2",
          fill: "none",
          stroke: "var(--border-strong)",
          "stroke-dasharray": "2 2",
        })
      );
    }

    svg.appendChild(
      svgEl(
        "text",
        {
          x: cx.toFixed(1),
          y: height - 6,
          "text-anchor": "middle",
          fill: "var(--text-muted)",
          "font-size": "10",
          "font-family": "var(--font-num)",
        },
        `D${d.day}`
      )
    );
  });

  return el("div", { className: "t-log-chart-wrap" }, [svg]);
}

export default {
  id: "log",
  title: "学习记录",

  summary(topic) {
    const logs = topic.log || [];
    const totalMin = logs.reduce((s, l) => s + (Number(l.minutes) || 0), 0);
    return `已记 ${logs.length} 次 · 累计 ${totalMin} 分钟`;
  },

  render(topic, ui) {
    const stats = computeTopicStats(topic, ui);
    const todayStr = getTopicToday(topic);
    const { itemTitleMap, dateInfoMap } = buildPlanLookups(topic);
    const addedSet = new Set(
      (ui.getState("log_added") || []).map((e) => `${e.date}|${e.minutes}|${e.did}`)
    );

    const logs = [...(topic.log || [])].sort((a, b) =>
      String(b.date).localeCompare(String(a.date))
    );

    const logsByDate = new Map();
    logs.forEach((l) => {
      logsByDate.set(l.date, (logsByDate.get(l.date) || 0) + (Number(l.minutes) || 0));
    });

    const totalMinutes = logs.reduce((s, l) => s + (Number(l.minutes) || 0), 0);
    const plannedTotalMin = stats.totalDays * (topic.daily_minutes || 60);
    const loggedDaysCount = logsByDate.size;
    const streak = computeStreak(new Set(logsByDate.keys()), todayStr, topic.start);

    const wrap = el("div", { className: "t-log" });

    // 顶部三个数字 + 新建按钮
    const statsBar = el("div", { className: "t-log-top" }, [
      el("div", { className: "t-log-metrics" }, [
        el("div", { className: "t-metric-box" }, [
          el("div", { className: "t-metric-label" }, "累计时长 / 计划总时长"),
          el("div", { className: "t-metric-val num" }, `${totalMinutes} / ${plannedTotalMin} 分钟`),
        ]),
        el("div", { className: "t-metric-box" }, [
          el("div", { className: "t-metric-label" }, "学习天数 / 已过天数"),
          el("div", { className: "t-metric-val num" }, `${loggedDaysCount} / ${stats.elapsedDays} 天`),
        ]),
        el("div", { className: "t-metric-box" }, [
          el("div", { className: "t-metric-label" }, "当前连续天数"),
          el("div", { className: "t-metric-val num" }, `${streak} 天`),
        ]),
      ]),
      el(
        "button",
        {
          type: "button",
          className: "t-btn t-btn--primary",
          onClick: () => {
            showNewForm = !showNewForm;
            ui.navigate("log");
          },
        },
        showNewForm ? "收起表单" : "＋ 新建记录"
      ),
    ]);
    wrap.appendChild(statsBar);

    // 新建记录表单
    if (showNewForm) {
      let todayItems = [];
      (topic.phases || []).forEach((p) => {
        const d = (p.days || []).find((x) => x.date === todayStr);
        if (d) todayItems = d.items || [];
      });

      const dateInput = el("input", { type: "date", className: "t-input", value: todayStr });
      const minInput = el("input", {
        type: "number",
        className: "t-input",
        min: "1",
        max: "600",
        value: String(topic.daily_minutes || 60),
      });
      const didInput = el("textarea", {
        className: "t-textarea",
        rows: "3",
        placeholder: "今天做了什么…",
      });
      const stuckInput = el("input", {
        type: "text",
        className: "t-input",
        placeholder: "卡在哪（可选）",
      });
      const nextInput = el("input", {
        type: "text",
        className: "t-input",
        placeholder: "下次从哪开始（可选）",
      });

      const checkedItemIds = new Set();
      const itemsCheckboxes = todayItems.map((it) => {
        const id = `newlog-item-${it.id}`;
        const cb = el("input", {
          type: "checkbox",
          id,
          className: "t-checkbox",
          onChange: (e) => {
            if (e.target.checked) checkedItemIds.add(it.id);
            else checkedItemIds.delete(it.id);
          },
        });
        return el("label", { for: id, className: "t-log-pick-item" }, [cb, el("span", {}, it.title)]);
      });

      const form = el("form", {
        className: "t-card t-log-form",
        onSubmit: (e) => {
          e.preventDefault();
          const did = didInput.value.trim();
          if (!did) return;
          const dVal = dateInput.value || todayStr;
          const info = dateInfoMap.get(dVal);
          const entry = {
            date: dVal,
            day: info ? info.day : stats.elapsedDays,
            minutes: Math.max(1, Number(minInput.value) || 30),
            did,
          };
          if (stuckInput.value.trim()) entry.stuck = stuckInput.value.trim();
          if (nextInput.value.trim()) entry.next = nextInput.value.trim();
          if (checkedItemIds.size > 0) entry.items = Array.from(checkedItemIds);

          showNewForm = false;
          ui.addLog(entry);
        },
      }, [
        el("h3", { className: "t-card-subhead" }, "新建学习记录"),
        el("div", { className: "t-form-grid" }, [
          el("label", { className: "t-field" }, [
            el("span", { className: "t-field-label" }, "日期"),
            dateInput,
          ]),
          el("label", { className: "t-field" }, [
            el("span", { className: "t-field-label" }, "学习分钟"),
            minInput,
          ]),
        ]),
        el("label", { className: "t-field" }, [
          el("span", { className: "t-field-label" }, "做了什么"),
          didInput,
        ]),
        el("div", { className: "t-form-grid" }, [
          el("label", { className: "t-field" }, [
            el("span", { className: "t-field-label" }, "卡在哪"),
            stuckInput,
          ]),
          el("label", { className: "t-field" }, [
            el("span", { className: "t-field-label" }, "下次从哪开始"),
            nextInput,
          ]),
        ]),
        itemsCheckboxes.length > 0
          ? el("div", { className: "t-field" }, [
              el("span", { className: "t-field-label" }, "关联今天条目"),
              el("div", { className: "t-log-pick-list" }, itemsCheckboxes),
            ])
          : null,
        el("div", { className: "t-art-actions" }, [
          el("button", { type: "submit", className: "t-btn t-btn--primary" }, "保存记录"),
          el(
            "button",
            {
              type: "button",
              className: "t-btn",
              onClick: () => {
                showNewForm = false;
                ui.navigate("log");
              },
            },
            "取消"
          ),
        ]),
      ]);
      wrap.appendChild(form);
    }

    // 每日分钟 SVG 柱状图
    const chart = renderMinutesBarChart(topic, logsByDate, dateInfoMap, todayStr);
    if (chart) {
      wrap.appendChild(
        el("section", { className: "t-card" }, [
          el("h3", { className: "t-card-subhead" }, "每日学习分钟"),
          chart,
        ])
      );
    }

    // 日志列表（倒序）
    if (logs.length === 0) {
      wrap.appendChild(renderEmptyState("还没有学习记录，点右上角记下第一笔"));
    } else {
      wrap.appendChild(
        el(
          "div",
          { className: "t-log-list" },
          logs.map((entry) => {
            const isLocal = addedSet.has(`${entry.date}|${entry.minutes}|${entry.did}`);
            const itemTitles = (entry.items || [])
              .map((id) => itemTitleMap.get(id))
              .filter(Boolean);

            return el("article", { className: "t-card t-log-entry" }, [
              el("div", { className: "t-log-entry-head" }, [
                el("div", { className: "t-log-entry-meta num" }, [
                  el("span", { className: "t-log-date" }, entry.date),
                  el("span", {}, `第 ${entry.day} 天`),
                  renderLocalDot(isLocal),
                ]),
                el("span", { className: "chip chip--accent num" }, `${entry.minutes} 分钟`),
              ]),
              el("p", { className: "t-log-did" }, entry.did),
              entry.stuck ? el("p", { className: "t-today-stuck" }, `卡在：${entry.stuck}`) : null,
              entry.next ? el("p", { className: "t-log-next" }, `下次：${entry.next}`) : null,
              itemTitles.length > 0
                ? el("div", { className: "t-log-items" }, `关联计划：${itemTitles.join(" · ")}`)
                : null,
            ]);
          })
        )
      );
    }

    return wrap;
  },
};
