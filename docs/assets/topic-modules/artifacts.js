import {
  el,
  renderEmptyState,
  renderExtLink,
  renderKindIcon,
  renderLocalDot,
} from "../components.js";
import { getTopicToday } from "../topic-state.js";

const STATUS_CYCLE = ["未开始", "进行中", "完成"];
const expandedArtifacts = new Set();
const editingArtifacts = new Set();

function nextStatus(cur) {
  const idx = STATUS_CYCLE.indexOf(cur || "未开始");
  return STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
}

function statusChipClass(st) {
  if (st === "完成") return "chip chip--accent";
  if (st === "进行中") return "chip chip--warm";
  return "chip chip--muted";
}

export default {
  id: "artifacts",
  title: "产出",

  summary(topic, ui) {
    const list = topic.artifacts || [];
    const done = list.filter((a) => {
      const over = ui.getState(`artifact:${a.id}`);
      return (over && over.status ? over.status : a.status) === "完成";
    }).length;
    return `共 ${list.length} 项产出 · 已完成 ${done} 项`;
  },

  render(topic, ui) {
    const artifacts = topic.artifacts || [];
    if (artifacts.length === 0) {
      return renderEmptyState("暂无产出物清单");
    }

    const todayStr = getTopicToday(topic);
    const wrap = el("div", { className: "t-artifacts" });

    (topic.phases || []).forEach((phase, pIdx) => {
      const phaseArts = artifacts.filter((a) => a.phase_id === phase.id);
      if (phaseArts.length === 0) return;

      const phaseSection = el("section", { className: "t-art-phase" }, [
        el("div", { className: "t-plan-phase-head" }, [
          el("span", { className: `phase-pill phase-${pIdx + 1}` }, `阶段 ${pIdx + 1}`),
          el("h2", { className: "t-res-group-title" }, phase.title),
        ]),
        el(
          "div",
          { className: "t-art-grid" },
          phaseArts.map((rawArt) => {
            const over = ui.getState(`artifact:${rawArt.id}`) || {};
            const art = { ...rawArt, ...over };
            const hasChange = ui.hasLocalChange(`artifact:${rawArt.id}`);
            const isOpen = expandedArtifacts.has(rawArt.id);
            const isEditing = editingArtifacts.has(rawArt.id);

            const head = el("div", { className: "t-art-head" }, [
              el("div", { className: "t-art-title-row" }, [
                renderKindIcon(art.kind),
                el("h3", { className: "t-art-title" }, art.title),
                renderLocalDot(hasChange),
              ]),
              el(
                "button",
                {
                  type: "button",
                  className: statusChipClass(art.status) + " t-state-cycle-btn",
                  title: "点击切换产出状态",
                  onClick: () => {
                    ui.setState(`artifact:${rawArt.id}`, {
                      ...over,
                      status: nextStatus(art.status),
                    });
                  },
                },
                art.status
              ),
            ]);

            let body = null;

            if (art.kind === "文本") {
              const hasVersions = Array.isArray(art.versions);
              const latestVersion =
                hasVersions && art.versions.length > 0
                  ? art.versions[art.versions.length - 1].content
                  : "";
              const currentText = art.content !== undefined ? art.content : latestVersion;

              const toggleBtn = el(
                "button",
                {
                  type: "button",
                  className: "t-btn",
                  "aria-expanded": String(isOpen),
                  onClick: () => {
                    if (expandedArtifacts.has(rawArt.id)) {
                      expandedArtifacts.delete(rawArt.id);
                      editingArtifacts.delete(rawArt.id);
                    } else {
                      expandedArtifacts.add(rawArt.id);
                    }
                    ui.navigate("artifacts");
                  },
                },
                isOpen ? "收起内容" : "展开查看 / 编辑"
              );

              if (isOpen) {
                let textBody;
                if (isEditing) {
                  const textarea = el("textarea", {
                    className: "t-textarea",
                    rows: "6",
                  });
                  textarea.value = currentText || "";

                  const saveBtn = el(
                    "button",
                    {
                      type: "button",
                      className: "t-btn t-btn--primary",
                      onClick: () => {
                        editingArtifacts.delete(rawArt.id);
                        ui.setState(`artifact:${rawArt.id}`, {
                          ...over,
                          content: textarea.value,
                        });
                      },
                    },
                    "保存"
                  );

                  const saveVerBtn = hasVersions
                    ? el(
                        "button",
                        {
                          type: "button",
                          className: "t-btn",
                          onClick: () => {
                            const nextVersions = [
                              ...(art.versions || []),
                              { date: todayStr, content: textarea.value },
                            ];
                            editingArtifacts.delete(rawArt.id);
                            ui.setState(`artifact:${rawArt.id}`, {
                              ...over,
                              content: textarea.value,
                              versions: nextVersions,
                            });
                          },
                        },
                        "另存为新版本"
                      )
                    : null;

                  const cancelBtn = el(
                    "button",
                    {
                      type: "button",
                      className: "t-btn",
                      onClick: () => {
                        editingArtifacts.delete(rawArt.id);
                        ui.navigate("artifacts");
                      },
                    },
                    "取消"
                  );

                  textBody = el("div", { className: "t-art-editor" }, [
                    textarea,
                    el("div", { className: "t-art-actions" }, [saveBtn, saveVerBtn, cancelBtn]),
                  ]);
                } else {
                  textBody = el("div", { className: "t-art-text-view" }, [
                    currentText
                      ? el("pre", { className: "t-art-pre" }, currentText)
                      : renderEmptyState("还没有写内容"),
                    el("div", { className: "t-art-actions" }, [
                      el(
                        "button",
                        {
                          type: "button",
                          className: "t-btn",
                          onClick: () => {
                            editingArtifacts.add(rawArt.id);
                            ui.navigate("artifacts");
                          },
                        },
                        "编辑"
                      ),
                    ]),
                    hasVersions
                      ? el("div", { className: "t-art-versions" }, [
                          el("div", { className: "t-phase-cp-label" }, `历史版本（${art.versions.length}）`),
                          art.versions.length === 0
                            ? renderEmptyState("暂无保存的版本")
                            : el(
                                "ul",
                                { className: "t-version-list" },
                                art.versions.map((v, vIdx) =>
                                  el("li", { className: "t-version-item" }, [
                                    el("span", { className: "num" }, `v${vIdx + 1} · ${v.date}`),
                                    el("p", { className: "t-version-preview" }, v.content),
                                  ])
                                )
                              ),
                        ])
                      : null,
                  ]);
                }
                body = el("div", { className: "t-art-body" }, [toggleBtn, textBody]);
              } else {
                body = el("div", { className: "t-art-body" }, [toggleBtn]);
              }
            } else {
              // 音频 / 链接 / 图片
              const editingUrl = editingArtifacts.has(rawArt.id);
              if (!art.url || editingUrl) {
                const urlInput = el("input", {
                  type: "url",
                  className: "t-input",
                  placeholder: "贴上链接（https://...）",
                  value: art.url || "",
                });
                body = el("div", { className: "t-art-url-form" }, [
                  urlInput,
                  el(
                    "button",
                    {
                      type: "button",
                      className: "t-btn t-btn--primary",
                      onClick: () => {
                        const val = urlInput.value.trim();
                        editingArtifacts.delete(rawArt.id);
                        ui.setState(`artifact:${rawArt.id}`, {
                          ...over,
                          url: val || null,
                        });
                      },
                    },
                    "保存"
                  ),
                  editingUrl
                    ? el(
                        "button",
                        {
                          type: "button",
                          className: "t-btn",
                          onClick: () => {
                            editingArtifacts.delete(rawArt.id);
                            ui.navigate("artifacts");
                          },
                        },
                        "取消"
                      )
                    : null,
                ]);
              } else {
                const mediaNodes = [
                  renderExtLink(art.url, "打开链接"),
                  el(
                    "button",
                    {
                      type: "button",
                      className: "t-btn t-btn--sm",
                      onClick: () => {
                        editingArtifacts.add(rawArt.id);
                        ui.navigate("artifacts");
                      },
                    },
                    "改链接"
                  ),
                ];

                body = el("div", { className: "t-art-media" }, [
                  el("div", { className: "t-art-actions" }, mediaNodes),
                  art.kind === "音频"
                    ? el("audio", { controls: true, src: art.url, className: "t-audio-player" })
                    : null,
                  art.kind === "图片"
                    ? el("img", { src: art.url, alt: art.title, className: "t-art-thumb" })
                    : null,
                ]);
              }
            }

            return el("article", { className: "t-card t-art-card" }, [head, body]);
          })
        ),
      ]);
      wrap.appendChild(phaseSection);
    });

    return wrap;
  },
};
