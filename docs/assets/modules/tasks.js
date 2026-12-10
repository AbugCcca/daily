import { el, isUnavailable, renderChip, renderUnavailable } from "../components.js";
import {
  getHidePrivate,
  isTaskPrivate,
  t,
  toggleTaskPrivateOverride,
  translateStatus,
} from "../i18n.js";

function statusVariant(status) {
  if (status === "进行中") return "accent";
  if (status === "待讨论") return "warm";
  if (status === "完成") return "muted";
  return "default";
}

function splitTasks(items, hidePrivate) {
  const all = items || [];
  const visible = [];
  let hiddenCount = 0;
  for (const item of all) {
    const priv = isTaskPrivate(item);
    if (hidePrivate && priv) {
      hiddenCount += 1;
    } else {
      visible.push({ ...item, _isPrivate: priv });
    }
  }
  return { visible, hiddenCount };
}

export default {
  id: "tasks",
  no: "02",
  get title() {
    return t("mod_tasks");
  },
  slot: "grid",
  span: 2,

  summary(data) {
    if (isUnavailable(data)) return `${t("unavailablePrefix")}${data?.reason || ""}`;
    const hidePrivate = getHidePrivate();
    const { visible, hiddenCount } = splitTasks(data.items, hidePrivate);
    const active = visible.filter((item) => item.status === "进行中").length;
    const changed = visible.filter((item) => item.changed).length;
    if (hidePrivate && visible.length === 0 && hiddenCount > 0) {
      return t("privateHiddenNotice", hiddenCount);
    }
    const base = `${visible.length} (${active} ${t("statusInProgress")}${
      changed ? ` · ${changed} ${t("updatedDot")}` : ""
    })`;
    return hiddenCount > 0 ? `${base} · ${t("privateHiddenNotice", hiddenCount)}` : base;
  },

  renderCard(data, ctx = {}) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const hidePrivate = ctx.hidePrivate !== undefined ? ctx.hidePrivate : getHidePrivate();
    const { visible, hiddenCount } = splitTasks(data.items, hidePrivate);
    const wrap = el("div", { className: "m-tasks-card" });

    if (data.note && !(hidePrivate && data.note_private)) {
      wrap.appendChild(el("div", { className: "m-tasks-note" }, data.note));
    }

    if (hidePrivate && hiddenCount > 0) {
      wrap.appendChild(
        el("div", { className: "m-tasks-privacy-notice" }, t("privateHiddenNotice", hiddenCount))
      );
    }

    if (visible.length === 0) {
      wrap.appendChild(el("p", { className: "m-tasks-line" }, t("privateAllHidden")));
      return wrap;
    }

    const list = el(
      "div",
      { className: "m-tasks-list" },
      visible.map((item) =>
        el("div", { className: "m-tasks-row" }, [
          renderChip(translateStatus(item.status), statusVariant(item.status)),
          el("div", { className: "m-tasks-row-main" }, [
            el("div", { className: "m-tasks-name-row" }, [
              el("span", { className: "m-tasks-name" }, item.name),
              item._isPrivate ? renderChip(t("privateTag"), "warm") : null,
              item.changed
                ? el("span", { className: "m-tasks-changed" }, [
                    el("span", { className: "m-tasks-changed-dot", "aria-hidden": "true" }),
                    t("updatedDot"),
                  ])
                : null,
            ]),
            el("p", { className: "m-tasks-line" }, item.line),
          ]),
        ])
      )
    );

    wrap.appendChild(list);
    return wrap;
  },

  renderDetail(data, ctx = {}) {
    if (isUnavailable(data)) {
      return renderUnavailable(data);
    }

    const hidePrivate = ctx.hidePrivate !== undefined ? ctx.hidePrivate : getHidePrivate();
    const { visible, hiddenCount } = splitTasks(data.items, hidePrivate);
    const wrap = el("div", { className: "m-tasks-detail" });

    if (data.note && !(hidePrivate && data.note_private)) {
      wrap.appendChild(
        el("div", { className: "detail-section" }, [
          el("div", { className: "m-tasks-note" }, data.note),
        ])
      );
    }

    if (hidePrivate && hiddenCount > 0) {
      wrap.appendChild(
        el("div", { className: "detail-section" }, [
          el("div", { className: "m-tasks-privacy-notice" }, t("privateHiddenNotice", hiddenCount)),
        ])
      );
    }

    if (visible.length === 0) {
      wrap.appendChild(
        el("div", { className: "detail-section" }, [
          el("p", { className: "m-tasks-line" }, t("privateAllHidden")),
        ])
      );
      return wrap;
    }

    wrap.appendChild(
      el(
        "div",
        { className: "detail-section m-tasks-detail-list" },
        visible.map((item) =>
          el("article", { className: "m-tasks-block" }, [
            el("div", { className: "m-tasks-block-head" }, [
              el("div", { className: "m-tasks-name-row" }, [
                renderChip(translateStatus(item.status), statusVariant(item.status)),
                el("h3", { className: "m-tasks-name" }, item.name),
                item.project ? renderChip(item.project, "muted") : null,
                item._isPrivate ? renderChip(t("privateTag"), "warm") : null,
              ]),
              el("div", { className: "m-tasks-block-actions" }, [
                item.changed
                  ? el("span", { className: "m-tasks-changed" }, [
                      el("span", { className: "m-tasks-changed-dot", "aria-hidden": "true" }),
                      t("updatedDot"),
                    ])
                  : null,
                !hidePrivate
                  ? el(
                      "button",
                      {
                        type: "button",
                        className: "m-tasks-priv-btn",
                        onClick: () => {
                          toggleTaskPrivateOverride(item.id, item.private);
                          if (ctx.rerender) ctx.rerender();
                        },
                      },
                      item._isPrivate ? t("makePublic") : t("makePrivate")
                    )
                  : null,
              ]),
            ]),
            el("p", { className: "m-tasks-line" }, item.line),
            el("div", { className: "m-tasks-cols" }, [
              el("div", {}, [
                el("div", { className: "m-tasks-col-label" }, t("taskNow")),
                el("p", { className: "m-tasks-col-text" }, item.now || "—"),
              ]),
              el("div", {}, [
                el("div", { className: "m-tasks-col-label" }, t("taskDone")),
                el("p", { className: "m-tasks-col-text" }, item.done || "—"),
              ]),
              el("div", {}, [
                el("div", { className: "m-tasks-col-label" }, t("taskNext")),
                el("p", { className: "m-tasks-col-text" }, item.next || "—"),
              ]),
            ]),
          ])
        )
      )
    );

    return wrap;
  },
};
