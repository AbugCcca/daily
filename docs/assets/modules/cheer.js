import { el, isUnavailable, renderUnavailable } from "../components.js";
import { t } from "../i18n.js";

function renderCheerContent(data) {
  if (isUnavailable(data)) {
    return renderUnavailable(data);
  }

  return el("div", { className: "m-cheer-wrap" }, [
    el("blockquote", { className: "m-cheer-headline" }, data.headline),
    el("p", { className: "m-cheer-body", style: "margin-top: 12px;" }, data.body),
    data.tip
      ? el("div", { className: "m-cheer-tip", style: "margin-top: 14px;" }, [
          el("div", { className: "m-cheer-tip-title" }, data.tip.title),
          el(
            "ol",
            { className: "m-cheer-steps" },
            (data.tip.steps || []).map((step) => el("li", {}, step))
          ),
        ])
      : null,
  ]);
}

export default {
  id: "cheer",
  no: "06",
  get title() {
    return t("mod_cheer");
  },
  slot: "grid",
  span: 1,

  summary(data) {
    if (isUnavailable(data)) return `${t("unavailablePrefix")}${data?.reason || ""}`;
    return data.headline;
  },

  renderCard(data) {
    return renderCheerContent(data);
  },

  renderDetail(data) {
    return renderCheerContent(data);
  },
};
