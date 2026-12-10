import { el, loadTarotDeck, renderCardShell, svgEl } from "./components.js";
import {
  getHidePrivate,
  getLang,
  resolveLocalizedDaily,
  setHidePrivate,
  setLang,
  t,
} from "./i18n.js";
import registry from "./modules/registry.js";

const WEEKDAYS_ZH = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
const WEEKDAYS_SHORT_ZH = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAYS_SHORT_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const state = {
  index: null,
  currentDate: null,
  daily: null,
  deckMeta: null,
  activeId: null,
  lang: getLang(),
  hidePrivate: getHidePrivate(),
  isDesktop: window.matchMedia("(min-width: 760px)").matches,
};

function parseLocalDate(dateStr) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatDateDesktop(dateStr) {
  const d = parseLocalDate(dateStr);
  if (state.lang === "en") {
    return `${WEEKDAYS_EN[d.getDay()]}, ${MONTHS_EN[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 · ${WEEKDAYS_ZH[d.getDay()]}`;
}

function formatDateMobile(dateStr) {
  const d = parseLocalDate(dateStr);
  if (state.lang === "en") {
    return `${MONTHS_EN[d.getMonth()]} ${d.getDate()} · ${WEEKDAYS_SHORT_EN[d.getDay()]}`;
  }
  return `${d.getMonth() + 1}/${d.getDate()} ${WEEKDAYS_SHORT_ZH[d.getDay()]}`;
}

function isSunday(dateStr) {
  return parseLocalDate(dateStr).getDay() === 0;
}

function getGreeting(dateStr) {
  return isSunday(dateStr) ? t("greetingSunday") : t("greetingWeekday");
}

function getHashId() {
  const raw = window.location.hash.replace(/^#/, "").trim();
  if (!raw) return null;
  const valid = registry.some((m) => m.id === raw);
  return valid ? raw : null;
}

function setHashId(id) {
  const target = id ? `#${id}` : "#";
  if (window.location.hash === target || (!id && !window.location.hash)) {
    state.activeId = id || null;
    render();
    return;
  }
  if (!id) {
    history.pushState(null, "", window.location.pathname + window.location.search);
    state.activeId = null;
    render();
  } else {
    window.location.hash = target;
  }
}

function toggleMobileItem(id) {
  const next = state.activeId === id ? null : id;
  setHashId(next);
}

function getModulesBySlot(slot) {
  return registry.filter((m) => m.slot === slot);
}

function renderEyeIcon(hidden) {
  const svg = svgEl("svg", {
    width: "14",
    height: "14",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.8",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  });
  svg.appendChild(svgEl("path", { d: "M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" }));
  svg.appendChild(svgEl("circle", { cx: "12", cy: "12", r: "2.8" }));
  if (hidden) {
    svg.appendChild(svgEl("line", { x1: "4", y1: "4", x2: "20", y2: "20" }));
  }
  return svg;
}

function makePrivacyButton(compact = false) {
  const active = state.hidePrivate;
  return el(
    "button",
    {
      type: "button",
      className: [
        "utility-btn",
        compact ? "utility-btn--compact" : "",
        active ? "is-active-warn" : "",
      ]
        .filter(Boolean)
        .join(" "),
      "aria-pressed": String(active),
      "aria-label": t("hidePrivateAria"),
      onClick: () => {
        state.hidePrivate = setHidePrivate(!state.hidePrivate);
        render();
      },
    },
    [
      renderEyeIcon(active),
      el("span", {}, active ? t("privateHidden") : t("hidePrivate")),
    ]
  );
}

function makeLangButton(compact = false) {
  const isEn = state.lang === "en";
  return el(
    "button",
    {
      type: "button",
      className: compact ? "utility-btn utility-btn--compact" : "utility-btn",
      "aria-label": t("langToggleAria"),
      onClick: () => {
        state.lang = setLang(isEn ? "zh" : "en");
        document.documentElement.lang = state.lang === "en" ? "en" : "zh-CN";
        render();
      },
    },
    [
      el("span", { className: isEn ? "lang-muted" : "lang-active" }, "中"),
      el("span", { className: "lang-sep", "aria-hidden": "true" }, "/"),
      el("span", { className: isEn ? "lang-active" : "lang-muted" }, "EN"),
    ]
  );
}

function buildContext(localizedDaily) {
  return {
    fullDaily: localizedDaily,
    deckMeta: state.deckMeta,
    hidePrivate: state.hidePrivate,
    lang: state.lang,
    rerender: () => render(),
    openModule: (id) => setHashId(id),
  };
}

function renderMasthead(localizedDaily) {
  const host = document.getElementById("masthead");
  const { index, currentDate } = state;
  if (!localizedDaily || !index) {
    host.replaceChildren();
    return;
  }

  const dates = index.dates || [];
  const curIdx = dates.indexOf(currentDate);
  const olderDate = curIdx >= 0 && curIdx + 1 < dates.length ? dates[curIdx + 1] : null;
  const newerDate = curIdx > 0 ? dates[curIdx - 1] : null;

  const headerLeftMod = getModulesBySlot("header-left")[0] || null;
  const headerRightMod = getModulesBySlot("header-right")[0] || null;
  const ctx = buildContext(localizedDaily);

  const leftSlot = headerLeftMod
    ? el(
        "button",
        {
          type: "button",
          className: "masthead-slot masthead-slot--interactive",
          "aria-label": headerLeftMod.title,
          onClick: () => setHashId(headerLeftMod.id),
        },
        [headerLeftMod.renderCard(localizedDaily[headerLeftMod.id], ctx)]
      )
    : el("div", { className: "masthead-slot" });

  const centerSlot = el("div", { className: "masthead-center" }, [
    el("div", { className: "masthead-kicker" }, [
      el("span", { className: "masthead-brand" }, t("brand")),
      el("span", { "aria-hidden": "true" }, "·"),
      el("span", { className: "num" }, t("issue", localizedDaily.issue)),
      localizedDaily.sample ? el("span", { className: "sample-badge" }, t("sample")) : null,
    ]),
    el("div", { className: "masthead-date-row" }, [
      el(
        "button",
        {
          type: "button",
          className: "day-nav-btn",
          disabled: !olderDate,
          "aria-label": t("prevDay"),
          title: olderDate ? `${t("prevDay")} (${olderDate})` : t("noOlder"),
          onClick: () => olderDate && loadDay(olderDate),
        },
        "←"
      ),
      el("h1", { className: "masthead-date" }, formatDateDesktop(currentDate)),
      el(
        "button",
        {
          type: "button",
          className: "day-nav-btn",
          disabled: !newerDate,
          "aria-label": t("nextDay"),
          title: newerDate ? `${t("nextDay")} (${newerDate})` : t("noNewer"),
          onClick: () => newerDate && loadDay(newerDate),
        },
        "→"
      ),
    ]),
    el("p", { className: "masthead-greeting" }, getGreeting(currentDate)),
  ]);

  const rightSlot = headerRightMod
    ? el(
        "button",
        {
          type: "button",
          className: "masthead-slot masthead-slot--interactive",
          "aria-label": headerRightMod.title,
          onClick: () => setHashId(headerRightMod.id),
        },
        [headerRightMod.renderCard(localizedDaily[headerRightMod.id], ctx)]
      )
    : el("div", { className: "masthead-slot" });

  const modeSwitcher = el("div", { className: "masthead-actions" }, [
    el("nav", { className: "mode-switch", "aria-label": "Mode" }, [
      el("button", { type: "button", className: "mode-btn is-active", "aria-current": "page" }, t("modeDaily")),
      el("a", { href: "./weekly.html", className: "mode-btn" }, t("modeWeekly")),
      el("a", { href: "./topic.html", className: "mode-btn" }, t("modeTopic")),
      el(
        "button",
        {
          type: "button",
          className: "mode-btn",
          disabled: true,
          title: t("modeKindleTip"),
        },
        t("modeKindle")
      ),
    ]),
    el("div", { className: "masthead-toggles" }, [
      makePrivacyButton(false),
      makeLangButton(false),
    ]),
  ]);

  const desktopHeader = el("div", { className: "masthead-desktop" }, [
    leftSlot,
    centerSlot,
    rightSlot,
    modeSwitcher,
  ]);

  // 手机单行顶栏：左 header-left（塔罗） + 中间日期 + 右 header-right（天气）
  const mobileLeft = headerLeftMod
    ? el(
        "button",
        {
          type: "button",
          className: "mobile-mini-slot",
          "aria-expanded": String(state.activeId === headerLeftMod.id),
          "aria-label": headerLeftMod.title,
          onClick: () => toggleMobileItem(headerLeftMod.id),
        },
        [headerLeftMod.renderCard(localizedDaily[headerLeftMod.id], ctx)]
      )
    : el("span");

  const mobileCenter = el("div", { className: "mobile-mini-date" }, [
    el(
      "button",
      {
        type: "button",
        className: "day-nav-btn",
        disabled: !olderDate,
        "aria-label": t("prevDay"),
        onClick: () => olderDate && loadDay(olderDate),
      },
      "←"
    ),
    el("span", { className: "mobile-date-text num" }, formatDateMobile(currentDate)),
    el(
      "button",
      {
        type: "button",
        className: "day-nav-btn",
        disabled: !newerDate,
        "aria-label": t("nextDay"),
        onClick: () => newerDate && loadDay(newerDate),
      },
      "→"
    ),
  ]);

  const mobileRight = headerRightMod
    ? el(
        "button",
        {
          type: "button",
          className: "mobile-mini-slot",
          "aria-expanded": String(state.activeId === headerRightMod.id),
          "aria-label": headerRightMod.title,
          onClick: () => toggleMobileItem(headerRightMod.id),
        },
        [headerRightMod.renderCard(localizedDaily[headerRightMod.id], ctx)]
      )
    : el("span");

  const mobileUtility = el("div", { className: "mobile-utility-strip" }, [
    el("span", { className: "mobile-utility-meta" }, [
      `${t("brand")} · ${t("issue", localizedDaily.issue)}`,
      localizedDaily.sample ? " " : "",
      localizedDaily.sample ? el("span", { className: "sample-badge" }, t("sample")) : null,
    ]),
    el("div", { className: "mobile-utility-actions" }, [
      makePrivacyButton(true),
      makeLangButton(true),
      el("a", { href: "./topic.html", className: "ext-link" }, t("topicLinkMobile")),
      el("a", { href: "./weekly.html", className: "ext-link" }, t("weeklyLinkMobile")),
    ]),
  ]);

  const mobileHeader = el("div", { className: "masthead-mobile" }, [
    el("div", { className: "masthead-mobile-row" }, [mobileLeft, mobileCenter, mobileRight]),
    mobileUtility,
  ]);

  host.replaceChildren(desktopHeader, mobileHeader);
}

function renderSundayBanner() {
  const slot = document.getElementById("sunday-banner-slot");
  if (!state.currentDate || !isSunday(state.currentDate)) {
    slot.replaceChildren();
    return;
  }
  slot.replaceChildren(
    el("a", { href: "./weekly.html", className: "sunday-banner" }, [
      el("span", {}, t("sundayBannerText")),
      el("span", { className: "sunday-banner-cta" }, t("sundayBannerCta")),
    ])
  );
}

function renderDesktopView(localizedDaily) {
  const main = document.getElementById("main-content");
  const { activeId } = state;
  const ctx = buildContext(localizedDaily);
  const gridModules = getModulesBySlot("grid");

  if (activeId) {
    const activeMod = registry.find((m) => m.id === activeId);
    if (activeMod) {
      const topBar = el("div", { className: "detail-topbar" }, [
        el(
          "button",
          {
            type: "button",
            className: "detail-back-btn",
            onClick: () => setHashId(null),
          },
          t("backOverview")
        ),
        el(
          "nav",
          { className: "detail-tabs", "aria-label": "Modules" },
          gridModules.map((mod) =>
            el(
              "button",
              {
                type: "button",
                className: mod.id === activeId ? "detail-tab is-active" : "detail-tab",
                "aria-current": mod.id === activeId ? "page" : null,
                onClick: () => setHashId(mod.id),
              },
              [
                el("span", { className: "num" }, mod.no),
                el("span", {}, mod.title),
              ]
            )
          )
        ),
      ]);

      const panel = el("article", { className: "detail-panel" }, [
        el("header", { className: "detail-panel-header" }, [
          activeMod.no !== "00"
            ? el("span", { className: "detail-panel-no" }, activeMod.no)
            : null,
          el("h2", { className: "detail-panel-title" }, activeMod.title),
        ]),
        activeMod.renderDetail(localizedDaily[activeMod.id], ctx),
      ]);

      main.replaceChildren(el("div", { className: "detail-view" }, [topBar, panel]));
      return;
    }
  }

  const grid = el(
    "section",
    { className: "bento-grid", "aria-label": t("brand") },
    gridModules.map((mod) =>
      renderCardShell({
        id: mod.id,
        no: mod.no,
        title: mod.title,
        span: mod.span || 1,
        body: mod.renderCard(localizedDaily[mod.id], ctx),
        onOpen: (id) => setHashId(id),
      })
    )
  );
  main.replaceChildren(grid);
}

function renderMobileView(localizedDaily) {
  const main = document.getElementById("main-content");
  const { activeId } = state;
  const ctx = {
    ...buildContext(localizedDaily),
    openModule: (id) => toggleMobileItem(id),
  };
  const gridModules = getModulesBySlot("grid");
  const headerMods = [
    ...getModulesBySlot("header-left"),
    ...getModulesBySlot("header-right"),
  ];

  const nodes = [];

  const activeHeaderMod = headerMods.find((m) => m.id === activeId);
  if (activeHeaderMod) {
    nodes.push(
      el("section", { className: "mobile-header-detail" }, [
        el("div", { className: "mobile-header-detail-top" }, [
          el("h2", { className: "card-title" }, activeHeaderMod.title),
          el(
            "button",
            {
              type: "button",
              className: "mobile-close-btn",
              onClick: () => setHashId(null),
            },
            t("collapse")
          ),
        ]),
        activeHeaderMod.renderDetail(localizedDaily[activeHeaderMod.id], ctx),
      ])
    );
  }

  const list = el(
    "div",
    { className: "mobile-list" },
    gridModules.map((mod) => {
      const isOpen = activeId === mod.id;
      const trigger = el(
        "button",
        {
          type: "button",
          className: "mobile-row-trigger",
          "aria-expanded": String(isOpen),
          onClick: () => toggleMobileItem(mod.id),
        },
        [
          el("span", { className: "mobile-row-no" }, mod.no),
          el("div", { className: "mobile-row-main" }, [
            el("span", { className: "mobile-row-title" }, mod.title),
            el("span", { className: "mobile-row-summary" }, mod.summary(localizedDaily[mod.id], ctx)),
          ]),
          el("span", { className: "mobile-row-chevron", "aria-hidden": "true" }, "▾"),
        ]
      );

      return el("div", { className: "mobile-row" }, [
        trigger,
        isOpen
          ? el("div", { className: "mobile-row-body" }, [
              mod.renderDetail(localizedDaily[mod.id], ctx),
            ])
          : null,
      ]);
    })
  );

  nodes.push(list);
  main.replaceChildren(...nodes);
}

function render() {
  if (!state.daily) return;
  const localizedDaily = resolveLocalizedDaily(state.daily, state.lang);
  renderMasthead(localizedDaily);
  renderSundayBanner();
  if (state.isDesktop) {
    renderDesktopView(localizedDaily);
  } else {
    renderMobileView(localizedDaily);
  }
}

async function loadDay(dateStr) {
  const main = document.getElementById("main-content");
  main.replaceChildren(el("div", { className: "loading-state" }, t("loadingDay", dateStr)));

  try {
    const res = await fetch(`./data/daily/${encodeURIComponent(dateStr)}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const daily = await res.json();

    let deckMeta = null;
    if (daily.fortune && daily.fortune.status !== "unavailable" && daily.fortune.deck) {
      deckMeta = await loadTarotDeck(daily.fortune.deck);
    }

    state.currentDate = dateStr;
    state.daily = daily;
    state.deckMeta = deckMeta;
    render();
  } catch (err) {
    main.replaceChildren(
      el("div", { className: "error-state" }, `Failed to load ${dateStr}: ${err.message}`)
    );
  }
}

async function init() {
  document.documentElement.lang = state.lang === "en" ? "en" : "zh-CN";

  const mq = window.matchMedia("(min-width: 760px)");
  mq.addEventListener("change", (e) => {
    state.isDesktop = e.matches;
    render();
  });

  window.addEventListener("hashchange", () => {
    state.activeId = getHashId();
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
  });

  state.activeId = getHashId();

  try {
    const res = await fetch("./data/index.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const index = await res.json();
    state.index = index;
    const initialDate = index.latest || (index.dates && index.dates[0]);
    if (!initialDate) throw new Error("Missing available dates in data/index.json");
    await loadDay(initialDate);
  } catch (err) {
    document
      .getElementById("main-content")
      .replaceChildren(
        el("div", { className: "error-state" }, `Initialization failed: ${err.message}`)
      );
  }
}

init();
