import {
  el,
  renderDualProgressBar,
  renderEmptyState,
  renderExtLink,
  renderLocalDot,
} from "../components.js";
import { computeTopicStats } from "../topic-state.js";

let editingWrapup = false;

function linesToArray(text) {
  return String(text || "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default {
  id: "wrapup",
  title: "结业",

  summary(topic, ui) {
    const w = ui.getState("wrapup") !== undefined ? ui.getState("wrapup") : topic.wrapup;
    if (w && w.summary) return w.summary;
    const draft = ui.getState("wrapup_draft");
    if (draft && draft.summary) return `草稿：${draft.summary}`;
    return "结业时在这里写总结";
  },

  render(topic, ui) {
    const stats = computeTopicStats(topic, ui);
    const totalMinutes = (topic.log || []).reduce((s, l) => s + (Number(l.minutes) || 0), 0);
    const localWrapup = ui.getState("wrapup");
    const activeWrapup = localWrapup !== undefined ? localWrapup : topic.wrapup;
    const draft = ui.getState("wrapup_draft") || {};

    const wrap = el("div", { className: "t-wrapup" });

    // 已结业内容视图
    if (activeWrapup && !editingWrapup) {
      const resMap = new Map((topic.resources || []).map((r) => [r.id, r]));
      const resByTitle = new Map((topic.resources || []).map((r) => [r.title, r]));

      wrap.appendChild(
        el("section", { className: "t-card" }, [
          el("div", { className: "t-section-head" }, [
            el("h2", { className: "t-section-title" }, [
              "结业总结",
              renderLocalDot(ui.hasLocalChange("wrapup")),
            ]),
            localWrapup !== undefined
              ? el(
                  "button",
                  {
                    type: "button",
                    className: "t-btn",
                    onClick: () => {
                      editingWrapup = true;
                      ui.navigate("wrapup");
                    },
                  },
                  "编辑"
                )
              : null,
          ]),
          el("p", { className: "t-wrapup-summary" }, activeWrapup.summary),
          el("div", { className: "t-wrapup-stats" }, [
            renderDualProgressBar({
              elapsedDays: stats.elapsedDays,
              totalDays: stats.totalDays,
              doneItems: stats.doneItems,
              totalItems: stats.totalItems,
              isBehind: stats.isBehind,
              lagItems: stats.lagItems,
            }),
            el("div", { className: "t-metric-box" }, [
              el("div", { className: "t-metric-label" }, "总学习时长"),
              el("div", { className: "t-metric-val num" }, `${totalMinutes} 分钟`),
            ]),
          ]),
        ])
      );

      const renderListBlock = (title, items) =>
        el("section", { className: "t-card" }, [
          el("h3", { className: "t-card-subhead" }, title),
          items && items.length > 0
            ? el(
                "ul",
                { className: "t-wrapup-list" },
                items.map((x) => el("li", {}, x))
              )
            : renderEmptyState("暂无"),
        ]);

      wrap.appendChild(renderListBlock("学会了什么", activeWrapup.learned));
      wrap.appendChild(renderListBlock("哪些还没懂", activeWrapup.unclear));

      const topRes = activeWrapup.top_resources || [];
      wrap.appendChild(
        el("section", { className: "t-card" }, [
          el("h3", { className: "t-card-subhead" }, "最有用的 3 份资料"),
          topRes.length > 0
            ? el(
                "ul",
                { className: "t-wrapup-list" },
                topRes.map((entry) => {
                  const res = resMap.get(entry) || resByTitle.get(entry);
                  return el("li", {}, [res ? renderExtLink(res.url, res.title) : entry]);
                })
              )
            : renderEmptyState("暂无"),
        ])
      );

      wrap.appendChild(renderListBlock("接下来做什么", activeWrapup.next));
      return wrap;
    }

    // 空状态 + 草稿表单
    const formData = activeWrapup || draft;
    const summaryInput = el("textarea", {
      className: "t-textarea",
      rows: "2",
      placeholder: "一句话概括这个专题的收获与结果…",
    });
    summaryInput.value = formData.summary || "";

    const learnedInput = el("textarea", {
      className: "t-textarea",
      rows: "3",
      placeholder: "每行一条：学会了什么…",
    });
    learnedInput.value = (formData.learned || []).join("\n");

    const unclearInput = el("textarea", {
      className: "t-textarea",
      rows: "2",
      placeholder: "每行一条：哪些还没懂…",
    });
    unclearInput.value = (formData.unclear || []).join("\n");

    const topResInput = el("textarea", {
      className: "t-textarea",
      rows: "2",
      placeholder: "每行一份（可填资料 ID 如 r-lyrics 或名称）…",
    });
    topResInput.value = (formData.top_resources || []).join("\n");

    const nextInput = el("textarea", {
      className: "t-textarea",
      rows: "2",
      placeholder: "每行一条：接下来做什么…",
    });
    nextInput.value = (formData.next || []).join("\n");

    const buildPayload = () => ({
      summary: summaryInput.value.trim(),
      learned: linesToArray(learnedInput.value),
      unclear: linesToArray(unclearInput.value),
      top_resources: linesToArray(topResInput.value),
      next: linesToArray(nextInput.value),
    });

    wrap.appendChild(
      el("section", { className: "t-card t-wrapup-empty-card" }, [
        el("h2", { className: "t-section-title" }, "结业时在这里写总结"),
        el("p", { className: "t-phase-goal" }, "结业时需要回答的 4 个问题："),
        el("ol", { className: "t-wrapup-prompts" }, [
          el("li", {}, "学会了什么"),
          el("li", {}, "哪些还没懂"),
          el("li", {}, "最有用的 3 份资料"),
          el("li", {}, "接下来做什么"),
        ]),
      ])
    );

    wrap.appendChild(
      el("form", {
        className: "t-card t-wrapup-form",
        onSubmit: (e) => {
          e.preventDefault();
          const payload = buildPayload();
          editingWrapup = false;
          ui.setState("wrapup", payload);
        },
      }, [
        el("div", { className: "t-section-head" }, [
          el("h3", { className: "t-card-subhead" }, [
            "总结草稿（存本地）",
            renderLocalDot(ui.hasLocalChange("wrapup_draft") || ui.hasLocalChange("wrapup")),
          ]),
        ]),
        el("label", { className: "t-field" }, [
          el("span", { className: "t-field-label" }, "总结一句话"),
          summaryInput,
        ]),
        el("label", { className: "t-field" }, [
          el("span", { className: "t-field-label" }, "1. 学会了什么"),
          learnedInput,
        ]),
        el("label", { className: "t-field" }, [
          el("span", { className: "t-field-label" }, "2. 哪些还没懂"),
          unclearInput,
        ]),
        el("label", { className: "t-field" }, [
          el("span", { className: "t-field-label" }, "3. 最有用的 3 份资料"),
          topResInput,
        ]),
        el("label", { className: "t-field" }, [
          el("span", { className: "t-field-label" }, "4. 接下来做什么"),
          nextInput,
        ]),
        el("div", { className: "t-art-actions" }, [
          el(
            "button",
            {
              type: "button",
              className: "t-btn",
              onClick: () => {
                ui.setState("wrapup_draft", buildPayload());
              },
            },
            "暂存草稿"
          ),
          el("button", { type: "submit", className: "t-btn t-btn--primary" }, "生成结业总结"),
          editingWrapup
            ? el(
                "button",
                {
                  type: "button",
                  className: "t-btn",
                  onClick: () => {
                    editingWrapup = false;
                    ui.navigate("wrapup");
                  },
                },
                "取消"
              )
            : null,
        ]),
      ])
    );

    return wrap;
  },
};
