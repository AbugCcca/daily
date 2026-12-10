import {
  el,
  renderChip,
  renderDualProgressBar,
  renderEmptyState,
  renderUnavailable,
} from "../components.js";
import { getLang, t } from "../i18n.js";
import { computeTopicStats, createTopicUi } from "../topic-state.js";

const cache = {
  status: "idle", // idle | loading | ready | error
  activeTopics: [],
  allCount: 0,
  error: "",
  promise: null,
};

async function loadActiveTopics(onReady) {
  if (cache.status === "ready") return;
  if (cache.promise) {
    if (onReady) cache.promise.then(onReady);
    return;
  }

  cache.status = "loading";
  cache.promise = (async () => {
    try {
      const idxRes = await fetch("./data/topics/index.json");
      if (!idxRes.ok) throw new Error(`HTTP ${idxRes.status}`);
      const idx = await idxRes.json();
      const entries = idx.topics || [];
      cache.allCount = entries.length;
      const activeEntries = entries.filter((item) => item.status === "进行中");

      const loaded = await Promise.all(
        activeEntries.map(async (item) => {
          const res = await fetch(`./data/topics/${encodeURIComponent(item.id)}.json`);
          if (!res.ok) return null;
          return res.json();
        })
      );

      cache.activeTopics = loaded.filter(Boolean);
      cache.status = "ready";
    } catch (err) {
      cache.error = err.message || "专题索引加载失败";
      cache.status = "error";
    }
  })();

  if (onReady) {
    cache.promise.then(onReady);
  }
}

function getTopicViewModels() {
  return cache.activeTopics.map((raw) => {
    const ui = createTopicUi(raw);
    const topic = ui.getMergedTopic();
    const stats = computeTopicStats(topic, ui);
    return { topic, ui, stats };
  });
}

export default {
  id: "topic",
  no: "09",
  get title() {
    return t("mod_topic");
  },
  slot: "grid",
  span: 1,

  summary(_data, ctx) {
    if (cache.status === "error") return `${t("unavailablePrefix")}${cache.error}`;
    if (cache.status !== "ready") {
      // 必须传回调：数据到了以后重新渲染，否则手机列表会一直停在「正在读取」
      loadActiveTopics(() => ctx && ctx.rerender && ctx.rerender());
      return getLang() === "en" ? "Loading active topics…" : "正在读取进行中专题…";
    }
    const vms = getTopicViewModels();
    if (vms.length === 0) {
      return getLang() === "en" ? "No active topic right now" : "暂无进行中的专题";
    }
    const first = vms[0];
    return `${first.topic.title} · 第 ${first.stats.elapsedDays} / ${first.stats.totalDays} 天`;
  },

  renderCard(_data, ctx) {
    if (cache.status === "idle") {
      loadActiveTopics(() => ctx && ctx.rerender && ctx.rerender());
      return el("div", { className: "m-topic-loading" }, getLang() === "en" ? "Loading topics…" : "正在加载专题…");
    }

    if (cache.status === "loading") {
      return el("div", { className: "m-topic-loading" }, getLang() === "en" ? "Loading topics…" : "正在加载专题…");
    }

    if (cache.status === "error") {
      return renderUnavailable({ status: "unavailable", reason: cache.error }, true);
    }

    const vms = getTopicViewModels();
    if (vms.length === 0) {
      return el("div", { className: "m-topic-empty-wrap" }, [
        renderEmptyState(getLang() === "en" ? "No active topics" : "当前没有进行中的专题"),
        el("a", { href: "./topic.html", className: "ext-link", onClick: (e) => e.stopPropagation() }, "查看全部专题 →"),
      ]);
    }

    return el("div", { className: "m-topic-list" }, [
      ...vms.map(({ topic, stats }) => {
        const nextLine = stats.firstUndoneToday
          ? `今天：${stats.firstUndoneToday.title}`
          : "今天排期已全部完成";
        return el(
          "a",
          {
            href: `./topic.html#${topic.id}/today`,
            className: "m-topic-row",
            onClick: (e) => e.stopPropagation(),
          },
          [
            el("div", { className: "m-topic-row-head" }, [
              el("span", { className: "m-topic-title" }, topic.title),
              el("span", { className: "m-topic-days num" }, `第 ${stats.elapsedDays} / ${stats.totalDays} 天`),
            ]),
            renderDualProgressBar({
              elapsedDays: stats.elapsedDays,
              totalDays: stats.totalDays,
              doneItems: stats.doneItems,
              totalItems: stats.totalItems,
              isBehind: stats.isBehind,
              lagItems: stats.lagItems,
              compact: true,
            }),
            el("p", { className: "m-topic-next" }, nextLine),
          ]
        );
      }),
      el("div", { className: "m-topic-footer" }, [
        el(
          "a",
          {
            href: "./topic.html",
            className: "ext-link",
            onClick: (e) => e.stopPropagation(),
          },
          getLang() === "en" ? "All Topics →" : `全部专题（${cache.allCount}）→`
        ),
      ]),
    ]);
  },

  renderDetail(_data, ctx) {
    if (cache.status === "idle") {
      loadActiveTopics(() => ctx && ctx.rerender && ctx.rerender());
      return el("div", { className: "m-topic-loading" }, "正在加载专题…");
    }
    if (cache.status === "loading") {
      return el("div", { className: "m-topic-loading" }, "正在加载专题…");
    }
    if (cache.status === "error") {
      return renderUnavailable({ status: "unavailable", reason: cache.error });
    }

    const vms = getTopicViewModels();
    if (vms.length === 0) {
      return el("div", { className: "m-topic-empty-wrap" }, [
        renderEmptyState("当前没有进行中的专题"),
        el("a", { href: "./topic.html", className: "m-papers-btn" }, "前往专题列表 →"),
      ]);
    }

    return el("div", { className: "m-topic-detail-list" }, [
      ...vms.map(({ topic, stats }) => {
        const nextLine = stats.firstUndoneToday
          ? `今天待做：${stats.firstUndoneToday.title}`
          : "今天排期已全部完成";
        return el("article", { className: "m-topic-detail-card" }, [
          el("div", { className: "m-topic-row-head" }, [
            el("div", { className: "m-topic-detail-badges" }, [
              renderChip(topic.status, "accent"),
              el("span", { className: "m-topic-days num" }, `第 ${stats.elapsedDays} / ${stats.totalDays} 天`),
            ]),
            el("span", { className: "m-topic-dates num" }, `${topic.start} – ${topic.end}`),
          ]),
          el("h3", { className: "m-topic-detail-title" }, topic.title),
          el("p", { className: "m-topic-detail-goal" }, topic.goal),
          renderDualProgressBar({
            elapsedDays: stats.elapsedDays,
            totalDays: stats.totalDays,
            doneItems: stats.doneItems,
            totalItems: stats.totalItems,
            isBehind: stats.isBehind,
            lagItems: stats.lagItems,
          }),
          el("p", { className: "m-topic-next" }, nextLine),
          el("div", { className: "m-topic-detail-actions" }, [
            el("a", { href: `./topic.html#${topic.id}/today`, className: "m-papers-btn" }, "进入专题工作台 →"),
            el("a", { href: `./topic.html#${topic.id}/plan`, className: "ext-link" }, "查看学习计划 →"),
          ]),
        ]);
      }),
      el("div", { className: "m-topic-footer" }, [
        el("a", { href: "./topic.html", className: "ext-link" }, "查看全部专题 →"),
      ]),
    ]);
  },
};
