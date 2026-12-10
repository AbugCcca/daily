/**
 * 梅花易数 · 年月日时起卦（纯计算，不碰页面）
 *
 * 规则（《梅花易数》时间起卦法）：
 *   年 = 农历年地支序数（子 1 … 亥 12）
 *   月 = 农历月数，日 = 农历日数
 *   时 = 时辰地支序数（子时 23–1 点为 1 … 亥时 21–23 点为 12）
 *   上卦 = (年+月+日) ÷ 8 取余（余 0 作 8）
 *   下卦 = (年+月+日+时) ÷ 8 取余
 *   动爻 = (年+月+日+时) ÷ 6 取余（余 0 作 6）
 *   先天数：乾1 兑2 离3 震4 巽5 坎6 艮7 坤8
 *
 * 农历用浏览器自带的 Intl 中国历法换算，不需要额外的库。
 * 简化：23 点后的子时仍按当天农历日计算（不区分早子时、晚子时）。
 */

const STEMS = "甲乙丙丁戊己庚辛壬癸";
const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
const DAY_ZH = [
  "", "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十",
];
const MONTH_ZH = ["", "正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "冬", "腊"];
const POS_ZH = ["初", "二", "三", "四", "五", "上"];

// 五行生克
const SHENG = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const KE = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };

/** 公历时间 → 农历年月日 + 时辰 */
export function toLunar(date) {
  const parts = new Intl.DateTimeFormat("en-u-ca-chinese", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const get = (type) => (parts.find((p) => p.type === type) || {}).value || "";
  const year = Number(get("relatedYear") || get("year"));
  const monthRaw = get("month");
  const isLeap = /bis/i.test(monthRaw);
  const month = parseInt(monthRaw, 10);
  const day = parseInt(get("day"), 10);
  const yearIdx = (((year - 4) % 12) + 12) % 12; // 0 = 子
  const stemIdx = (((year - 4) % 10) + 10) % 10;
  const hourIdx = Math.floor((date.getHours() + 1) / 2) % 12; // 0 = 子时

  return {
    year,
    month,
    day,
    isLeap,
    yearNum: yearIdx + 1,
    hourNum: hourIdx + 1,
    ganzhi: STEMS[stemIdx] + BRANCHES[yearIdx],
    hourName: `${BRANCHES[hourIdx]}时`,
    label: `${STEMS[stemIdx]}${BRANCHES[yearIdx]}年 ${isLeap ? "闰" : ""}${MONTH_ZH[month]}月${DAY_ZH[day]} ${BRANCHES[hourIdx]}时`,
  };
}

function mod(n, m) {
  const r = n % m;
  return r === 0 ? m : r;
}

function findByLines(data, lines) {
  const key = lines.join("");
  return data.hexagrams.find((h) => h.lines.join("") === key);
}

function trigramByNum(data, num) {
  const entry = Object.entries(data.trigrams).find(([, v]) => v.num === num);
  return { name: entry[0], ...entry[1] };
}

function trigramOf(data, lines3) {
  const key = lines3.join("");
  const entry = Object.entries(data.trigrams).find(([, v]) => v.lines.join("") === key);
  return { name: entry[0], ...entry[1] };
}

/** 爻位名：初九、六二…… */
export function lineLabel(pos, yang) {
  const n = yang ? "九" : "六";
  if (pos === 1) return `初${n}`;
  if (pos === 6) return `上${n}`;
  return `${n}${POS_ZH[pos - 1]}`;
}

function tiyongRelation(tiEl, yongEl) {
  if (tiEl === yongEl) return "same";
  if (SHENG[yongEl] === tiEl) return "yong_sheng_ti";
  if (KE[tiEl] === yongEl) return "ti_ke_yong";
  if (SHENG[tiEl] === yongEl) return "ti_sheng_yong";
  return "yong_ke_ti";
}

/** 用某个时间起卦，返回本卦、互卦、变卦和体用 */
export function castAt(data, date) {
  const lunar = toLunar(date);
  const base = lunar.yearNum + lunar.month + lunar.day;
  const upperNum = mod(base, 8);
  const lowerNum = mod(base + lunar.hourNum, 8);
  const moving = mod(base + lunar.hourNum, 6);

  const upper = trigramByNum(data, upperNum);
  const lower = trigramByNum(data, lowerNum);
  const lines = [...lower.lines, ...upper.lines];
  const main = findByLines(data, lines);

  const changedLines = lines.slice();
  changedLines[moving - 1] = 1 - changedLines[moving - 1];
  const changed = findByLines(data, changedLines);

  const mutual = findByLines(data, [...lines.slice(1, 4), ...lines.slice(2, 5)]);

  // 动爻在下卦：下卦为「用」、上卦为「体」；反之亦然
  const yongIsLower = moving <= 3;
  const ti = yongIsLower ? upper : lower;
  const yong = yongIsLower ? lower : upper;
  const relation = tiyongRelation(ti.element, yong.element);

  return {
    castAt: date.toISOString(),
    lunar,
    numbers: { upper: upperNum, lower: lowerNum, moving, sum: base + lunar.hourNum },
    main,
    mutual,
    changed,
    moving,
    movingLabel: lineLabel(moving, lines[moving - 1] === 1),
    movingText: main.line_texts[moving - 1],
    ti: { ...ti, element: ti.element },
    yong: { ...yong, element: yong.element },
    changedLowerUpper: [trigramOf(data, changedLines.slice(0, 3)), trigramOf(data, changedLines.slice(3))],
    relation,
    relationText: data.tiyong[relation],
  };
}
