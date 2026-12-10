import { el, isUnavailable, renderExtLink, renderUnavailable } from "../components.js";
import { t, translateWhen } from "../i18n.js";

const WHEN_ORDER = ["现在", "下个月", "以后"];

function groupByWhen(items) {
  const map = new Map(WHEN_ORDER.map((w) => [w, []]));
  for (const item of items || []) {
    const key = WHEN_ORDER.includes(item.when) ? item.when : "以后";
    map.get(key).push(item);
  }
  return Array.from(map.entries()).filter(([, list]) => list.length > 0);
}

export default {
  id: "gaps",
  no: "05",
  get title() {
    return t("mod_gaps");
  },
  slot: "grid",
  span: 1,

  summary(data) {
    if (isUnavailable(data)) return `${t("unavailablePrefix")}${data?.reason || ""}`;
    const items = data.items || [];
    const nowCount = items.filter((g) => g.when === "现在").length;
    return `${items.length} (${t("whenNow")}: ${nowCount})`;
  },

  renderCard(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const groups = groupByWhen(data.items);
    return el(
      "div",
      { className: "m-gaps-groups" },
      groups.map(([when, list]) =>
        el("div", { className: "m-gaps-group" }, [
          el("div", { className: "m-gaps-when" }, translateWhen(when)),
          ...list.map((item) =>
            el("div", { className: "m-gaps-item" }, [
              el("div", { className: "m-gaps-title-row" }, [
                el("span", { className: "m-gaps-title" }, item.title),
                item.for ? el("span", { className: "m-gaps-for" }, `${t("gapForPrefix")}${item.for}`) : null,
              ]),
              el("p", { className: "m-gaps-sub" }, item.how),
            ])
          ),
        ])
      )
    );
  },

  renderDetail(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const groups = groupByWhen(data.items);
    return el(
      "div",
      { className: "m-gaps-groups" },
      groups.map(([when, list]) =>
        el("section", { className: "m-gaps-group" }, [
          el("h3", { className: "m-gaps-when" }, translateWhen(when)),
          ...list.map((item) =>
            el("div", { className: "m-gaps-item" }, [
              el("div", { className: "m-gaps-title-row" }, [
                el("span", { className: "m-gaps-title" }, item.title),
                renderExtLink(item.url, t("refMaterial")),
              ]),
              item.for ? el("div", { className: "m-gaps-for" }, `${t("gapForDetail")}${item.for}`) : null,
              el("p", { className: "m-gaps-sub" }, `${t("gapWhyDetail")}${item.why}`),
              el("p", { className: "m-gaps-sub" }, `${t("gapHowDetail")}${item.how}`),
            ])
          ),
        ])
      )
    );
  },
};
