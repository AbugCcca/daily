/**
 * 顶栏左侧 · 梅花易数「今日一卦」
 *
 * 和其他模块不同：它不读每天生成的日报 JSON。
 * 起卦的时间就是你第一次点开它的那一刻（心动起卦），结果按「自然日」存在本机 localStorage，
 * 当天再打开看到的还是同一卦；第二天自动清空，再点一次重新起。
 * 想换个角度看，可以在详情里「以此刻再起一卦」：只在换了时辰后可用，
 * 因为时间起卦只看年月日时，同一时辰起出来必然是同一卦。
 */
import { el, renderQuoteBlock, svgEl } from "../components.js";
import { castAt, toLunar } from "../meihua.js";
import { getLang } from "../i18n.js";

const DATA_URL = "./assets/iching/hexagrams.json";
const STORE_PREFIX = "fengyue_meihua_";

const cache = { status: "idle", data: null, error: "", promise: null };

const L = (zh, en) => (getLang() === "en" ? en : zh);

function loadData(onReady) {
  if (cache.status === "ready") return;
  if (!cache.promise) {
    cache.status = "loading";
    cache.promise = fetch(DATA_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        cache.data = json;
        cache.status = "ready";
      })
      .catch((err) => {
        cache.error = err.message;
        cache.status = "error";
      });
  }
  if (onReady) cache.promise.then(onReady);
}

function todayKey() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${STORE_PREFIX}${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 读今天已经起过的卦；只存起卦时间，结果每次重新算（数据改了也能跟上） */
function readToday() {
  try {
    const iso = window.localStorage.getItem(todayKey());
    return iso ? new Date(iso) : null;
  } catch {
    return null;
  }
}

function saveToday(date) {
  try {
    window.localStorage.setItem(todayKey(), date.toISOString());
  } catch {
    /* 存不了也没关系：只是刷新后会重新起卦 */
  }
}

function getCast({ create }) {
  if (cache.status !== "ready") return null;
  let when = readToday();
  if (!when && create) {
    when = new Date();
    saveToday(when);
  }
  return when ? castAt(cache.data, when) : null;
}

/** 卦象：六根爻，上爻在上；动爻用暖色标出 */
function renderHexagram(hex, { size = "sm", moving = 0 } = {}) {
  const w = size === "lg" ? 72 : size === "md" ? 48 : 30;
  const bar = size === "lg" ? 7 : size === "md" ? 5 : 3.2;
  const gap = size === "lg" ? 5 : size === "md" ? 3.6 : 2.4;
  const h = bar * 6 + gap * 5;
  const svg = svgEl("svg", {
    width: w,
    height: h,
    viewBox: `0 0 ${w} ${h}`,
    role: "img",
    "aria-label": hex.full_name,
    class: "mh-hex",
  });
  for (let i = 0; i < 6; i += 1) {
    const y = (5 - i) * (bar + gap);
    const cls = i + 1 === moving ? "mh-line is-moving" : "mh-line";
    if (hex.lines[i] === 1) {
      svg.appendChild(svgEl("rect", { x: 0, y, width: w, height: bar, rx: 1, class: cls }));
    } else {
      const seg = w * 0.42;
      svg.appendChild(svgEl("rect", { x: 0, y, width: seg, height: bar, rx: 1, class: cls }));
      svg.appendChild(svgEl("rect", { x: w - seg, y, width: seg, height: bar, rx: 1, class: cls }));
    }
  }
  return svg;
}

function hexName(hex) {
  return getLang() === "en" ? `${hex.name} · ${hex.name_en}` : hex.full_name;
}

function hexHint(hex) {
  return getLang() === "en" ? hex.hint_en : hex.hint;
}

/** 下一个时辰从几点开始（时辰在奇数点交接：23、1、3…） */
function nextShichenHour(now) {
  const h = now.getHours();
  return (h % 2 === 1 ? h + 2 : h + 1) % 24;
}

function renderRecast(r, ctx) {
  const now = new Date();
  const sameShichen = toLunar(now).hourNum === r.lunar.hourNum;
  const noteId = "mh-recast-note";
  const btn = el(
    "button",
    {
      type: "button",
      className: "mh-recast-btn",
      disabled: sameShichen,
      "aria-describedby": noteId,
      onClick: () => {
        saveToday(new Date());
        if (ctx.rerender) ctx.rerender();
      },
    },
    L("以此刻再起一卦", "Recast with this moment")
  );
  const next = String(nextShichenHour(now)).padStart(2, "0");
  const note = sameShichen
    ? L(
        `还在${r.lunar.hourName}，同一时辰起出来仍是这一卦；${next}:00 换时辰后可再起。`,
        `Same double-hour as your cast, so it would give the same hexagram. Try again after ${next}:00.`
      )
    : L(
        `已经到了${toLunar(now).hourName}。再起会替换掉 ${formatClock(r.castAt)} 的这一卦。`,
        `A new double-hour has begun. Recasting replaces the ${formatClock(r.castAt)} hexagram.`
      );
  return el("div", { className: "mh-recast" }, [btn, el("p", { className: "mh-recast-note", id: noteId }, note)]);
}

function formatClock(iso) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function renderLoadingOrError(compact) {
  if (cache.status === "error") {
    return el(
      "div",
      { className: compact ? "unavailable-box unavailable-box--compact" : "unavailable-box" },
      L(`卦象数据没加载出来：${cache.error}`, `Could not load hexagram data: ${cache.error}`)
    );
  }
  return el("div", { className: "mh-muted" }, L("正在备卦…", "Preparing…"));
}

export default {
  id: "meihua",
  no: "00",
  get title() {
    return L("今日一卦", "Today's Hexagram");
  },
  slot: "header-left",
  span: 1,

  summary(_data, ctx) {
    loadData(() => ctx && ctx.rerender && ctx.rerender());
    const r = getCast({ create: false });
    if (!r) return L("点开起今日一卦", "Tap to cast today's hexagram");
    return `${hexName(r.main)} · ${hexHint(r.main)}`;
  },

  renderCard(_data, ctx = {}) {
    loadData(() => ctx.rerender && ctx.rerender());
    if (cache.status !== "ready") return renderLoadingOrError(true);

    // 顶栏比详情先渲染：如果此刻正打开着本模块（#meihua），在这里就起卦，两处才一致
    const r = getCast({ create: window.location.hash === "#meihua" });
    if (!r) {
      // 还没起卦：卡片只是一个邀请，点开的那一刻才起卦
      return el("div", { className: "m-fortune-top mh-card is-uncast" }, [
        el("div", { className: "mh-seal", "aria-hidden": "true" }, "卦"),
        el("div", { className: "m-fortune-top-info" }, [
          el("div", { className: "m-fortune-top-title" }, [
            el("span", { className: "m-fortune-card-name" }, L("今日一卦", "Today's hexagram")),
          ]),
          el("p", { className: "m-fortune-advice" }, L("点一下，以此刻起卦", "Tap to cast with this moment")),
        ]),
      ]);
    }

    return el("div", { className: "m-fortune-top mh-card" }, [
      renderHexagram(r.main, { size: "sm", moving: r.moving }),
      el("div", { className: "m-fortune-top-info" }, [
        el("div", { className: "m-fortune-top-title" }, [
          el("span", { className: "m-fortune-card-name" }, getLang() === "en" ? r.main.name_en : r.main.full_name),
          el("span", { className: "chip chip--accent" }, r.movingLabel),
        ]),
        el("p", { className: "m-fortune-advice" }, hexHint(r.main)),
      ]),
    ]);
  },

  renderDetail(_data, ctx = {}) {
    loadData(() => ctx.rerender && ctx.rerender());
    if (cache.status !== "ready") return renderLoadingOrError(false);

    // 点开详情 = 起卦的那一刻（当天已经起过就沿用）
    const r = getCast({ create: true });
    const t = r.relationText;

    const trio = el("div", { className: "mh-trio" }, [
      el("figure", { className: "mh-trio-item" }, [
        el("figcaption", { className: "mh-trio-cap" }, L("本卦 · 现在", "Main · now")),
        renderHexagram(r.main, { size: "lg", moving: r.moving }),
        el("div", { className: "mh-trio-name" }, hexName(r.main)),
      ]),
      el("span", { className: "mh-arrow", "aria-hidden": "true" }, "→"),
      el("figure", { className: "mh-trio-item" }, [
        el("figcaption", { className: "mh-trio-cap" }, L("互卦 · 过程", "Mutual · process")),
        renderHexagram(r.mutual, { size: "md" }),
        el("div", { className: "mh-trio-name" }, hexName(r.mutual)),
      ]),
      el("span", { className: "mh-arrow", "aria-hidden": "true" }, "→"),
      el("figure", { className: "mh-trio-item" }, [
        el("figcaption", { className: "mh-trio-cap" }, L("变卦 · 走向", "Changed · direction")),
        renderHexagram(r.changed, { size: "md" }),
        el("div", { className: "mh-trio-name" }, hexName(r.changed)),
      ]),
    ]);

    const castLine = el("p", { className: "mh-cast-meta num" }, [
      L(`${formatClock(r.castAt)} 起卦 · 农历 ${r.lunar.label}`, `Cast at ${formatClock(r.castAt)} · lunar ${r.lunar.label}`),
      el("br"),
      L(
        `上卦 ${r.numbers.upper}（${r.main.upper}） · 下卦 ${r.numbers.lower}（${r.main.lower}） · 动爻 ${r.moving}`,
        `Upper ${r.numbers.upper} (${r.main.upper}) · Lower ${r.numbers.lower} (${r.main.lower}) · Moving line ${r.moving}`
      ),
    ]);

    const texts = el("div", { className: "mh-texts" }, [
      el("div", { className: "mh-text-row" }, [
        el("span", { className: "mh-text-label" }, L("卦辞", "Judgment")),
        el("p", { className: "mh-classic" }, `${r.main.name}：${r.main.judgment}`),
      ]),
      el("div", { className: "mh-text-row" }, [
        el("span", { className: "mh-text-label" }, L("动爻", "Moving line")),
        el("p", { className: "mh-classic" }, `${r.movingLabel}：${r.movingText}`),
      ]),
    ]);

    const reading = el("div", { className: "mh-reading" }, [
      renderQuoteBlock(hexHint(r.main), L("今日提示", "Today")),
      el("p", { className: "mh-reading-line" }, [
        el("strong", {}, L(`${t.label}`, t.label_en)),
        L(
          `（体 ${r.ti.name}${r.ti.element} · 用 ${r.yong.name}${r.yong.element}）：${t.hint}`,
          ` (self ${r.ti.name} ${r.ti.element} · situation ${r.yong.name} ${r.yong.element}): ${t.hint_en}`
        ),
      ]),
      el("p", { className: "mh-reading-line" }, [
        el("strong", {}, L("往后看：", "Looking ahead: ")),
        `${hexName(r.changed)}，${hexHint(r.changed)}`,
      ]),
    ]);

    return el("div", { className: "mh-detail" }, [
      trio,
      castLine,
      renderRecast(r, ctx),
      texts,
      reading,
      el(
        "p",
        { className: "m-fortune-footnote" },
        L(
          "梅花易数 · 年月日时起卦。卦辞、爻辞为《周易》原文；提示仅供换个角度自省，不是预测。结果当天保留，换了时辰可以再起一卦。",
          "Meihua Yishu, cast from the lunar date and hour. For reflection only, not prediction. The result is kept for today; you can recast once the double-hour changes."
        )
      ),
    ]);
  },
};
