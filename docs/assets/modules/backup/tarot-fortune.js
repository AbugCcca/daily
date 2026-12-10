import {
  el,
  isUnavailable,
  renderChip,
  renderQuoteBlock,
  renderTarotBack,
  renderTarotCard,
  renderUnavailable,
} from "../../components.js";
import { getLang, t } from "../../i18n.js";

function markAndCheckFirstFlip(dateStr) {
  if (!dateStr) return false;
  const key = `cici_daily_tarot_flipped_${dateStr}`;
  try {
    const already = window.localStorage.getItem(key);
    if (already === "1") return false;
    window.localStorage.setItem(key, "1");
    return true;
  } catch {
    return false;
  }
}

export default {
  id: "fortune",
  no: "00",
  get title() {
    return t("mod_fortune");
  },
  slot: "header-left",
  span: 1,

  summary(data) {
    if (isUnavailable(data)) return `${t("unavailablePrefix")}${data?.reason || ""}`;
    const dir = data.orientation === "reversed" ? t("reversed") : t("upright");
    const name = getLang() === "en" ? data.card.name_en : data.card.name_zh;
    return `${name} (${dir}) · ${data.advice}`;
  },

  renderCard(data, ctx = {}) {
    if (isUnavailable(data)) {
      return renderUnavailable(data, true);
    }

    const dir = data.orientation === "reversed" ? t("reversed") : t("upright");
    const primaryName = getLang() === "en" ? data.card.name_en : data.card.name_zh;
    const thumb = renderTarotCard({
      deckId: data.deck,
      card: data.card,
      orientation: data.orientation,
      size: "thumb",
      deckMeta: ctx.deckMeta || null,
    });

    return el("div", { className: "m-fortune-top" }, [
      thumb,
      el("div", { className: "m-fortune-top-info" }, [
        el("div", { className: "m-fortune-top-title" }, [
          el("span", { className: "m-fortune-card-name" }, primaryName),
          renderChip(dir, data.orientation === "reversed" ? "warm" : "accent"),
        ]),
        el("p", { className: "m-fortune-advice" }, data.advice),
      ]),
    ]);
  },

  renderDetail(data, ctx = {}) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const lang = getLang();
    const dir = data.orientation === "reversed" ? t("reversed") : t("upright");
    const deckMeta = ctx.deckMeta || null;
    const deckName = (deckMeta && deckMeta.name) || data.deck;
    const dateStr = ctx.fullDaily && ctx.fullDaily.date;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shouldFlip = !reduceMotion && markAndCheckFirstFlip(dateStr);

    const frontFace = el("div", { className: "tarot-flip-face" }, [
      renderTarotCard({
        deckId: data.deck,
        card: data.card,
        orientation: data.orientation,
        size: "large",
        deckMeta,
      }),
    ]);

    const flipCard = el(
      "div",
      {
        className: shouldFlip ? "tarot-flip-card is-showing-back" : "tarot-flip-card",
      },
      [frontFace, renderTarotBack(data.deck, deckMeta)]
    );

    const cardScene = el("div", { className: "tarot-flip-scene" }, [flipCard]);

    if (shouldFlip) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          flipCard.classList.remove("is-showing-back");
        });
      });
    }

    const mainTitle = lang === "en" ? data.card.name_en : data.card.name_zh;
    const subTitle = lang === "en" ? data.card.name_zh : data.card.name_en;

    const rightCol = el("div", { className: "m-fortune-detail-content" }, [
      el("div", { className: "m-fortune-heading" }, [
        el("h3", { className: "m-fortune-zh" }, mainTitle),
        el("span", { className: "m-fortune-en" }, subTitle),
        renderChip(dir, data.orientation === "reversed" ? "warm" : "accent"),
      ]),
      el(
        "div",
        { className: "m-fortune-keywords" },
        (data.keywords || []).map((kw) => renderChip(kw, "muted"))
      ),
      el("p", { className: "m-fortune-reading" }, data.reading),
      renderQuoteBlock(data.advice, t("todayAdviceLabel")),
      el("p", { className: "m-fortune-footnote" }, t("fortuneDisclaimer", deckName)),
    ]);

    return el("div", { className: "m-fortune-detail" }, [cardScene, rightCol]);
  },
};
