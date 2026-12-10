/**
 * 专题本地状态管理（localStorage 前缀 "topic:<id>:"，全部读写包在 try/catch 里）
 */

function parseLocalDate(dateStr) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatLocalDateStr(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTopicToday(topic) {
  if (topic && topic.today) return topic.today;
  return formatLocalDateStr(new Date());
}

export function computeTopicStats(topic, ui = null) {
  const todayStr = getTopicToday(topic);
  const startD = parseLocalDate(topic.start);
  const endD = parseLocalDate(topic.end);
  const todayD = parseLocalDate(todayStr);

  const totalDays = Math.max(1, Math.round((endD - startD) / 86400000) + 1);
  const rawElapsed = Math.round((todayD - startD) / 86400000) + 1;
  const elapsedDays = Math.max(0, Math.min(totalDays, rawElapsed));
  const timeRatio = elapsedDays / totalDays;

  let totalItems = 0;
  let doneItems = 0;
  let firstUndoneToday = null;
  let pastUndoneCount = 0;
  const phaseIndexMap = new Map();

  (topic.phases || []).forEach((phase, pIdx) => {
    phaseIndexMap.set(phase.id, pIdx + 1);
    (phase.days || []).forEach((dayObj) => {
      (dayObj.items || []).forEach((item) => {
        totalItems += 1;
        const done = ui ? ui.isDone(item.id) : Boolean(item.done);
        if (done) {
          doneItems += 1;
        } else {
          if (dayObj.date === todayStr && !firstUndoneToday) {
            firstUndoneToday = item;
          }
          if (dayObj.date < todayStr) {
            pastUndoneCount += 1;
          }
        }
      });
    });
  });

  const contentRatio = totalItems > 0 ? doneItems / totalItems : 0;
  const lagRatio = timeRatio - contentRatio;
  const isBehind = lagRatio > 0.15;
  const expectedDone = Math.round(timeRatio * totalItems);
  const lagItems = Math.max(1, expectedDone - doneItems);

  return {
    todayStr,
    totalDays,
    elapsedDays,
    timeRatio,
    totalItems,
    doneItems,
    contentRatio,
    isBehind,
    lagItems,
    firstUndoneToday,
    pastUndoneCount,
    phaseIndexMap,
  };
}

function collectDefaultDoneMap(rawTopic) {
  const map = new Map();
  (rawTopic.phases || []).forEach((phase) => {
    (phase.days || []).forEach((dayObj) => {
      (dayObj.items || []).forEach((item) => {
        map.set(item.id, Boolean(item.done));
      });
    });
    if (phase.checkpoint && phase.checkpoint.id) {
      map.set(phase.checkpoint.id, Boolean(phase.checkpoint.done));
    }
  });
  (rawTopic.courses || []).forEach((course) => {
    (course.lessons || []).forEach((lesson) => {
      map.set(lesson.id, Boolean(lesson.done));
    });
  });
  return map;
}

export function createTopicUi(rawTopic, { onChange, onNavigate } = {}) {
  const prefix = `topic:${rawTopic.id}:`;
  const defaults = collectDefaultDoneMap(rawTopic);
  let storageAvailable = true;

  function safeGet(subKey) {
    try {
      return window.localStorage.getItem(prefix + subKey);
    } catch {
      storageAvailable = false;
      return null;
    }
  }

  function safeSet(subKey, value) {
    try {
      window.localStorage.setItem(prefix + subKey, value);
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }

  function safeRemove(subKey) {
    try {
      window.localStorage.removeItem(prefix + subKey);
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }

  // 测试一次 localStorage 可写性
  try {
    const probeKey = `${prefix}__probe__`;
    window.localStorage.setItem(probeKey, "1");
    window.localStorage.removeItem(probeKey);
  } catch {
    storageAvailable = false;
  }

  const ui = {
    topicId: rawTopic.id,
    get storageAvailable() {
      return storageAvailable;
    },

    isDone(key) {
      const raw = safeGet(`done:${key}`);
      if (raw === "1") return true;
      if (raw === "0") return false;
      return Boolean(defaults.get(key));
    },

    toggle(key) {
      const next = !ui.isDone(key);
      const base = Boolean(defaults.get(key));
      if (next === base) {
        safeRemove(`done:${key}`);
      } else {
        safeSet(`done:${key}`, next ? "1" : "0");
      }
      if (onChange) onChange();
      return next;
    },

    getState(key) {
      const raw = safeGet(`state:${key}`);
      if (raw === null) return undefined;
      try {
        return JSON.parse(raw);
      } catch {
        return undefined;
      }
    },

    setState(key, value) {
      if (value === undefined) {
        safeRemove(`state:${key}`);
      } else {
        safeSet(`state:${key}`, JSON.stringify(value));
      }
      if (onChange) onChange();
    },

    addLog(entry) {
      const list = ui.getState("log_added");
      const nextList = Array.isArray(list) ? [entry, ...list] : [entry];
      safeSet("state:log_added", JSON.stringify(nextList));
      if (onChange) onChange();
      return nextList;
    },

    hasLocalChange(key) {
      if (safeGet(`done:${key}`) !== null) return true;
      if (safeGet(`state:${key}`) !== null) return true;
      return false;
    },

    hasAnyLocalChange() {
      try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith(prefix)) return true;
        }
      } catch {
        return false;
      }
      return false;
    },

    clearLocal() {
      try {
        const keys = [];
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith(prefix)) keys.push(k);
        }
        keys.forEach((k) => window.localStorage.removeItem(k));
      } catch {
        storageAvailable = false;
      }
      if (onChange) onChange();
    },

    navigate(sectionId, params = {}) {
      if (onNavigate) onNavigate(sectionId, params);
    },

    getMergedTopic() {
      const cloned = JSON.parse(JSON.stringify(rawTopic));

      // 1. 计划条目与阶段检查点
      (cloned.phases || []).forEach((phase) => {
        (phase.days || []).forEach((dayObj) => {
          (dayObj.items || []).forEach((item) => {
            item.done = ui.isDone(item.id);
          });
        });
        if (phase.checkpoint && phase.checkpoint.id) {
          phase.checkpoint.done = ui.isDone(phase.checkpoint.id);
        }
      });

      // 2. 资料阅读状态
      (cloned.resources || []).forEach((res) => {
        const over = ui.getState(`resource:${res.id}`);
        if (over) res.state = over;
      });

      // 3. 课程逐讲勾选
      (cloned.courses || []).forEach((course) => {
        (course.lessons || []).forEach((lesson) => {
          lesson.done = ui.isDone(lesson.id);
        });
      });

      // 4. 产出物本地改动
      (cloned.artifacts || []).forEach((art) => {
        const over = ui.getState(`artifact:${art.id}`);
        if (over && typeof over === "object") {
          Object.assign(art, over);
        }
      });

      // 5. 学习记录（新增记录合并后按日期倒序）
      const addedLogs = ui.getState("log_added");
      if (Array.isArray(addedLogs) && addedLogs.length > 0) {
        cloned.log = [...addedLogs, ...(cloned.log || [])];
      }

      // 6. 概念掌握度
      (cloned.concepts || []).forEach((c) => {
        const over = ui.getState(`concept:${c.id}`);
        if (over) c.level = over;
      });

      // 7. 疑问（原有解答 + 新增问题）
      (cloned.questions || []).forEach((q) => {
        const over = ui.getState(`question:${q.id}`);
        if (over && typeof over === "object") {
          Object.assign(q, over);
        }
      });
      const addedQuestions = ui.getState("questions_added");
      if (Array.isArray(addedQuestions) && addedQuestions.length > 0) {
        cloned.questions = [...addedQuestions, ...(cloned.questions || [])];
      }

      // 8. 结业总结草稿
      const wrapupOver = ui.getState("wrapup");
      if (wrapupOver !== undefined) {
        cloned.wrapup = wrapupOver;
      }

      return cloned;
    },

    async exportProgress() {
      const merged = ui.getMergedTopic();
      const jsonText = JSON.stringify(merged, null, 2);

      // 下载 JSON 文件
      const blob = new Blob([jsonText], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${rawTopic.id}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      // 同时尝试复制到剪贴板
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(jsonText);
          copied = true;
        }
      } catch {
        copied = false;
      }
      return { copied };
    },
  };

  return ui;
}
