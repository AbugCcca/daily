import { el, renderChip, renderEmptyState, renderExtLink, renderLocalDot } from "../components.js";
import { getTopicToday } from "../topic-state.js";

let showAddForm = false;
const solvingIds = new Set();

export default {
  id: "questions",
  title: "疑问",

  summary(topic, ui) {
    const base = topic.questions || [];
    const added = ui.getState("questions_added") || [];
    const all = [...added, ...base];
    const open = all.filter((q) => {
      const over = ui.getState(`question:${q.id}`);
      return (over && over.status ? over.status : q.status) === "待解决";
    }).length;
    return `待解决 ${open} / ${all.length} 条`;
  },

  render(topic, ui) {
    const todayStr = getTopicToday(topic);
    const addedQuestions = ui.getState("questions_added") || [];
    const mergedList = [...addedQuestions, ...(topic.questions || [])].map((q) => {
      const over = ui.getState(`question:${q.id}`);
      return over ? { ...q, ...over } : q;
    });

    // 待解决排前面
    mergedList.sort((a, b) => {
      if (a.status === b.status) return 0;
      return a.status === "待解决" ? -1 : 1;
    });

    const wrap = el("div", { className: "t-questions" });

    wrap.appendChild(
      el("div", { className: "t-section-head" }, [
        el("h2", { className: "t-section-title" }, `问题队列（${mergedList.length}）`),
        el(
          "button",
          {
            type: "button",
            className: "t-btn t-btn--primary",
            onClick: () => {
              showAddForm = !showAddForm;
              ui.navigate("questions");
            },
          },
          showAddForm ? "收起" : "＋ 新问题"
        ),
      ])
    );

    if (showAddForm) {
      const qInput = el("textarea", {
        className: "t-textarea",
        rows: "2",
        placeholder: "写下卡住的问题…",
      });
      const srcInput = el("input", {
        type: "url",
        className: "t-input",
        placeholder: "相关链接（可选）",
      });

      wrap.appendChild(
        el("form", {
          className: "t-card t-q-form",
          onSubmit: (e) => {
            e.preventDefault();
            const qText = qInput.value.trim();
            if (!qText) return;
            const newQ = {
              id: `q-local-${Date.now()}`,
              q: qText,
              asked: todayStr,
              status: "待解决",
            };
            if (srcInput.value.trim()) newQ.source_url = srcInput.value.trim();
            showAddForm = false;
            ui.setState("questions_added", [newQ, ...addedQuestions]);
          },
        }, [
          el("label", { className: "t-field" }, [
            el("span", { className: "t-field-label" }, "新问题"),
            qInput,
          ]),
          el("label", { className: "t-field" }, [
            el("span", { className: "t-field-label" }, "参考链接"),
            srcInput,
          ]),
          el("div", { className: "t-art-actions" }, [
            el("button", { type: "submit", className: "t-btn t-btn--primary" }, "添加问题"),
            el(
              "button",
              {
                type: "button",
                className: "t-btn",
                onClick: () => {
                  showAddForm = false;
                  ui.navigate("questions");
                },
              },
              "取消"
            ),
          ]),
        ])
      );
    }

    if (mergedList.length === 0) {
      wrap.appendChild(renderEmptyState("还没有记录疑问"));
      return wrap;
    }

    const addedIds = new Set(addedQuestions.map((x) => x.id));

    wrap.appendChild(
      el(
        "div",
        { className: "t-q-list" },
        mergedList.map((item) => {
          const isLocal = addedIds.has(item.id) || ui.hasLocalChange(`question:${item.id}`);
          const isSolved = item.status === "已解决";
          const isSolving = solvingIds.has(item.id);

          let solveBox = null;
          if (isSolving) {
            const ansInput = el("textarea", {
              className: "t-textarea",
              rows: "3",
              placeholder: "写下找到的答案或结论…",
            });
            ansInput.value = item.answer || "";
            const urlInput = el("input", {
              type: "url",
              className: "t-input",
              placeholder: "来源链接（可选）",
              value: item.source_url || "",
            });

            solveBox = el("div", { className: "t-q-solve-box" }, [
              ansInput,
              urlInput,
              el("div", { className: "t-art-actions" }, [
                el(
                  "button",
                  {
                    type: "button",
                    className: "t-btn t-btn--primary",
                    onClick: () => {
                      solvingIds.delete(item.id);
                      const patch = {
                        status: "已解决",
                        answer: ansInput.value.trim() || "已解决",
                        source_url: urlInput.value.trim() || item.source_url || undefined,
                      };
                      if (addedIds.has(item.id)) {
                        const nextAdded = addedQuestions.map((x) =>
                          x.id === item.id ? { ...x, ...patch } : x
                        );
                        ui.setState("questions_added", nextAdded);
                      } else {
                        ui.setState(`question:${item.id}`, patch);
                      }
                    },
                  },
                  "确认已解决"
                ),
                el(
                  "button",
                  {
                    type: "button",
                    className: "t-btn",
                    onClick: () => {
                      solvingIds.delete(item.id);
                      ui.navigate("questions");
                    },
                  },
                  "取消"
                ),
              ]),
            ]);
          }

          return el("article", { className: "t-card t-q-card" }, [
            el("div", { className: "t-q-head" }, [
              el("div", { className: "t-q-meta" }, [
                renderChip(item.status, isSolved ? "accent" : "warm"),
                el("span", { className: "num" }, item.asked),
                renderLocalDot(isLocal),
              ]),
              !isSolved && !isSolving
                ? el(
                    "button",
                    {
                      type: "button",
                      className: "t-btn t-btn--sm",
                      onClick: () => {
                        solvingIds.add(item.id);
                        ui.navigate("questions");
                      },
                    },
                    "标为已解决"
                  )
                : null,
            ]),
            el("h3", { className: "t-q-title" }, item.q),
            isSolved && item.answer
              ? el("div", { className: "t-q-answer" }, item.answer)
              : null,
            item.source_url
              ? el("div", { className: "t-q-source" }, [renderExtLink(item.source_url, "参考来源")])
              : null,
            solveBox,
          ]);
        })
      )
    );

    return wrap;
  },
};
