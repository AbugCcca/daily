import {
  el,
  renderEmptyState,
  renderExtLink,
  renderLocalDot,
  renderProgressBar,
} from "../components.js";

const expandedCourseIds = new Set();

export default {
  id: "courses",
  title: "课程",

  summary(topic, ui) {
    const courses = topic.courses || [];
    let total = 0;
    let done = 0;
    courses.forEach((c) => {
      (c.lessons || []).forEach((l) => {
        total += 1;
        if (ui.isDone(l.id)) done += 1;
      });
    });
    return `${courses.length} 门课 · 已完成 ${done} / ${total} 讲`;
  },

  render(topic, ui) {
    const courses = topic.courses || [];
    if (courses.length === 0) {
      return renderEmptyState("暂无关联课程");
    }

    return el(
      "div",
      { className: "t-courses" },
      courses.map((course) => {
        const lessons = course.lessons || [];
        const doneCount = lessons.filter((l) => ui.isDone(l.id)).length;
        const nextLesson = lessons.find((l) => !ui.isDone(l.id));
        const isOpen = expandedCourseIds.has(course.id);

        const lessonList = isOpen
          ? el(
              "ul",
              { className: "t-checklist t-course-lessons" },
              lessons.map((lesson) => {
                const checked = ui.isDone(lesson.id);
                const inputId = `course-${lesson.id}`;
                return el(
                  "li",
                  { className: checked ? "t-check-item is-done" : "t-check-item" },
                  [
                    el("input", {
                      type: "checkbox",
                      id: inputId,
                      className: "t-checkbox",
                      checked,
                      onChange: () => ui.toggle(lesson.id),
                    }),
                    el("div", { className: "t-check-body" }, [
                      el("div", { className: "t-check-top" }, [
                        el("label", { for: inputId, className: "t-check-title" }, lesson.title),
                        renderLocalDot(ui.hasLocalChange(lesson.id)),
                        lesson.minutes
                          ? el("span", { className: "t-check-min num" }, `${lesson.minutes} 分钟`)
                          : null,
                        lesson.url ? renderExtLink(lesson.url, "前往") : null,
                      ]),
                    ]),
                  ]
                );
              })
            )
          : null;

        return el("article", { className: "t-card t-course-card" }, [
          el("div", { className: "t-course-head" }, [
            el("div", {}, [
              el("h2", { className: "t-course-title" }, course.title),
              el("div", { className: "t-course-provider" }, course.provider),
            ]),
            el("span", { className: "t-course-count num" }, `${doneCount} / ${lessons.length} 讲`),
          ]),
          renderProgressBar(doneCount, lessons.length),
          el("div", { className: "t-course-actions" }, [
            nextLesson
              ? el(
                  "a",
                  {
                    href: nextLesson.url || course.url,
                    target: "_blank",
                    rel: "noopener",
                    className: "t-btn t-btn--primary",
                  },
                  `继续：${nextLesson.title} ↗`
                )
              : el("span", { className: "chip chip--accent" }, "已全部学完"),
            el(
              "button",
              {
                type: "button",
                className: "t-btn",
                "aria-expanded": String(isOpen),
                onClick: () => {
                  if (expandedCourseIds.has(course.id)) {
                    expandedCourseIds.delete(course.id);
                  } else {
                    expandedCourseIds.add(course.id);
                  }
                  ui.navigate("courses");
                },
              },
              isOpen ? "收起逐讲" : `展开逐讲（${lessons.length}）`
            ),
          ]),
          lessonList,
        ]);
      })
    );
  },
};
