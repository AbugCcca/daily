import { getLang, setLang, t } from "./i18n.js";
import weeklyRegistry from "./weekly-modules/registry.js";

function renderWeeklyChrome() {
  const lang = getLang();
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";

  const backLink = document.getElementById("weekly-back-link");
  const titleEl = document.getElementById("weekly-title");
  const emptyTitle = document.getElementById("weekly-empty-title");
  const emptySub = document.getElementById("weekly-empty-sub");
  const langBtn = document.getElementById("weekly-lang-btn");

  if (backLink) backLink.textContent = t("weeklyBack");
  if (titleEl) titleEl.textContent = t("weeklyTitle");
  if (emptyTitle) emptyTitle.textContent = t("weeklyEmptyTitle");
  if (emptySub) emptySub.textContent = t("weeklyEmptySub");

  if (langBtn) {
    const isEn = lang === "en";
    langBtn.innerHTML = `<span class="${isEn ? "lang-muted" : "lang-active"}">中</span><span class="lang-sep" aria-hidden="true">/</span><span class="${isEn ? "lang-active" : "lang-muted"}">EN</span>`;
  }

  const listEl = document.getElementById("weekly-module-list");
  if (listEl && (!Array.isArray(weeklyRegistry) || weeklyRegistry.length === 0)) {
    const labels = t("weeklyPlaceholders");
    Array.from(listEl.children).forEach((btn, idx) => {
      if (labels[idx]) btn.textContent = labels[idx];
    });
  }
}

const langBtn = document.getElementById("weekly-lang-btn");
if (langBtn) {
  langBtn.addEventListener("click", () => {
    const next = getLang() === "en" ? "zh" : "en";
    setLang(next);
    renderWeeklyChrome();
  });
}

renderWeeklyChrome();

if (Array.isArray(weeklyRegistry) && weeklyRegistry.length > 0) {
  const listEl = document.getElementById("weekly-module-list");
  const mainEl = document.getElementById("weekly-main");
  if (listEl && mainEl) {
    listEl.replaceChildren();
    weeklyRegistry.forEach((mod, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "weekly-nav-item";
      btn.textContent = mod.title;
      btn.addEventListener("click", () => {
        mainEl.replaceChildren(mod.render ? mod.render() : document.createTextNode(mod.title));
      });
      listEl.appendChild(btn);
      if (idx === 0 && mod.render) {
        mainEl.replaceChildren(mod.render());
      }
    });
  }
}
