import {
  el,
  isUnavailable,
  renderChip,
  renderExtLink,
  renderProgressBar,
  renderQuoteBlock,
  renderUnavailable,
} from "../components.js";
import { t } from "../i18n.js";

function renderDeepButton(deep) {
  if (deep.pdf_url) {
    return el(
      "a",
      {
        href: deep.pdf_url,
        target: "_blank",
        rel: "noopener",
        className: "m-papers-btn",
        onClick: (e) => e.stopPropagation(),
      },
      t("openPdf")
    );
  }
  return el("div", { className: "m-papers-deep-actions" }, [
    el(
      "a",
      {
        href: deep.abs_url,
        target: "_blank",
        rel: "noopener",
        className: "m-papers-btn m-papers-btn--secondary",
        onClick: (e) => e.stopPropagation(),
      },
      t("openPaperPage")
    ),
    renderChip(t("nonOpenAccess"), "warm"),
  ]);
}

export default {
  id: "papers",
  no: "08",
  get title() {
    return t("mod_papers");
  },
  slot: "grid",
  span: 2,

  summary(data) {
    if (isUnavailable(data)) return `${t("unavailablePrefix")}${data?.reason || ""}`;
    const deepText = data.deep
      ? `${t("deepRead")}: ${data.deep.title} (${t("dayProgress", data.deep.day, data.deep.total_days)})`
      : t("noDeepToday");
    const skimCount = (data.skim || []).length;
    return `${deepText} · ${t("skimListTitle", skimCount)}`;
  },

  renderCard(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const wrap = el("div", { className: "m-papers-card" });

    if (data.deep) {
      const deep = data.deep;
      wrap.appendChild(
        el("section", { className: "m-papers-deep" }, [
          el("div", { className: "m-papers-deep-head" }, [
            el("div", { className: "m-frontier-meta" }, [
              renderChip(t("deepRead"), "accent"),
              renderChip(deep.direction, "muted"),
            ]),
            el("div", { className: "m-papers-progress-wrap" }, [
              el(
                "span",
                { className: "m-papers-progress-label" },
                t("dayProgress", deep.day, deep.total_days)
              ),
              renderProgressBar(deep.day, deep.total_days),
            ]),
          ]),
          el("h3", { className: "m-papers-deep-title" }, deep.title),
          el("p", { className: "m-papers-plan" }, `${t("todayPlanPrefix")}${deep.today_plan}`),
          deep.last_silk ? renderQuoteBlock(deep.last_silk, t("lastSilkLabel")) : null,
          el("div", { className: "m-papers-deep-actions" }, [renderDeepButton(deep)]),
        ])
      );
    } else {
      wrap.appendChild(
        el("div", { className: "m-papers-deep-empty" }, t("noDeepToday"))
      );
    }

    const skim = (data.skim || []).slice(0, 5);
    if (skim.length > 0) {
      wrap.appendChild(
        el("section", { className: "m-papers-skim-section", style: "margin-top: 16px;" }, [
          el("div", { className: "m-papers-subhead" }, t("skimListTitle", skim.length)),
          ...skim.map((p) =>
            el("div", { className: "m-papers-skim-row" }, [
              el("div", { className: "m-papers-skim-main" }, [
                el("div", { className: "m-papers-skim-top" }, [
                  renderChip(p.direction, "muted"),
                  el("span", { className: "m-papers-skim-title" }, p.title),
                ]),
                el("p", { className: "m-papers-skim-takeaway" }, p.takeaway),
              ]),
              renderExtLink(p.pdf_url || p.abs_url, p.pdf_url ? t("pdfShort") : t("paperPageShort")),
            ])
          ),
        ])
      );
    }

    return wrap;
  },

  renderDetail(data) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const wrap = el("div", { className: "m-papers-detail" });

    if (data.deep) {
      const deep = data.deep;
      const metaParts = [deep.authors, deep.year, deep.venue].filter(Boolean).join(" · ");
      const deepBlock = el("section", { className: "m-papers-deep" }, [
        el("div", { className: "m-papers-deep-head" }, [
          el("div", { className: "m-frontier-meta" }, [
            renderChip(t("deepRead"), "accent"),
            renderChip(deep.direction, "muted"),
            metaParts ? el("span", { className: "num" }, metaParts) : null,
          ]),
          el("div", { className: "m-papers-progress-wrap" }, [
            el(
              "span",
              { className: "m-papers-progress-label" },
              t("dayProgress", deep.day, deep.total_days)
            ),
            renderProgressBar(deep.day, deep.total_days),
          ]),
        ]),
        el("h3", { className: "m-papers-deep-title" }, deep.title),
        el("p", { className: "m-papers-plan" }, `${t("todayPlanPrefix")}${deep.today_plan}`),
        el("div", { className: "m-frontier-why" }, `${t("whyChooseIt")}${deep.why}`),
        deep.last_silk ? renderQuoteBlock(deep.last_silk, t("lastSilkLabel")) : null,
        Array.isArray(deep.questions) && deep.questions.length > 0
          ? el("div", {}, [
              el("div", { className: "m-papers-subhead", style: "margin-bottom: 6px;" }, t("questionsTitle")),
              el(
                "ol",
                { className: "m-papers-questions" },
                deep.questions.map((q) => el("li", {}, q))
              ),
            ])
          : null,
        el("div", { className: "m-papers-deep-actions" }, [
          renderDeepButton(deep),
          deep.pdf_url && deep.abs_url ? renderExtLink(deep.abs_url, t("absPage")) : null,
        ]),
      ]);
      wrap.appendChild(deepBlock);
    } else {
      wrap.appendChild(
        el("div", { className: "m-papers-deep-empty" }, t("noDeepToday"))
      );
    }

    const skim = (data.skim || []).slice(0, 5);
    if (skim.length > 0) {
      wrap.appendChild(
        el("section", { className: "detail-section m-papers-skim-section" }, [
          el("h3", { className: "detail-section-title" }, t("skimListHeading")),
          ...skim.map((p) =>
            el("article", { className: "m-frontier-item" }, [
              el("div", { className: "m-frontier-meta" }, [
                renderChip(p.direction, "muted"),
                p.authors || p.date
                  ? el("span", { className: "num" }, [p.authors, p.date].filter(Boolean).join(" · "))
                  : null,
                p.pdf_url ? renderExtLink(p.pdf_url, t("pdfShort")) : null,
                renderExtLink(p.abs_url, t("paperPageShort")),
              ]),
              el("h4", { className: "m-papers-skim-title" }, p.title),
              el("p", { className: "m-papers-plan" }, p.takeaway),
              el("div", { className: "m-frontier-why" }, `${t("whySkimIt")}${p.why}`),
            ])
          ),
        ])
      );
    }

    return wrap;
  },
};
