import {
  el,
  isUnavailable,
  renderChip,
  renderExtLink,
  renderUnavailable,
} from "../components.js";
import { t, translateTalkKind } from "../i18n.js";

export default {
  id: "talks",
  no: "04",
  get title() {
    return t("mod_talks");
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

    return el(
      "div",
      { className: "m-talks-list" },
      (data.items || []).map((item) =>
        el("div", { className: "m-talks-item" }, [
          el("div", { className: "m-talks-meta" }, [
            renderChip(translateTalkKind(item.kind), "muted"),
            item.length ? el("span", { className: "num" }, item.length) : null,
          ]),
          el("div", { className: "m-talks-title" }, item.title),
          el("p", { className: "m-talks-desc" }, item.desc),
        ])
      )
    );
  },

  renderDetail(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    return el(
      "div",
      { className: "m-talks-list" },
      (data.items || []).map((item) =>
        el("article", { className: "m-talks-item" }, [
          el("div", { className: "m-talks-meta" }, [
            renderChip(translateTalkKind(item.kind), "muted"),
            item.length ? el("span", { className: "num" }, item.length) : null,
            renderExtLink(item.url, t("openResource")),
          ]),
          el("h3", { className: "m-talks-title" }, item.title),
          el("p", { className: "m-talks-desc" }, item.desc),
          el("div", { className: "m-frontier-why" }, `${t("whyRecommend")}${item.why}`),
        ])
      )
    );
  },
};
