import { el, renderChip, renderDualProgressBar } from "./components.js";
import { requestOpenNewLogForm } from "./topic-modules/log.js";
import registry from "./topic-modules/registry.js";
import { computeTopicStats, createTopicUi } from "./topic-state.js";

const STATUS_GROUPS = ["进行中", "计划中", "已暂停", "已结业"];

const state = {
  index: null,
  topicsById: new Map(),
  showNewTopicModal: false,
  confirmClear: false,
  exportFeedback: "",
};

function parseHash() {
  const raw = window.location.hash.replace(/^#/, "").trim();
  if (!raw || raw === "list") {
    return { view: "list", topicId: null, sectionId: null };
  }
  const [topicId, sectionId] = raw.split("/");
  const validSection = registry.some((m) => m.id === sectionId)
    ? sectionId
    : registry[0]?.id || "today";
  return { view: "workspace", topicId, sectionId: validSection };
}

function setHash(hashStr) {
  const normalized = hashStr.startsWith("#") ? hashStr : `#${hashStr}`;
  if (window.location.hash === normalized) {
    render();
    return;
  }
  window.location.hash = normalized;
}

function statusChipVariant(status) {
  if (status === "进行中") return "accent";
  if (status === "已暂停") return "warm";
  return "muted";
}

async function fetchTopic(id) {
  if (state.topicsById.has(id)) return state.topicsById.get(id);
  const res = await fetch(`./data/topics/${encodeURIComponent(id)}.json`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  state.topicsById.set(id, data);
  return data;
}

function renderListPage() {
  const root = document.getElementById("topic-app");
  const list = (state.index && state.index.topics) || [];

  const header = el("header", { className: "t-list-topbar" }, [
    el("div", { className: "t-list-topbar-left" }, [
      el("a", { href: "./index.html", className: "back-link" }, "← 日报"),
      el("h1", { className: "t-list-title" }, "专题"),
    ]),
    el("div", { className: "t-list-topbar-right" }, [
      el("a", { href: "./weekly.html", className: "t-btn" }, "周报工作台"),
      el(
        "button",
        {
          type: "button",
          className: "t-btn t-btn--primary",
          onClick: () => {
            state.showNewTopicModal = !state.showNewTopicModal;
            render();
          },
        },
        "＋ 新专题"
      ),
    ]),
  ]);

  const modal = state.showNewTopicModal
    ? el(
        "section",
        {
          className: "t-card t-new-topic-notice",
          role: "dialog",
          "aria-label": "新建专题说明",
        },
        [
          el("p", { className: "t-new-topic-text" }, "新专题由 Claude 生成：告诉它主题、时长、你现在的水平、想达到什么"),
          el(
            "button",
            {
              type: "button",
              className: "t-btn t-btn--sm",
              onClick: () => {
                state.showNewTopicModal = false;
                render();
              },
            },
            "知道了"
          ),
        ]
      )
    : null;

  const groupsWrap = el(
    "main",
    { className: "t-list-groups" },
    STATUS_GROUPS.map((statusName) => {
      const items = list.filter((t) => t.status === statusName);
      return el("section", { className: "t-list-group" }, [
        el("h2", { className: "t-list-group-title" }, statusName),
        items.length === 0
          ? el("p", { className: "t-list-empty" }, "暂无")
          : el(
              "div",
              { className: "t-list-grid" },
              items.map((item) => {
                const rawTopic = state.topicsById.get(item.id);
                let extra = null;
                let daysText = "";

                if (rawTopic) {
                  const ui = createTopicUi(rawTopic);
                  const merged = ui.getMergedTopic();
                  const stats = computeTopicStats(merged, ui);
                  daysText = `共 ${stats.totalDays} 天`;

                  if (item.status === "进行中") {
                    const nextText = stats.firstUndoneToday
                      ? `今天：${stats.firstUndoneToday.title}`
                      : "今天排期已全部完成";
                    extra = el("div", { className: "t-list-card-extra" }, [
                      renderDualProgressBar({
                        elapsedDays: stats.elapsedDays,
                        totalDays: stats.totalDays,
                        doneItems: stats.doneItems,
                        totalItems: stats.totalItems,
                        isBehind: stats.isBehind,
                        lagItems: stats.lagItems,
                        compact: true,
                      }),
                      el("p", { className: "t-list-today-next" }, nextText),
                    ]);
                  } else if (item.status === "已结业" && merged.wrapup && merged.wrapup.summary) {
                    extra = el("p", { className: "t-list-wrapup-sum" }, merged.wrapup.summary);
                  }
                } else {
                  const s = new Date(item.start);
                  const e = new Date(item.end);
                  const days = Math.max(1, Math.round((e - s) / 86400000) + 1);
                  daysText = `共 ${days} 天`;
                }

                return el(
                  "button",
                  {
                    type: "button",
                    className: "t-card t-topic-card",
                    onClick: () => setHash(`#${item.id}/${registry[0]?.id || "today"}`),
                  },
                  [
                    el("div", { className: "t-topic-card-head" }, [
                      renderChip(item.status, statusChipVariant(item.status)),
                      el("span", { className: "t-topic-dates num" }, `${item.start} – ${item.end} · ${daysText}`),
                    ]),
                    el("h3", { className: "t-topic-card-title" }, item.title),
                    el("p", { className: "t-topic-card-goal" }, item.goal),
                    extra,
                  ]
                );
              })
            ),
      ]);
    })
  );

  // 过滤掉 null：replaceChildren 会把 null 当成文字 "null" 显示出来
  root.replaceChildren(...[header, modal, groupsWrap].filter(Boolean));
}

async function renderWorkspacePage(topicId, sectionId) {
  const root = document.getElementById("topic-app");
  let rawTopic = state.topicsById.get(topicId);

  if (!rawTopic) {
    root.replaceChildren(el("div", { className: "loading-state" }, "正在打开专题工作台…"));
    try {
      rawTopic = await fetchTopic(topicId);
    } catch (err) {
      root.replaceChildren(
        el("div", { className: "error-state" }, [
          el("p", {}, `找不到专题「${topicId}」：${err.message}`),
          el("p", { style: "margin-top: 12px;" }, [
            el("a", { href: "#list", className: "back-link" }, "← 返回全部专题"),
          ]),
        ])
      );
      return;
    }
  }

  const ui = createTopicUi(rawTopic, {
    onChange: () => render(),
    onNavigate: (nextSectionId, params = {}) => {
      if (nextSectionId === "log" && params.openNew) {
        requestOpenNewLogForm();
      }
      setHash(`#${topicId}/${nextSectionId}`);
    },
  });

  const mergedTopic = ui.getMergedTopic();
  const stats = computeTopicStats(mergedTopic, ui);
  const activeMod = registry.find((m) => m.id === sectionId) || registry[0];

  const storageWarning = !ui.storageAvailable
    ? el("div", { className: "t-storage-warning" }, "本地进度存不了，改动不会保留")
    : null;

  const actions = el("div", { className: "t-ws-actions" }, [
    el(
      "button",
      {
        type: "button",
        className: "t-btn",
        onClick: async () => {
          const { copied } = await ui.exportProgress();
          state.exportFeedback = copied ? "已下载并复制 JSON" : "已下载 JSON";
          render();
          setTimeout(() => {
            state.exportFeedback = "";
            render();
          }, 2600);
        },
      },
      state.exportFeedback || "导出进度"
    ),
    !state.confirmClear
      ? el(
          "button",
          {
            type: "button",
            className: "t-btn t-btn--warn",
            disabled: !ui.hasAnyLocalChange(),
            onClick: () => {
              state.confirmClear = true;
              render();
            },
          },
          "清除本地改动"
        )
      : el("div", { className: "t-confirm-clear" }, [
          el(
            "button",
            {
              type: "button",
              className: "t-btn t-btn--danger",
              onClick: () => {
                state.confirmClear = false;
                ui.clearLocal();
              },
            },
            "确认清除"
          ),
          el(
            "button",
            {
              type: "button",
              className: "t-btn",
              onClick: () => {
                state.confirmClear = false;
                render();
              },
            },
            "取消"
          ),
        ]),
  ]);

  const topbar = el("header", { className: "t-ws-topbar" }, [
    el("div", { className: "t-ws-toprow" }, [
      el("a", { href: "#list", className: "back-link" }, "← 全部专题"),
      actions,
    ]),
    el("div", { className: "t-ws-title-block" }, [
      el("div", { className: "t-ws-badges" }, [
        renderChip(mergedTopic.status, statusChipVariant(mergedTopic.status)),
        mergedTopic.sample ? el("span", { className: "sample-badge" }, "示例数据") : null,
        el("span", { className: "t-ws-meta num" }, `第 ${stats.elapsedDays} / ${stats.totalDays} 天`),
        el("span", { className: "t-ws-meta num" }, `${mergedTopic.start} – ${mergedTopic.end}`),
        el("span", { className: "t-ws-meta num" }, `每天 ${mergedTopic.daily_minutes} 分钟`),
      ]),
      el("h1", { className: "t-ws-title" }, mergedTopic.title),
      el("p", { className: "t-ws-goal" }, mergedTopic.goal),
    ]),
    el("div", { className: "t-ws-progress" }, [
      renderDualProgressBar({
        elapsedDays: stats.elapsedDays,
        totalDays: stats.totalDays,
        doneItems: stats.doneItems,
        totalItems: stats.totalItems,
        isBehind: stats.isBehind,
        lagItems: stats.lagItems,
      }),
    ]),
  ]);

  const sidebar = el(
    "aside",
    { className: "t-ws-sidebar", "aria-label": "专题分区导航" },
    [
      el(
        "nav",
        { className: "t-ws-nav" },
        registry.map((mod) => {
          const isActive = mod.id === activeMod.id;
          return el(
            "button",
            {
              type: "button",
              className: isActive ? "t-ws-nav-item is-active" : "t-ws-nav-item",
              "aria-current": isActive ? "page" : null,
              onClick: () => setHash(`#${topicId}/${mod.id}`),
            },
            [
              el("span", { className: "t-ws-nav-title" }, mod.title),
              el("span", { className: "t-ws-nav-summary" }, mod.summary(mergedTopic, ui)),
            ]
          );
        })
      ),
    ]
  );

  const mainPanel = el("main", { className: "t-ws-main", "aria-live": "polite" }, [
    activeMod.render(mergedTopic, ui),
  ]);

  const workspace = el("div", { className: "t-ws-layout" }, [sidebar, mainPanel]);

  // 过滤掉 null：replaceChildren 会把 null 当成文字 "null" 显示出来
  root.replaceChildren(...[storageWarning, topbar, workspace].filter(Boolean));
}

function render() {
  if (!state.index) return;
  const route = parseHash();
  if (route.view === "list") {
    state.confirmClear = false;
    renderListPage();
  } else {
    renderWorkspacePage(route.topicId, route.sectionId);
  }
}

async function init() {
  window.addEventListener("hashchange", () => {
    state.confirmClear = false;
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
  });

  try {
    const res = await fetch("./data/topics/index.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const index = await res.json();
    state.index = index;

    // 预加载列表里的专题以便列表卡片渲染双进度条和今日第一件未完成的事
    await Promise.all(
      (index.topics || []).map((t) => fetchTopic(t.id).catch(() => null))
    );

    render();
  } catch (err) {
    document
      .getElementById("topic-app")
      .replaceChildren(
        el("div", { className: "error-state" }, `加载专题索引失败：${err.message}`)
      );
  }
}

init();
