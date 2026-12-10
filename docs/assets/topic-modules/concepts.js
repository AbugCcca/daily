import { el, renderEmptyState, renderLocalDot, renderResourceLink } from "../components.js";

const LEVELS = ["没听过", "了解", "会用"];

function nextLevel(cur) {
  const idx = LEVELS.indexOf(cur || "没听过");
  return LEVELS[(idx + 1) % LEVELS.length];
}

function levelChipClass(lv) {
  if (lv === "会用") return "chip chip--accent";
  if (lv === "了解") return "chip chip--warm";
  return "chip chip--muted";
}

export default {
  id: "concepts",
  title: "概念清单",

  summary(topic, ui) {
    const list = topic.concepts || [];
    const mastered = list.filter((c) => (ui.getState(`concept:${c.id}`) || c.level) === "会用").length;
    return `共 ${list.length} 个 · 会用 ${mastered} 个`;
  },

  render(topic, ui) {
    const concepts = topic.concepts || [];
    if (concepts.length === 0) {
      return renderEmptyState("暂无核心概念");
    }

    const resMap = new Map((topic.resources || []).map((r) => [r.id, r]));
    let countMaster = 0;
    let countKnow = 0;
    let countUnheard = 0;

    concepts.forEach((c) => {
      const lv = ui.getState(`concept:${c.id}`) || c.level || "没听过";
      if (lv === "会用") countMaster += 1;
      else if (lv === "了解") countKnow += 1;
      else countUnheard += 1;
    });

    const total = concepts.length;
    const pctM = (countMaster / total) * 100;
    const pctK = (countKnow / total) * 100;
    const pctU = (countUnheard / total) * 100;

    const wrap = el("div", { className: "t-concepts" });

    // 顶部三段比例条
    wrap.appendChild(
      el("div", { className: "t-card t-concept-summary" }, [
        el(
          "div",
          { className: "t-concept-counts num" },
          `会用 ${countMaster} · 了解 ${countKnow} · 没听过 ${countUnheard}`
        ),
        el("div", { className: "t-ratio-bar", role: "img", "aria-label": "概念掌握比例" }, [
          el("span", { className: "t-ratio-seg is-master", style: `width: ${pctM}%` }),
          el("span", { className: "t-ratio-seg is-know", style: `width: ${pctK}%` }),
          el("span", { className: "t-ratio-seg is-unheard", style: `width: ${pctU}%` }),
        ]),
      ])
    );

    wrap.appendChild(
      el(
        "div",
        { className: "t-concept-list" },
        concepts.map((c) => {
          const curLevel = ui.getState(`concept:${c.id}`) || c.level || "没听过";
          const links = (c.resource_ids || [])
            .map((id) => resMap.get(id))
            .filter(Boolean);

          return el("article", { className: "t-card t-concept-card" }, [
            el("div", { className: "t-concept-head" }, [
              el("div", { className: "t-concept-title-row" }, [
                el("h3", { className: "t-concept-name" }, c.name),
                renderLocalDot(ui.hasLocalChange(`concept:${c.id}`)),
              ]),
              el(
                "button",
                {
                  type: "button",
                  className: levelChipClass(curLevel) + " t-state-cycle-btn",
                  title: "点击切换掌握程度",
                  onClick: () => {
                    const next = nextLevel(curLevel);
                    ui.setState(`concept:${c.id}`, next === c.level ? undefined : next);
                  },
                },
                curLevel
              ),
            ]),
            el("p", { className: "t-concept-gist" }, c.gist),
            links.length > 0
              ? el(
                  "div",
                  { className: "t-concept-links" },
                  links.map((r) => renderResourceLink(r))
                )
              : null,
          ]);
        })
      )
    );

    return wrap;
  },
};
