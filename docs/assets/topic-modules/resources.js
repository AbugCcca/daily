import { el, renderChip, renderEmptyState, renderExtLink, renderLocalDot } from "../components.js";

const TYPE_ORDER = ["课程", "论文", "博客 / 教程", "视频 / 讲座", "代码仓库", "书", "工具 / 数据集"];
const STATE_CYCLE = ["未开始", "在看", "看完", "跳过"];

const filters = {
  type: "全部",
  level: "全部",
  state: "全部",
  mustOnly: false,
};

function nextReadingState(cur) {
  const idx = STATE_CYCLE.indexOf(cur || "未开始");
  return STATE_CYCLE[(idx + 1) % STATE_CYCLE.length];
}

function stateChipClass(st) {
  if (st === "看完") return "chip chip--accent";
  if (st === "在看") return "chip chip--warm";
  return "chip chip--muted";
}

function buildResourceDaysMap(topic) {
  const map = new Map();
  (topic.phases || []).forEach((phase) => {
    (phase.days || []).forEach((dayObj) => {
      (dayObj.items || []).forEach((item) => {
        if (!item.resource_id) return;
        if (!map.has(item.resource_id)) map.set(item.resource_id, new Set());
        map.get(item.resource_id).add(dayObj.day);
      });
    });
  });
  return map;
}

export default {
  id: "resources",
  title: "资料库",

  summary(topic, ui) {
    const list = topic.resources || [];
    const done = list.filter((r) => (ui.getState(`resource:${r.id}`) || r.state || "未开始") === "看完").length;
    return `共 ${list.length} 份 · 已看完 ${done} 份`;
  },

  render(topic, ui) {
    const allResources = topic.resources || [];
    if (allResources.length === 0) {
      return renderEmptyState("暂无学习资料");
    }

    const daysMap = buildResourceDaysMap(topic);
    const wrap = el("div", { className: "t-resources" });

    // 顶部筛选条
    const makeSelect = (label, key, options) =>
      el("label", { className: "t-filter-field" }, [
        el("span", { className: "t-filter-label" }, label),
        el(
          "select",
          {
            className: "t-select",
            value: filters[key],
            onChange: (e) => {
              filters[key] = e.target.value;
              ui.navigate("resources");
            },
          },
          options.map((opt) =>
            el("option", { value: opt, selected: filters[key] === opt }, opt)
          )
        ),
      ]);

    const filterBar = el("div", { className: "t-card t-filter-bar" }, [
      makeSelect("类型", "type", ["全部", ...TYPE_ORDER]),
      makeSelect("难度", "level", ["全部", "入门", "进阶", "深入"]),
      makeSelect("状态", "state", ["全部", ...STATE_CYCLE]),
      el(
        "button",
        {
          type: "button",
          className: filters.mustOnly ? "utility-btn is-active-warn" : "utility-btn",
          "aria-pressed": String(filters.mustOnly),
          onClick: () => {
            filters.mustOnly = !filters.mustOnly;
            ui.navigate("resources");
          },
        },
        "只看必读"
      ),
    ]);
    wrap.appendChild(filterBar);

    const filtered = allResources.filter((r) => {
      const curState = ui.getState(`resource:${r.id}`) || r.state || "未开始";
      if (filters.type !== "全部" && r.type !== filters.type) return false;
      if (filters.level !== "全部" && r.level !== filters.level) return false;
      if (filters.state !== "全部" && curState !== filters.state) return false;
      if (filters.mustOnly && !r.must) return false;
      return true;
    });

    if (filtered.length === 0) {
      wrap.appendChild(renderEmptyState("当前筛选条件下没有匹配资料"));
      return wrap;
    }

    const groupKeys = [
      ...TYPE_ORDER,
      ...Array.from(new Set(filtered.map((r) => r.type))).filter((t) => !TYPE_ORDER.includes(t)),
    ];

    groupKeys.forEach((typeName) => {
      const items = filtered.filter((r) => r.type === typeName);
      if (items.length === 0) return;

      const groupSection = el("section", { className: "t-res-group" }, [
        el("h2", { className: "t-res-group-title" }, `${typeName}（${items.length}）`),
        el(
          "div",
          { className: "t-res-list" },
          items.map((r) => {
            const curState = ui.getState(`resource:${r.id}`) || r.state || "未开始";
            const usedDays = daysMap.has(r.id)
              ? Array.from(daysMap.get(r.id)).sort((a, b) => a - b)
              : [];

            return el("article", { className: "t-card t-res-card" }, [
              el("div", { className: "t-res-top" }, [
                el("div", { className: "t-res-title-wrap" }, [
                  renderExtLink(r.url, r.title),
                  r.pdf_url ? renderExtLink(r.pdf_url, "PDF") : null,
                ]),
                el("div", { className: "t-res-state-wrap" }, [
                  renderLocalDot(ui.hasLocalChange(`resource:${r.id}`)),
                  el(
                    "button",
                    {
                      type: "button",
                      className: stateChipClass(curState) + " t-state-cycle-btn",
                      title: "点击切换阅读状态",
                      onClick: () => {
                        const next = nextReadingState(curState);
                        ui.setState(`resource:${r.id}`, next === (r.state || "未开始") ? undefined : next);
                      },
                    },
                    curState
                  ),
                ]),
              ]),
              el("div", { className: "t-res-meta" }, [
                el("span", {}, r.source),
                renderChip(r.type, "muted"),
                renderChip(r.level, "muted"),
                r.minutes ? el("span", { className: "num" }, `${r.minutes} 分钟`) : null,
                renderChip(r.free ? "免费" : "付费", r.free ? "default" : "warm"),
                r.must ? renderChip("必读", "accent") : null,
              ]),
              el("p", { className: "t-res-why" }, r.why),
              usedDays.length > 0
                ? el("div", { className: "t-res-days num" }, `用在哪几天：第 ${usedDays.join("、")} 天`)
                : null,
            ]);
          })
        ),
      ]);
      wrap.appendChild(groupSection);
    });

    return wrap;
  },
};
