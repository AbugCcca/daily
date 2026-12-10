import { getLang, t } from "./i18n.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const deckCache = new Map();

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [key, val] of Object.entries(attrs)) {
      if (val === null || val === undefined || val === false) continue;
      if (key === "className") {
        node.className = val;
      } else if (key === "dataset" && typeof val === "object") {
        for (const [dKey, dVal] of Object.entries(val)) {
          node.dataset[dKey] = String(dVal);
        }
      } else if (key.startsWith("on") && typeof val === "function") {
        node.addEventListener(key.slice(2).toLowerCase(), val);
      } else if (val === true) {
        node.setAttribute(key, "");
      } else {
        node.setAttribute(key, String(val));
      }
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === "string" || typeof child === "number") {
      node.appendChild(document.createTextNode(String(child)));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

export function svgEl(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, val] of Object.entries(attrs || {})) {
    if (val === null || val === undefined) continue;
    node.setAttribute(key, String(val));
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (!child) continue;
    if (typeof child === "string" || typeof child === "number") {
      node.appendChild(document.createTextNode(String(child)));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

export function isUnavailable(data) {
  return !data || data.status === "unavailable";
}

export function renderUnavailable(data, compact = false) {
  const reason =
    getLang() === "en" && data && data.reason_en
      ? data.reason_en
      : data && data.reason
        ? data.reason
        : t("unavailableFallback");
  return el(
    "div",
    { className: compact ? "unavailable-box unavailable-box--compact" : "unavailable-box" },
    `${t("unavailablePrefix")}${reason}`
  );
}

export function renderChip(text, variant = "default") {
  const cls = variant === "default" ? "chip" : `chip chip--${variant}`;
  return el("span", { className: cls }, text);
}

export function renderExtLink(href, label) {
  if (!href) return null;
  return el(
    "a",
    {
      href,
      target: "_blank",
      rel: "noopener",
      className: "ext-link",
      onClick: (e) => e.stopPropagation(),
    },
    `${label} ↗`
  );
}

export function renderProgressBar(current, total) {
  const safeTotal = Math.max(1, Number(total) || 1);
  const safeCur = Math.max(0, Math.min(safeTotal, Number(current) || 0));
  const pct = Math.round((safeCur / safeTotal) * 100);
  return el(
    "div",
    {
      className: "progress-track",
      role: "progressbar",
      "aria-valuemin": "0",
      "aria-valuemax": String(safeTotal),
      "aria-valuenow": String(safeCur),
    },
    [
      el("div", {
        className: "progress-fill",
        style: `width: ${pct}%`,
      }),
    ]
  );
}

export function renderQuoteBlock(text, label = "") {
  return el("blockquote", { className: "quote-block" }, [
    label ? el("span", { className: "quote-label" }, label) : null,
    el("span", {}, text),
  ]);
}

export function renderCardShell({ id, no, title, span = 1, body, onOpen }) {
  const cardClasses = ["card-shell"];
  if (span === 2) cardClasses.push("is-span-2");
  if (typeof onOpen === "function") cardClasses.push("is-clickable");

  const openBtn = el(
    "button",
    {
      type: "button",
      className: "card-open-btn",
      "aria-label": `${no} ${title}`,
      onClick: (e) => {
        e.stopPropagation();
        if (onOpen) onOpen(id);
      },
    },
    [
      el("span", { className: "card-no" }, no),
      el("h2", { className: "card-title" }, title),
    ]
  );

  const header = el("div", { className: "card-header" }, [
    openBtn,
    onOpen ? el("span", { className: "card-more-hint", "aria-hidden": "true" }, t("detailMore")) : null,
  ]);

  const bodyWrap = el("div", { className: "card-body" }, body);

  const card = el(
    "article",
    {
      className: cardClasses.join(" "),
      dataset: { moduleId: id },
      onClick: (e) => {
        if (!onOpen) return;
        if (e.target.closest("a, button")) return;
        onOpen(id);
      },
    },
    [header, bodyWrap]
  );

  return card;
}

/**
 * WMO 天气代码分组：
 * 0 晴 | 1,2 少云 | 3 多云/阴 | 45,48 雾 | 51..67,80..82 雨 | 71..77,85,86 雪 | 95..99 雷雨
 */
export function getWeatherGroup(code) {
  const c = Number(code);
  if (c === 0) return "clear";
  if (c === 1 || c === 2) return "partly";
  if (c === 3) return "cloudy";
  if (c === 45 || c === 48) return "fog";
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return "rain";
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "snow";
  if (c >= 95 && c <= 99) return "thunder";
  return "cloudy";
}

export function renderWeatherIcon(code, size = 24) {
  const group = getWeatherGroup(code);
  const svg = svgEl("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.6",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  });

  if (group === "clear") {
    svg.appendChild(svgEl("circle", { cx: "12", cy: "12", r: "4.2" }));
    const rays = [
      [12, 2.5, 12, 5],
      [12, 19, 12, 21.5],
      [2.5, 12, 5, 12],
      [19, 12, 21.5, 12],
      [5.3, 5.3, 7.1, 7.1],
      [16.9, 16.9, 18.7, 18.7],
      [18.7, 5.3, 16.9, 7.1],
      [7.1, 16.9, 5.3, 18.7],
    ];
    for (const [x1, y1, x2, y2] of rays) {
      svg.appendChild(svgEl("line", { x1, y1, x2, y2 }));
    }
  } else if (group === "partly") {
    svg.appendChild(svgEl("path", { d: "M9 6.5a3.5 3.5 0 0 1 6.3 1.5" }));
    svg.appendChild(svgEl("line", { x1: "12", y1: "2.5", x2: "12", y2: "4" }));
    svg.appendChild(svgEl("line", { x1: "6.2", y1: "5.2", x2: "7.2", y2: "6.2" }));
    svg.appendChild(svgEl("line", { x1: "17.8", y1: "5.2", x2: "16.8", y2: "6.2" }));
    svg.appendChild(
      svgEl("path", {
        d: "M7.5 18.5h9.5a3.5 3.5 0 0 0 .4-6.98A4.8 4.8 0 0 0 8 10.7a3.8 3.8 0 0 0-.5 7.8Z",
      })
    );
  } else if (group === "cloudy") {
    svg.appendChild(
      svgEl("path", {
        d: "M6.5 18h11a3.8 3.8 0 0 0 .4-7.58A5 5 0 0 0 8.2 9.4 4.2 4.2 0 0 0 6.5 18Z",
      })
    );
  } else if (group === "fog") {
    svg.appendChild(svgEl("path", { d: "M6 11h12a3 3 0 0 0 .2-5.98A4.2 4.2 0 0 0 10.4 4.3" }));
    svg.appendChild(svgEl("line", { x1: "4", y1: "14.5", x2: "20", y2: "14.5" }));
    svg.appendChild(svgEl("line", { x1: "6", y1: "18", x2: "18", y2: "18" }));
  } else if (group === "rain") {
    svg.appendChild(
      svgEl("path", {
        d: "M6.5 14.5h11a3.5 3.5 0 0 0 .4-6.98A4.7 4.7 0 0 0 8.6 6.6 3.8 3.8 0 0 0 6.5 14.5Z",
      })
    );
    svg.appendChild(svgEl("line", { x1: "8.5", y1: "17.2", x2: "7.5", y2: "20.2" }));
    svg.appendChild(svgEl("line", { x1: "12.5", y1: "17.2", x2: "11.5", y2: "20.2" }));
    svg.appendChild(svgEl("line", { x1: "16.5", y1: "17.2", x2: "15.5", y2: "20.2" }));
  } else if (group === "snow") {
    svg.appendChild(
      svgEl("path", {
        d: "M6.5 14.5h11a3.5 3.5 0 0 0 .4-6.98A4.7 4.7 0 0 0 8.6 6.6 3.8 3.8 0 0 0 6.5 14.5Z",
      })
    );
    svg.appendChild(svgEl("circle", { cx: "8.5", cy: "18.5", r: "0.8", fill: "currentColor" }));
    svg.appendChild(svgEl("circle", { cx: "12.5", cy: "19.5", r: "0.8", fill: "currentColor" }));
    svg.appendChild(svgEl("circle", { cx: "16", cy: "18", r: "0.8", fill: "currentColor" }));
  } else if (group === "thunder") {
    svg.appendChild(
      svgEl("path", {
        d: "M6.5 14.5h11a3.5 3.5 0 0 0 .4-6.98A4.7 4.7 0 0 0 8.6 6.6 3.8 3.8 0 0 0 6.5 14.5Z",
      })
    );
    svg.appendChild(svgEl("polyline", { points: "13 15 10.5 18.5 13 18.5 11 21.5" }));
  }
  return svg;
}

/**
 * 手绘内联 SVG 折线图（支持双线对比、平滑曲线、坐标轴标注）
 */
export function renderLineChart({
  labels = [],
  series = [],
  width = 560,
  height = 180,
  smooth = false,
  showAxes = false,
  formatY = (v) => String(v),
}) {
  const padLeft = showAxes ? 48 : 8;
  const padRight = showAxes ? 14 : 8;
  const padTop = 12;
  const padBottom = showAxes ? 26 : 10;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues = [];
  for (const s of series) {
    for (const v of s.values) {
      if (v !== null && v !== undefined && Number.isFinite(v)) {
        allValues.push(v);
      }
    }
  }
  const minVal = allValues.length ? Math.min(...allValues) : 0;
  const maxVal = allValues.length ? Math.max(...allValues) : 1;
  const rawSpan = maxVal - minVal || 1;
  const yMin = minVal - rawSpan * 0.1;
  const yMax = maxVal + rawSpan * 0.1;
  const ySpan = yMax - yMin || 1;

  const count = Math.max(labels.length, ...series.map((s) => s.values.length), 2);
  const xAt = (idx) => padLeft + (idx / Math.max(1, count - 1)) * plotW;
  const yAt = (val) => padTop + ((yMax - val) / ySpan) * plotH;

  const svg = svgEl("svg", {
    class: "sparkline-svg",
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": "趋势折线图",
  });

  if (showAxes) {
    const ticks = [yMin, (yMin + yMax) / 2, yMax];
    for (const t of ticks) {
      const y = yAt(t);
      svg.appendChild(
        svgEl("line", {
          x1: padLeft,
          y1: y,
          x2: width - padRight,
          y2: y,
          stroke: "var(--border)",
          "stroke-width": "1",
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: padLeft - 6,
            y: y + 4,
            "text-anchor": "end",
            fill: "var(--text-muted)",
            "font-size": "11",
            "font-family": "var(--font-num)",
          },
          formatY(t)
        )
      );
    }

    if (labels.length > 0) {
      const indices =
        labels.length <= 8
          ? labels.map((_, i) => i)
          : [0, Math.floor((labels.length - 1) / 2), labels.length - 1];
      for (const idx of indices) {
        const x = xAt(idx);
        const anchor = idx === 0 ? "start" : idx === labels.length - 1 ? "end" : "middle";
        svg.appendChild(
          svgEl(
            "text",
            {
              x,
              y: height - 6,
              "text-anchor": anchor,
              fill: "var(--text-muted)",
              "font-size": "11",
              "font-family": "var(--font-num)",
            },
            labels[idx]
          )
        );
      }
    }
  }

  for (const s of series) {
    const segments = [];
    let current = [];
    s.values.forEach((val, idx) => {
      if (val === null || val === undefined || !Number.isFinite(val)) {
        if (current.length) {
          segments.push(current);
          current = [];
        }
      } else {
        current.push([xAt(idx), yAt(val), val]);
      }
    });
    if (current.length) segments.push(current);

    for (const pts of segments) {
      if (pts.length === 1) {
        svg.appendChild(
          svgEl("circle", {
            cx: pts[0][0],
            cy: pts[0][1],
            r: 2.5,
            fill: s.color || "var(--accent)",
          })
        );
        continue;
      }
      let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
      if (smooth) {
        for (let i = 0; i < pts.length - 1; i++) {
          const [x0, y0] = pts[i];
          const [x1, y1] = pts[i + 1];
          const cx = (x0 + x1) / 2;
          d += ` C ${cx.toFixed(2)} ${y0.toFixed(2)}, ${cx.toFixed(2)} ${y1.toFixed(2)}, ${x1.toFixed(2)} ${y1.toFixed(2)}`;
        }
      } else {
        for (let i = 1; i < pts.length; i++) {
          d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
        }
      }

      svg.appendChild(
        svgEl("path", {
          d,
          fill: "none",
          stroke: s.color || "var(--accent)",
          "stroke-width": s.strokeWidth || "1.8",
          "stroke-dasharray": s.dashed ? "4 3" : null,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        })
      );
    }

    if (s.showPoints) {
      for (const pts of segments) {
        for (const [x, y] of pts) {
          svg.appendChild(
            svgEl("circle", {
              cx: x.toFixed(2),
              cy: y.toFixed(2),
              r: "2.8",
              fill: "var(--surface)",
              stroke: s.color || "var(--accent)",
              "stroke-width": "1.6",
            })
          );
        }
      }
    }
  }

  return svg;
}

/**
 * 塔罗牌组清单加载（不硬编码牌名与路径）
 */
export async function loadTarotDeck(deckId) {
  if (!deckId) return null;
  if (deckCache.has(deckId)) return deckCache.get(deckId);
  const promise = fetch(`./assets/tarot/${encodeURIComponent(deckId)}/deck.json`)
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);
  deckCache.set(deckId, promise);
  return promise;
}

function toRoman(num) {
  if (num === 0) return "0";
  const table = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let n = Number(num) || 0;
  let res = "";
  for (const [v, sym] of table) {
    while (n >= v) {
      res += sym;
      n -= v;
    }
  }
  return res || "0";
}

function formatCardIndexLabel(card) {
  if (card.arcana === "major") {
    return toRoman(card.number ?? 0);
  }
  const n = Number(card.number) || 1;
  const suitName = {
    wands: "WANDS",
    cups: "CUPS",
    swords: "SWORDS",
    pentacles: "PENTACLES",
  }[card.suit] || "";
  if (n === 11) return `${suitName} · PAGE`;
  if (n === 12) return `${suitName} · KNIGHT`;
  if (n === 13) return `${suitName} · QUEEN`;
  if (n === 14) return `${suitName} · KING`;
  return `${suitName} · ${toRoman(n)}`;
}

function renderTarotSuitGlyph(card) {
  const svg = svgEl("svg", {
    viewBox: "0 0 48 48",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.6",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  });

  if (card.arcana === "major" || !card.suit) {
    // 八芒星（大阿卡纳）
    svg.appendChild(svgEl("line", { x1: "24", y1: "6", x2: "24", y2: "42" }));
    svg.appendChild(svgEl("line", { x1: "6", y1: "24", x2: "42", y2: "24" }));
    svg.appendChild(svgEl("line", { x1: "12", y1: "12", x2: "36", y2: "36" }));
    svg.appendChild(svgEl("line", { x1: "36", y1: "12", x2: "12", y2: "36" }));
    svg.appendChild(svgEl("circle", { cx: "24", cy: "24", r: "5.5", fill: "var(--surface-subtle)" }));
  } else if (card.suit === "wands") {
    // 权杖
    svg.appendChild(svgEl("line", { x1: "24", y1: "8", x2: "24", y2: "40" }));
    svg.appendChild(svgEl("path", { d: "M24 16 C29 14, 32 10, 31 8" }));
    svg.appendChild(svgEl("path", { d: "M24 26 C19 24, 16 20, 17 18" }));
  } else if (card.suit === "cups") {
    // 圣杯
    svg.appendChild(svgEl("path", { d: "M15 11 h18 c0 10 -4 15 -9 15 s-9 -5 -9 -15 Z" }));
    svg.appendChild(svgEl("line", { x1: "24", y1: "26", x2: "24", y2: "37" }));
    svg.appendChild(svgEl("line", { x1: "17", y1: "37", x2: "31", y2: "37" }));
  } else if (card.suit === "swords") {
    // 宝剑
    svg.appendChild(svgEl("line", { x1: "24", y1: "7", x2: "24", y2: "40" }));
    svg.appendChild(svgEl("line", { x1: "15", y1: "31", x2: "33", y2: "31" }));
    svg.appendChild(svgEl("circle", { cx: "24", cy: "40", r: "1.6" }));
  } else if (card.suit === "pentacles") {
    // 星币
    svg.appendChild(svgEl("circle", { cx: "24", cy: "24", r: "14" }));
    svg.appendChild(
      svgEl("polygon", {
        points: "24,12 27.4,21 36.5,21 29.2,26.5 32,35.5 24,30 16,35.5 18.8,26.5 11.5,21 20.6,21",
      })
    );
  }
  return svg;
}

export function renderTarotPlaceholder(card) {
  return el("div", { className: "tarot-placeholder" }, [
    el("div", { className: "tarot-ph-num" }, formatCardIndexLabel(card)),
    el("div", { className: "tarot-ph-glyph" }, [renderTarotSuitGlyph(card)]),
    el("div", { className: "tarot-ph-titles" }, [
      el("div", { className: "tarot-ph-zh" }, card.name_zh || ""),
      el("div", { className: "tarot-ph-en" }, card.name_en || ""),
    ]),
  ]);
}

export function renderTarotCard({ deckId, card, orientation = "upright", size = "thumb", deckMeta = null }) {
  const matched =
    deckMeta && Array.isArray(deckMeta.cards)
      ? deckMeta.cards.find((c) => c.id === card.id)
      : null;
  const resolved = matched ? { ...card, ...matched } : card;
  const orientationLabel = orientation === "reversed" ? t("reversed") : t("upright");
  const cardTitle = getLang() === "en" ? resolved.name_en || resolved.name_zh : resolved.name_zh;

  const frame = el("div", {
    className: `tarot-frame tarot-frame--${size}`,
  });

  const inner = el("div", {
    className: orientation === "reversed" ? "tarot-inner is-reversed" : "tarot-inner",
  });

  // deck.json 里 images_available 为 false 时（牌面图还没放进仓库）直接画占位牌，不去请求 404 的图片
  const hasImages = !deckMeta || deckMeta.images_available !== false;
  if (deckId && resolved.image && hasImages) {
    const imgSrc = `./assets/tarot/${encodeURIComponent(deckId)}/${resolved.image}`;
    const img = el("img", {
      className: "tarot-img",
      src: imgSrc,
      alt: `${cardTitle} (${orientationLabel})`,
      loading: "lazy",
    });
    img.addEventListener("error", () => {
      inner.replaceChildren(renderTarotPlaceholder(resolved));
    });
    inner.appendChild(img);
  } else {
    inner.appendChild(renderTarotPlaceholder(resolved));
  }

  frame.appendChild(inner);
  return frame;
}

export function renderTarotBack(deckId, deckMeta = null) {
  const back = el("div", { className: "tarot-flip-face tarot-flip-face--back" });
  if (deckId && deckMeta && deckMeta.back && deckMeta.images_available !== false) {
    const img = el("img", {
      className: "tarot-img",
      src: `./assets/tarot/${encodeURIComponent(deckId)}/${deckMeta.back}`,
      alt: t("tarotBackAlt"),
    });
    img.addEventListener("error", () => {
      back.replaceChildren(
        el("div", { className: "tarot-back-pattern" }, [
          renderTarotSuitGlyph({ arcana: "major" }),
        ])
      );
    });
    back.appendChild(img);
  } else {
    back.appendChild(
      el("div", { className: "tarot-back-pattern" }, [
        renderTarotSuitGlyph({ arcana: "major" }),
      ])
    );
  }
  return back;
}

export function renderEmptyState(text) {
  return el("div", { className: "empty-state" }, text || "暂无内容");
}

export function renderLocalDot(visible = true) {
  if (!visible) return null;
  return el("span", {
    className: "local-change-dot",
    title: "还没同步回仓库",
    "aria-label": "还没同步回仓库",
  });
}

export function renderResourceLink(resource) {
  if (!resource || !resource.url) return null;
  return el(
    "a",
    {
      href: resource.url,
      target: "_blank",
      rel: "noopener",
      className: "ext-link",
      onClick: (e) => e.stopPropagation(),
    },
    `${resource.title} ↗`
  );
}

/**
 * 计划条目类型图标（读 / 看 / 练 / 写）与产出物类型图标（文本 / 音频 / 链接 / 图片）
 */
export function renderKindIcon(kind, size = 15) {
  const svg = svgEl("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.75",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    class: "kind-icon",
    "aria-hidden": "true",
  });

  if (kind === "读" || kind === "文本") {
    // 书页 / 文本
    svg.appendChild(svgEl("path", { d: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Z" }));
    svg.appendChild(svgEl("line", { x1: "8", y1: "8", x2: "16", y2: "8" }));
    svg.appendChild(svgEl("line", { x1: "8", y1: "12", x2: "14", y2: "12" }));
  } else if (kind === "看") {
    // 播放视窗
    svg.appendChild(svgEl("rect", { x: "3", y: "5", width: "18", height: "14", rx: "2" }));
    svg.appendChild(svgEl("polygon", { points: "10 9.5 15.5 12 10 14.5", fill: "currentColor" }));
  } else if (kind === "练") {
    // 节拍器 / 实操三角标尺
    svg.appendChild(svgEl("polygon", { points: "12 3 5 20 19 20" }));
    svg.appendChild(svgEl("line", { x1: "12", y1: "16", x2: "16", y2: "8" }));
  } else if (kind === "写") {
    // 钢笔
    svg.appendChild(svgEl("path", { d: "M12 20h9" }));
    svg.appendChild(svgEl("path", { d: "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" }));
  } else if (kind === "音频") {
    // 声波
    svg.appendChild(svgEl("line", { x1: "4", y1: "10", x2: "4", y2: "14" }));
    svg.appendChild(svgEl("line", { x1: "8", y1: "7", x2: "8", y2: "17" }));
    svg.appendChild(svgEl("line", { x1: "12", y1: "4", x2: "12", y2: "20" }));
    svg.appendChild(svgEl("line", { x1: "16", y1: "8", x2: "16", y2: "16" }));
    svg.appendChild(svgEl("line", { x1: "20", y1: "10", x2: "20", y2: "14" }));
  } else if (kind === "链接") {
    // 链条
    svg.appendChild(svgEl("path", { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" }));
    svg.appendChild(svgEl("path", { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" }));
  } else if (kind === "图片") {
    // 画框
    svg.appendChild(svgEl("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }));
    svg.appendChild(svgEl("circle", { cx: "8.5", cy: "9.5", r: "1.5" }));
    svg.appendChild(svgEl("path", { d: "m21 15-4.5-4.5L7 20" }));
  }

  return el("span", { className: "kind-badge", title: kind }, [
    svg,
    el("span", { className: "kind-badge-label" }, kind),
  ]);
}

export function renderDualProgressBar({
  elapsedDays,
  totalDays,
  doneItems,
  totalItems,
  isBehind = false,
  lagItems = 0,
  compact = false,
}) {
  const timePct = Math.round((elapsedDays / Math.max(1, totalDays)) * 100);
  const contentPct = Math.round((doneItems / Math.max(1, totalItems)) * 100);

  const statusText = isBehind ? `落后计划 ${lagItems} 项` : "按计划进行";

  return el("div", { className: compact ? "dual-progress dual-progress--compact" : "dual-progress" }, [
    el("div", { className: "dual-progress-rows" }, [
      el("div", { className: "dual-progress-row" }, [
        el("span", { className: "dual-progress-label" }, "时间"),
        el(
          "div",
          {
            className: "progress-track",
            role: "progressbar",
            "aria-label": "时间进度",
            "aria-valuemin": "0",
            "aria-valuemax": "100",
            "aria-valuenow": String(timePct),
          },
          [el("div", { className: "progress-fill progress-fill--time", style: `width: ${timePct}%` })]
        ),
        el("span", { className: "dual-progress-num num" }, `${elapsedDays}/${totalDays} 天`),
      ]),
      el("div", { className: "dual-progress-row" }, [
        el("span", { className: "dual-progress-label" }, "内容"),
        el(
          "div",
          {
            className: "progress-track",
            role: "progressbar",
            "aria-label": "内容进度",
            "aria-valuemin": "0",
            "aria-valuemax": "100",
            "aria-valuenow": String(contentPct),
          },
          [el("div", { className: "progress-fill", style: `width: ${contentPct}%` })]
        ),
        el("span", { className: "dual-progress-num num" }, `${doneItems}/${totalItems}`),
      ]),
    ]),
    el(
      "div",
      { className: isBehind ? "dual-progress-status is-behind" : "dual-progress-status" },
      statusText
    ),
  ]);
}

