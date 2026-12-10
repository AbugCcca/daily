import {
  el,
  isUnavailable,
  renderChip,
  renderExtLink,
  renderUnavailable,
} from "../components.js";
import { t } from "../i18n.js";

export default {
  id: "frontier",
  no: "03",
  get title() {
    return t("mod_frontier");
  },
  slot: "grid",
  span: 1,

  summary(data) {
    if (isUnavailable(data)) return `${t("unavailablePrefix")}${data?.reason || ""}`;
    const items = data.items || [];
    return items.length ? `${items.length} · ${items[0].title}` : "—";
  },

  renderCard(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const items = (data.items || []).slice(0, 5);
    return el(
      "div",
      { className: "m-frontier-list" },
      items.map((item) =>
        el("div", { className: "m-frontier-item" }, [
          el("div", { className: "m-frontier-meta" }, [
            item.direction ? renderChip(item.direction, "accent") : null,
            el("span", { className: "num" }, `${item.source} · ${item.date}`),
          ]),
          el("div", { className: "m-frontier-title" }, item.title),
          el("p", { className: "m-frontier-gist" }, item.gist),
        ])
      )
    );
  },

  renderDetail(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const items = (data.items || []).slice(0, 5);
    return el(
      "div",
      { className: "m-frontier-list" },
      items.map((item) =>
        el("article", { className: "m-frontier-item" }, [
          el("div", { className: "m-frontier-meta" }, [
            item.direction ? renderChip(item.direction, "accent") : null,
            el("span", { className: "num" }, `${item.source} · ${item.date}`),
            renderExtLink(item.url, t("viewOriginal")),
          ]),
          el("h3", { className: "m-frontier-title" }, item.title),
          el("p", { className: "m-frontier-gist" }, item.gist),
          el("div", { className: "m-frontier-why" }, `${t("whyWorthIt")}${item.why}`),
        ])
      )
    );
  },
};
