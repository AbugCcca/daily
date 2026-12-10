import { el, isUnavailable, renderChip, renderUnavailable } from "../components.js";
import { t } from "../i18n.js";

export default {
  id: "keywords",
  no: "07",
  get title() {
    return t("mod_keywords");
  },
  slot: "grid",
  span: 1,

  summary(data) {
    if (isUnavailable(data)) return `${t("unavailablePrefix")}${data?.reason || ""}`;
    const tags = (data.items || []).slice(0, 4).map((k) => k.tag).join(" · ");
    return `${tags}${data.summary ? ` — ${data.summary}` : ""}`;
  },

  renderCard(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const items = (data.items || []).slice(0, 8);
    return el("div", { className: "m-keywords-card" }, [
      el("p", { className: "m-keywords-summary" }, data.summary),
      el(
        "div",
        { className: "m-keywords-cloud" },
        items.map((item) =>
          el("span", { className: `m-kw-tag m-kw-tag--${item.weight || 1}` }, item.tag)
        )
      ),
    ]);
  },

  renderDetail(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const items = (data.items || []).slice(0, 8);
    return el("div", { className: "m-keywords-detail" }, [
      el("p", { className: "m-keywords-summary" }, data.summary),
      el(
        "div",
        { className: "detail-section m-keywords-detail-list" },
        items.map((item) =>
          el("div", { className: "m-keywords-detail-item" }, [
            el("div", { className: "m-frontier-meta" }, [
              el("span", { className: `m-kw-tag m-kw-tag--${item.weight || 1}` }, item.tag),
              renderChip(t("weightLabel", item.weight || 1), "muted"),
            ]),
            item.meaning
              ? el("p", { className: "m-gaps-sub" }, item.meaning)
              : el("p", { className: "m-gaps-sub" }, t("noMeaning")),
          ])
        )
      ),
    ]);
  },
};
