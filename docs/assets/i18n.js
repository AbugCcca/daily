const LANG_KEY = "cici_daily_lang";
const PRIVACY_KEY = "cici_daily_hide_private";
const PRIVATE_OVERRIDES_KEY = "cici_daily_private_tasks";

export function getLang() {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    return saved === "en" ? "en" : "zh";
  } catch {
    return "zh";
  }
}

export function setLang(lang) {
  const next = lang === "en" ? "en" : "zh";
  try {
    window.localStorage.setItem(LANG_KEY, next);
  } catch {
    // ignore storage errors
  }
  return next;
}

export function getHidePrivate() {
  try {
    return window.localStorage.getItem(PRIVACY_KEY) === "1";
  } catch {
    return false;
  }
}

export function setHidePrivate(flag) {
  try {
    window.localStorage.setItem(PRIVACY_KEY, flag ? "1" : "0");
  } catch {
    // ignore storage errors
  }
  return Boolean(flag);
}

export function getPrivateOverrides() {
  try {
    const raw = window.localStorage.getItem(PRIVATE_OVERRIDES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function toggleTaskPrivateOverride(taskId, defaultPrivate) {
  const map = getPrivateOverrides();
  const current = taskId in map ? Boolean(map[taskId]) : Boolean(defaultPrivate);
  map[taskId] = !current;
  try {
    window.localStorage.setItem(PRIVATE_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
  return map[taskId];
}

export function isTaskPrivate(item) {
  if (!item || !item.id) return Boolean(item && item.private);
  const map = getPrivateOverrides();
  if (item.id in map) return Boolean(map[item.id]);
  return Boolean(item.private);
}

const STRINGS = {
  zh: {
    brand: "奉曰笏",
    issue: (n) => `第 ${n} 期`,
    sample: "示例数据",
    prevDay: "前一天",
    nextDay: "后一天",
    noOlder: "没有更早的一期",
    noNewer: "已是最新一期",
    greetingWeekday: "早安，今天的晨间简报已备好",
    greetingSunday: "周日早安，给思路留一点留白",
    modeDaily: "日报",
    modeWeekly: "周报",
    modeTopic: "专题",
    modeKindle: "Kindle PDF",
    modeKindleTip: "Kindle PDF 导出将在后续版本提供",
    hidePrivate: "演示模式",
    privateHidden: "演示中",
    hidePrivateAria: "演示模式：在屏幕上收起标记为「演示时隐藏」的内容（数据文件本身仍是公开的）",
    langToggleLabel: "中 / EN",
    langToggleAria: "一键切换中英文",
    sundayBannerText: "今天是周日 · 适合整理本周研究进展与下周计划",
    sundayBannerCta: "打开周报工作台 →",
    weeklyLinkMobile: "周报工作台",
    topicLinkMobile: "专题",
    detailMore: "详情 →",
    backOverview: "← 返回总览",
    collapse: "收起",
    unavailablePrefix: "今天没拿到数据：",
    unavailableFallback: "数据源暂未返回结果",
    loadingDay: (d) => `正在加载 ${d} 简报…`,
    loadingInit: "正在展开今日简报…",
    // 模块标题
    mod_weather: "今日天气",
    mod_fortune: "每日运势",
    mod_fx: "美元 / 人民币",
    mod_tasks: "推进中的任务",
    mod_frontier: "前沿报告与动态",
    mod_talks: "讲座与公开课",
    mod_gaps: "需要补的知识",
    mod_cheer: "给你的一句话",
    mod_keywords: "关键词",
    mod_papers: "论文",
    mod_topic: "专题",
    // 天气
    feelsLike: (c, f) => `体感 ${c}°C（${f}°F）`,
    todayHighLow: "今日高 / 低",
    precipLabel: "降水概率 / 降水量",
    sunLabel: "日出 / 日落",
    hourlyTitle: "逐时温度与降水趋势",
    forecastAt: (t) => `${t} 的预报`,
    forecastFallback: "预报数据",
    // 塔罗
    upright: "正位",
    reversed: "逆位",
    todayAdviceLabel: "今日提示",
    fortuneDisclaimer: (name) => `仅供娱乐 · 牌组：${name}`,
    tarotBackAlt: "塔罗牌背面",
    // 汇率
    fxSevenDay: "7日",
    fxFixRate: "中间价",
    fxFixClosed: "中间价休市",
    fxSpot30d: "即期（30日）",
    fxSpotFull: "即期汇率",
    fxFixFull: "央行中间价",
    fxAnalysis: "走势分析",
    fxForYou: "对你意味着什么",
    fxDrivers: "主要驱动因素",
    fxSource: "来源",
    fxForecasts: "机构预测参考",
    fxColOrg: "机构",
    fxColTarget: "目标",
    fxColHorizon: "期限",
    fxColPublished: "发布日期",
    fxColSource: "来源",
    fxReport: "研报",
    // 任务
    statusInProgress: "进行中",
    statusQueued: "排队",
    statusDiscuss: "待讨论",
    statusDone: "完成",
    updatedDot: "有更新",
    privateTag: "演示时隐藏",
    makePrivate: "设为私密",
    makePublic: "取消私密",
    privateHiddenNotice: (n) => `演示模式：${n} 项任务已在屏幕上收起（仓库里的数据仍公开）`,
    privateAllHidden: "演示模式：所有任务都已在屏幕上收起。",
    taskNow: "现在",
    taskDone: "已完成",
    taskNext: "下一步",
    // 前沿 & 讲座 & 补缺
    viewOriginal: "查看原文",
    whyWorthIt: "为什么值得看：",
    openResource: "打开资源",
    whyRecommend: "推荐原因：",
    refMaterial: "参考资料",
    gapForPrefix: "为了：",
    gapForDetail: "为了什么：",
    gapWhyDetail: "为什么补：",
    gapHowDetail: "怎么补：",
    whenNow: "现在",
    whenNextMonth: "下个月",
    whenLater: "以后",
    // 关键词
    weightLabel: (w) => `权重 ${w}`,
    noMeaning: "暂无释义",
    // 论文
    deepRead: "精读",
    dayProgress: (d, t) => `第 ${d} / ${t} 天`,
    todayPlanPrefix: "今日计划：",
    lastSilkLabel: "上次的丝",
    openPdf: "打开 PDF ↗",
    openPaperPage: "打开论文页 ↗",
    nonOpenAccess: "非开放获取",
    noDeepToday: "今天没有精读，去队列里挑一篇",
    skimListTitle: (n) => `跳读清单（${n}）`,
    skimListHeading: "跳读清单",
    pdfShort: "PDF",
    paperPageShort: "论文页",
    absPage: "摘要页",
    whyChooseIt: "为什么选它：",
    questionsTitle: "带着问题去读",
    whySkimIt: "为什么值得扫一眼：",
    // 周报骨架
    weeklyBack: "← 回到日报",
    weeklyTitle: "周报工作台",
    weeklyEmptyTitle: "周报工作台 · 设计中",
    weeklyEmptySub: "周日的日报会带你来这里",
    weeklyPlaceholders: ["本周回顾", "任务看板", "论文与讲座", "下周规划", "给这一周的话"],
  },
  en: {
    brand: "Cici Daily",
    issue: (n) => `Issue #${n}`,
    sample: "Sample",
    prevDay: "Previous day",
    nextDay: "Next day",
    noOlder: "No earlier issue",
    noNewer: "Latest issue",
    greetingWeekday: "Good morning, your research brief is ready",
    greetingSunday: "Sunday morning, leave room to step back and reflect",
    modeDaily: "Daily",
    modeWeekly: "Weekly",
    modeTopic: "Topics",
    modeKindle: "Kindle PDF",
    modeKindleTip: "Kindle PDF export will arrive in a future release",
    hidePrivate: "Demo mode",
    privateHidden: "Demo on",
    hidePrivateAria: "Demo mode: collapse items marked hide-in-demo on screen (the data files are still public)",
    langToggleLabel: "中文 / EN",
    langToggleAria: "Switch between Chinese and English",
    sundayBannerText: "It's Sunday · Review this week's research and plan ahead",
    sundayBannerCta: "Open Weekly Workbench →",
    weeklyLinkMobile: "Weekly",
    topicLinkMobile: "Topics",
    detailMore: "Details →",
    backOverview: "← Overview",
    collapse: "Close",
    unavailablePrefix: "Data unavailable today: ",
    unavailableFallback: "Source did not return data",
    loadingDay: (d) => `Loading ${d} brief…`,
    loadingInit: "Opening today's brief…",
    // Module titles
    mod_weather: "Weather",
    mod_fortune: "Daily Fortune",
    mod_fx: "USD / CNY",
    mod_tasks: "Active Tasks",
    mod_frontier: "Frontier & Reports",
    mod_talks: "Talks & Courses",
    mod_gaps: "Knowledge Gaps",
    mod_cheer: "Note for Today",
    mod_keywords: "Keywords",
    mod_papers: "Papers",
    mod_topic: "Topics",
    // Weather
    feelsLike: (c, f) => `Feels like ${c}°C (${f}°F)`,
    todayHighLow: "High / Low",
    precipLabel: "Precip Prob / Amount",
    sunLabel: "Sunrise / Sunset",
    hourlyTitle: "Hourly Temperature & Rain",
    forecastAt: (t) => `Forecast at ${t}`,
    forecastFallback: "Forecast data",
    // Fortune
    upright: "Upright",
    reversed: "Reversed",
    todayAdviceLabel: "Today's Advice",
    fortuneDisclaimer: (name) => `For reflection only · Deck: ${name}`,
    tarotBackAlt: "Tarot card back",
    // FX
    fxSevenDay: "7d",
    fxFixRate: "Midpoint Fix",
    fxFixClosed: "Fix closed",
    fxSpot30d: "Spot (30d)",
    fxSpotFull: "Spot Rate",
    fxFixFull: "PBOC Fix",
    fxAnalysis: "Market Analysis",
    fxForYou: "What It Means for You",
    fxDrivers: "Key Drivers",
    fxSource: "Source",
    fxForecasts: "Institutional Forecasts",
    fxColOrg: "Institution",
    fxColTarget: "Target",
    fxColHorizon: "Horizon",
    fxColPublished: "Published",
    fxColSource: "Link",
    fxReport: "Note",
    // Tasks
    statusInProgress: "In Progress",
    statusQueued: "Queued",
    statusDiscuss: "To Discuss",
    statusDone: "Done",
    updatedDot: "Updated",
    privateTag: "Hidden in demo",
    makePrivate: "Mark Private",
    makePublic: "Make Public",
    privateHiddenNotice: (n) => `Demo mode: ${n} task${n > 1 ? "s" : ""} collapsed on screen (repo data is still public)`,
    privateAllHidden: "Demo mode: all tasks are collapsed on screen.",
    taskNow: "Now",
    taskDone: "Completed",
    taskNext: "Next",
    // Frontier & Talks & Gaps
    viewOriginal: "Source",
    whyWorthIt: "Why it matters: ",
    openResource: "Open",
    whyRecommend: "Why watch: ",
    refMaterial: "Reference",
    gapForPrefix: "For: ",
    gapForDetail: "Purpose: ",
    gapWhyDetail: "Why fill it: ",
    gapHowDetail: "How to learn: ",
    whenNow: "Now",
    whenNextMonth: "Next Month",
    whenLater: "Later",
    // Keywords
    weightLabel: (w) => `Weight ${w}`,
    noMeaning: "No note yet",
    // Papers
    deepRead: "Deep Read",
    dayProgress: (d, t) => `Day ${d} / ${t}`,
    todayPlanPrefix: "Today's plan: ",
    lastSilkLabel: "Previous Thread",
    openPdf: "Open PDF ↗",
    openPaperPage: "Paper Page ↗",
    nonOpenAccess: "Closed Access",
    noDeepToday: "No deep read today — pick one from the queue",
    skimListTitle: (n) => `Skim Queue (${n})`,
    skimListHeading: "Skim Queue",
    pdfShort: "PDF",
    paperPageShort: "Page",
    absPage: "Abstract",
    whyChooseIt: "Why selected: ",
    questionsTitle: "Questions to Read With",
    whySkimIt: "Why skim it: ",
    // Weekly skeleton
    weeklyBack: "← Back to Daily",
    weeklyTitle: "Weekly Workbench",
    weeklyEmptyTitle: "Weekly Workbench · In Design",
    weeklyEmptySub: "Sunday's daily brief brings you here",
    weeklyPlaceholders: ["Week in Review", "Task Board", "Papers & Talks", "Next Week Plan", "Weekly Note"],
  },
};

export function t(key, ...args) {
  const lang = getLang();
  const dict = STRINGS[lang] || STRINGS.zh;
  const val = dict[key] !== undefined ? dict[key] : STRINGS.zh[key];
  if (typeof val === "function") return val(...args);
  return val;
}

export function translateStatus(status) {
  if (getLang() !== "en") return status;
  return (
    {
      进行中: STRINGS.en.statusInProgress,
      排队: STRINGS.en.statusQueued,
      待讨论: STRINGS.en.statusDiscuss,
      完成: STRINGS.en.statusDone,
    }[status] || status
  );
}

export function translateWhen(when) {
  if (getLang() !== "en") return when;
  return (
    {
      现在: STRINGS.en.whenNow,
      下个月: STRINGS.en.whenNextMonth,
      以后: STRINGS.en.whenLater,
    }[when] || when
  );
}

export function translateTalkKind(kind) {
  if (getLang() !== "en") return kind;
  return (
    {
      视频: "Video",
      公开课: "Course",
      演讲: "Talk",
      播客: "Podcast",
    }[kind] || kind
  );
}

/**
 * 若当前语言为 en 且每日数据包含 `daily.en` 翻译块，则合并覆盖各模块的可读文案。
 * 保持 `status: "unavailable"` 不被覆盖。
 */
export function resolveLocalizedDaily(daily, lang) {
  if (!daily || lang !== "en" || !daily.en) return daily;
  const en = daily.en;
  const out = { ...daily };

  for (const key of [
    "weather",
    "fortune",
    "fx",
    "tasks",
    "frontier",
    "talks",
    "gaps",
    "cheer",
    "keywords",
    "papers",
  ]) {
    if (!daily[key] || daily[key].status === "unavailable" || !en[key]) continue;
    if (key === "weather") {
      out.weather = {
        ...daily.weather,
        ...en.weather,
        current: daily.weather.current
          ? { ...daily.weather.current, ...(en.weather.current || {}) }
          : undefined,
        today: { ...daily.weather.today, ...(en.weather.today || {}) },
      };
    } else if (key === "fortune") {
      out.fortune = { ...daily.fortune, ...en.fortune };
    } else if (key === "fx") {
      out.fx = {
        ...daily.fx,
        ...en.fx,
        latest: { ...daily.fx.latest, ...(en.fx.latest || {}) },
      };
    } else if (key === "papers") {
      out.papers = {
        ...daily.papers,
        ...en.papers,
        deep:
          daily.papers.deep && en.papers.deep
            ? { ...daily.papers.deep, ...en.papers.deep }
            : daily.papers.deep,
      };
    } else {
      out[key] = { ...daily[key], ...en[key] };
    }
  }
  return out;
}
