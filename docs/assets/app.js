// Fengyue Daily · 日报页面
// 流程：读 ./data/index.json → 按 ?date= 或 latest 读 ./data/daily/<日期>.json → 渲染 8 个模块
// 大屏：便当格卡片；点卡片 → #模块 进入详情（浏览器返回键回到总览）
// 手机（<760px）：单列列表，点一下原地展开，一次只展开一个

const MOBILE = window.matchMedia('(max-width: 759px)');

const MODULES = [
  { id: 'fx',       no: '01', tab: '汇率',   title: '美元 / 人民币' },
  { id: 'tasks',    no: '02', tab: '任务',   title: '推进中的任务' },
  { id: 'frontier', no: '03', tab: '前沿',   title: '前沿报告与动态' },
  { id: 'talks',    no: '04', tab: '讲座',   title: '讲座与公开课' },
  { id: 'gaps',     no: '05', tab: '补课',   title: '需要补的知识' },
  { id: 'cheer',    no: '06', tab: '鼓励',   title: '给你的一句话' },
  { id: 'keywords', no: '07', tab: '关键词', title: '今日关键词' },
  { id: 'papers',   no: '08', tab: '论文',   title: '论文 · 精读与跳读' },
];
const BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m]));
// 网格里的摆放顺序：宽卡（两列）后面跟一张窄卡，凑满一行
const GRID_ORDER = ['fx', 'cheer', 'tasks', 'keywords', 'papers', 'frontier', 'talks', 'gaps'];
const WIDE = new Set(['fx', 'tasks', 'papers']);
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const state = { index: null, date: null, data: null, open: null };

// ---------- 小工具 ----------
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const okUrl = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : null);
const ext = (u, label, cls = '') => (okUrl(u) ? `<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">${label}</a>` : '');
const isDown = (m) => !m || m.status === 'unavailable';
const reason = (m) => esc(m?.reason || '数据缺失');
const unavailable = (m) => `<p class="unavail">今天没拿到数据：${reason(m)}</p>`;
const fmt = (n, d = 2) => (typeof n === 'number' ? n.toFixed(d) : '—');
const mmdd = (s) => (s ? s.slice(5).replace('-', '/') : '');

function zhDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y} 年 ${m} 月 ${d} 日 · ${wd}`;
}

// ---------- 折线图（内联 SVG，即期实线 + 中间价虚线；null 处断开） ----------
function lineChart(series, { w = 560, h = 160, axes = false, label = '' } = {}) {
  const pts = (series || []).filter((p) => p && p.date);
  const vals = pts.flatMap((p) => [p.spot, p.fix]).filter((v) => typeof v === 'number');
  if (pts.length < 2 || !vals.length) return '';
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo || 0.01) * 0.15;
  lo -= pad; hi += pad;
  const L = axes ? 44 : 8, R = 8, T = 12, B = axes ? 26 : 10;
  const x = (i) => L + (i * (w - L - R)) / (pts.length - 1);
  const y = (v) => T + ((hi - v) * (h - T - B)) / (hi - lo);
  const segs = (key) => {
    const out = []; let cur = [];
    pts.forEach((p, i) => {
      if (typeof p[key] === 'number') cur.push(`${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`);
      else if (cur.length) { out.push(cur); cur = []; }
    });
    if (cur.length) out.push(cur);
    return out;
  };
  const poly = (key, attrs) => segs(key).map((s) => (s.length === 1
    ? `<circle cx="${s[0].split(',')[0]}" cy="${s[0].split(',')[1]}" r="2" ${attrs.dot}/>`
    : `<polyline points="${s.join(' ')}" fill="none" ${attrs.line}/>`)).join('');
  let grid = '';
  const ticks = [lo + pad, (lo + hi) / 2, hi - pad];
  ticks.forEach((t) => {
    grid += `<line x1="${L}" x2="${w - R}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" stroke="var(--line-soft)" stroke-width="1"/>`;
    if (axes) grid += `<text x="${L - 6}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="var(--muted)" class="num">${t.toFixed(3)}</text>`;
  });
  if (axes) {
    [0, Math.floor((pts.length - 1) / 2), pts.length - 1].forEach((i) => {
      grid += `<text x="${x(i).toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="12" fill="var(--muted)" class="num">${mmdd(pts[i].date)}</text>`;
    });
  }
  const last = [...pts].reverse().find((p) => typeof p.spot === 'number');
  const li = pts.lastIndexOf(last);
  const dot = last ? `<circle cx="${x(li).toFixed(1)}" cy="${y(last.spot).toFixed(1)}" r="4.5" fill="var(--accent)"/>` : '';
  return `<svg viewBox="0 0 ${w} ${h}" class="${axes ? 'chart' : 'spark'}" ${axes ? 'style="width:100%;height:auto"' : ''} role="img" aria-label="${esc(label)}"${axes ? '' : ' preserveAspectRatio="none"'}>
    ${grid}
    ${poly('fix', { line: 'stroke="var(--warm)" stroke-width="2" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"', dot: 'fill="var(--warm)"' })}
    ${poly('spot', { line: 'stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"', dot: 'fill="var(--accent)"' })}
    ${dot}
  </svg>`;
}

// ---------- 每个模块：card（卡片内容）、line（手机一句话）、detail（详情） ----------
const R = {};

R.fx = {
  more: '走势 · 预测 · 分析 →',
  line: (m) => `${fmt(m.latest?.spot)} · ${esc(m.summary)}`,
  card(m) {
    const l = m.latest || {};
    const ch = l.change_7d;
    const chTxt = typeof ch === 'number' ? `7 日 ${ch > 0 ? '+' : ''}${ch.toFixed(4)}` : '';
    return `<div class="fx-top">
        <div class="fx-big">
          <span class="v num">${fmt(l.spot)}</span>
          <span class="sub">USD/CNY 即期 · ${esc(mmdd(l.date))} · ${esc(l.source)}</span>
          ${chTxt ? `<span class="tag num">${esc(chTxt)}</span>` : ''}
        </div>
        ${lineChart(m.series, { label: `近 ${m.series?.length || 0} 个交易日即期与中间价走势` })}
      </div>
      <p class="lead">${esc(m.summary)}</p>`;
  },
  detail(m) {
    const l = m.latest || {};
    const spots = (m.series || []).map((p) => p.spot).filter((v) => typeof v === 'number');
    const hi = spots.length ? Math.max(...spots) : null, lo = spots.length ? Math.min(...spots) : null;
    const drivers = (m.drivers || []).map((d) => `<div class="driver">
        <span class="${d.direction === 'up' ? 'd-up' : 'd-down'}">${d.direction === 'up' ? '↑' : '↓'} ${esc(d.title)}</span>
        <p>${esc(d.detail)}</p>${ext(d.source_url, '来源 →', 'small-link')}</div>`).join('');
    const fcs = (m.forecasts || []).map((f) => `<li><span>${okUrl(f.source_url) ? ext(f.source_url, esc(f.org)) : esc(f.org)} · ${esc(f.horizon)}${f.published ? ` <span class="muted">（${esc(mmdd(f.published))} 发布）</span>` : ''}</span><span class="tgt num">${esc(f.target)}</span></li>`).join('');
    return `<div class="panels">
      <section class="panel full">
        <div class="card-head"><h2>美元兑人民币 · 近 ${m.series?.length || 0} 个交易日</h2>
          <div class="legend"><span><i class="l-spot"></i>即期</span><span><i class="l-fix"></i>央行中间价</span></div></div>
        ${lineChart(m.series, { w: MOBILE.matches ? 360 : 640, h: MOBILE.matches ? 200 : 220, axes: true, label: '即期与中间价走势图' })}
        <div class="tiles">
          <div class="tile"><span class="k">${esc(mmdd(l.date))} 即期</span><span class="v num">${fmt(l.spot, 4)}</span></div>
          <div class="tile warm"><span class="k">${esc(mmdd(l.date))} 中间价</span><span class="v num">${fmt(l.fix, 4)}</span></div>
          <div class="tile"><span class="k">7 日变化</span><span class="v num">${typeof l.change_7d === 'number' ? (l.change_7d > 0 ? '+' : '') + l.change_7d.toFixed(4) : '—'}</span></div>
          <div class="tile"><span class="k">区间高 / 低</span><span class="v num">${fmt(hi)} / ${fmt(lo)}</span></div>
        </div>
        <p class="meta">数据：${esc(l.source)}，截至 ${esc(l.date)}。只是信息整理，不构成换汇建议。</p>
      </section>
      <section class="panel"><h2>这周为什么这样走</h2><p>${esc(m.analysis)}</p>
        ${m.for_you ? `<div class="why-box"><strong>对你意味着：</strong>${esc(m.for_you)}</div>` : ''}</section>
      <section class="panel"><h2>机构怎么看</h2><ul class="fc">${fcs || '<li class="muted">暂无</li>'}</ul></section>
      <section class="panel full"><h2>推着它走的力量</h2><div class="drivers">${drivers}</div>
        <p class="meta">↑ 推高 USD/CNY（美元更贵）· ↓ 压低 USD/CNY（人民币更贵）</p></section>
    </div>`;
  },
};

const chip = (s) => `<span class="chip s-${esc(s)}">${esc(s)}</span>`;
R.tasks = {
  more: '每项细节 →',
  line: (m) => {
    const items = m.items || [];
    const going = items.filter((t) => t.status === '进行中');
    return `${going.length} 项进行中${going[0] ? '：' + esc(going.map((t) => t.name).join('；')) : ''}`;
  },
  card(m) {
    const rows = (m.items || []).map((t) => `<div class="task-row">
      <span class="name">${esc(t.name)}${t.changed ? '<span class="new-dot">有更新</span>' : ''}</span>${chip(t.status)}<span class="line">${esc(t.line)}</span></div>`).join('');
    return `${m.note ? `<p class="note">${esc(m.note)}</p>` : ''}<div class="task-rows">${rows || '<p class="muted">没有任务</p>'}</div>`;
  },
  detail(m) {
    const tile = (k, v) => `<div class="tile"><span class="k">${k}</span><span class="v">${esc(v || '—')}</span></div>`;
    const rows = (m.items || []).map((t, i) => `<details class="task-d"${i === 0 ? ' open' : ''}>
      <summary><span class="strong">${esc(t.name)}${t.changed ? '<span class="new-dot">有更新</span>' : ''}</span>${chip(t.status)}<span class="line">${esc(t.line)}</span><span class="caret" aria-hidden="true"></span></summary>
      <div class="tiles">${tile('当前在做', t.now)}${tile('验收标准', t.done)}${tile('下一步 / 依赖', t.next)}</div>
      ${t.project ? `<p class="meta" style="padding-bottom:16px">项目：${esc(t.project)}</p>` : ''}</details>`).join('');
    return `<div class="panels"><section class="panel full">
      <h2>推进中的任务 · 点一行看细节</h2>
      ${m.note ? `<p class="note">${esc(m.note)}</p>` : ''}
      <div>${rows}</div>
      <p class="meta">来自 state/tasks.yaml，你手动维护，日报只读不猜。</p>
    </section></div>`;
  },
};

R.frontier = {
  more: (m) => `${m.items?.length || 0} 条 →`,
  line: (m) => esc(m.items?.[0]?.title || ''),
  card: (m) => `<ul class="list">${(m.items || []).slice(0, 3).map((n) => `<li><span class="strong">${esc(n.title)}</span><span class="muted">${esc([n.direction, n.source].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul>`,
  detail: (m) => `<div class="panels">${(m.items || []).map((n) => `<article class="panel">
      <span class="meta">${esc([n.source, n.date, n.direction].filter(Boolean).join(' · '))}</span>
      <h3>${esc(n.title)}</h3><p>${esc(n.gist)}</p>
      <div class="why-box"><strong>和你的关系：</strong>${esc(n.why)}</div>
      ${ext(n.url, '读原文 →', 'small-link')}</article>`).join('')}</div>`,
};

R.talks = {
  more: (m) => `${m.items?.length || 0} 个 →`,
  line: (m) => (m.items || []).map((k) => esc(k.kind)).join(' · ') + (m.items?.[0] ? `：${esc(m.items[0].title)}` : ''),
  card: (m) => `<ul class="list">${(m.items || []).slice(0, 3).map((k) => `<li><span class="strong">${esc(k.title)}</span><span class="muted">${esc([k.kind, k.length].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul>`,
  detail: (m) => `<div class="panels">${(m.items || []).map((k) => `<article class="panel">
      <div class="kind"><span class="k1">${esc(k.kind)}</span>${k.length ? `<span class="k2">${esc(k.length)}</span>` : ''}</div>
      <h3>${esc(k.title)}</h3><p>${esc(k.desc)}</p>
      <div class="why-box warm"><strong>为什么推荐：</strong>${esc(k.why)}</div>
      <div class="btn-row">${ext(k.url, '去看 →', 'btn')}</div></article>`).join('')}</div>`,
};

const whenCls = (w) => (w === '现在' ? 'when-now' : 'when-later');
const whenTag = (w) => `<span class="tag ${w === '现在' ? 'warm' : w === '下个月' ? '' : 'grey'}">${esc(w)}</span>`;
R.gaps = {
  more: (m) => `${m.items?.length || 0} 项 →`,
  line: (m) => (m.items?.[0] ? `今天补一点：${esc(m.items[0].title)}` : ''),
  card: (m) => `<ul class="list">${(m.items || []).slice(0, 4).map((g) => `<li class="row-split"><span class="strong">${esc(g.title)}</span><span class="${whenCls(g.when)}">${esc(g.when)}</span></li>`).join('')}</ul>`,
  detail: (m) => `<div class="panels">${(m.items || []).map((g) => `<article class="panel">
      <div class="card-head"><span class="meta">${esc(g.for || '')}</span>${whenTag(g.when)}</div>
      <h3>${esc(g.title)}</h3>
      <p><strong>为什么：</strong>${esc(g.why)}</p><p><strong>怎么补：</strong>${esc(g.how)}</p>
      ${ext(g.url, '参考资料 →', 'small-link')}</article>`).join('')}</div>`,
};

R.cheer = {
  dark: true,
  more: '展开 →',
  line: (m) => esc(m.headline),
  card: (m) => `<p class="cheer-head">${esc(m.headline)}</p><p class="muted" style="font-size:14px;line-height:1.7">${esc(m.tip?.title)}</p>`,
  detail: (m) => `<div class="panels">
      <section class="panel dark"><h2>写给今天的你</h2><p style="font-size:20px;line-height:1.6;font-weight:500">${esc(m.headline)}</p><p>${esc(m.body)}</p></section>
      <section class="panel"><span class="section-label" style="color:var(--accent);font-weight:700">今天可能有用的一招</span>
        <h2>${esc(m.tip?.title)}</h2><ol class="steps">${(m.tip?.steps || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>
    </div>`,
};

const kwChips = (m) => `<div class="kw">${(m.items || []).map((k) => `<span class="w${[1, 2, 3].includes(k.weight) ? k.weight : 1}">#${esc(k.tag)}</span>`).join('')}</div>`;
R.keywords = {
  more: '释义 →',
  line: (m) => (m.items || []).slice(0, 4).map((k) => '#' + esc(k.tag)).join(' '),
  card: (m) => `${kwChips(m)}<p class="lead" style="font-size:14px">${esc(m.summary)}</p>`,
  detail: (m) => `<div class="panels">
      <section class="panel"><h2>今天一句话</h2><p style="font-size:18px">${esc(m.summary)}</p>${kwChips(m)}</section>
      <section class="panel"><h2>关键词 · 释义</h2><dl class="dl">${(m.items || []).map((k) => `<dt>#${esc(k.tag)}</dt><dd>${esc(k.meaning || '')}</dd>`).join('')}</dl></section>
    </div>`,
};

function deepBlock(d, full) {
  if (!d) return '<p class="unavail">今天没有安排精读。</p>';
  const pct = Math.min(100, Math.round((d.day / (d.total_days || 1)) * 100));
  const open = okUrl(d.pdf_url)
    ? ext(d.pdf_url, '打开 PDF', 'btn')
    : `${ext(d.abs_url, '打开论文页', 'btn')}${d.open_access === false || !d.pdf_url ? '<span class="oa-note">非开放获取</span>' : ''}`;
  const silk = d.last_silk ? `<blockquote class="silk"><cite>上次的丝</cite>${esc(d.last_silk)}</blockquote>` : '';
  const meta = full ? `<p class="meta">${esc([d.authors, d.venue, d.year].filter(Boolean).join(' · '))}</p>` : '';
  const extra = full ? `<div class="why-box"><strong>为什么选这篇：</strong>${esc(d.why)}</div>
      ${d.questions?.length ? `<div><span class="section-label">你写下的问题</span><ol class="qs">${d.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></div>` : ''}` : '';
  return `<div class="paper-deep">
      <div class="card-head"><span class="section-label">精读</span><span class="dir">${esc(d.direction)}</span></div>
      <p class="ptitle">${esc(d.title)}</p>${meta}
      <div class="progress"><span class="bar" aria-hidden="true"><i style="width:${pct}%"></i></span><span>第 <span class="num">${esc(d.day)}</span> / <span class="num">${esc(d.total_days)}</span> 天</span></div>
      ${silk}
      <p class="plan"><b>今天读：</b>${esc(d.today_plan)}</p>
      ${extra}
      <div class="btn-row live">${open}${full && okUrl(d.pdf_url) ? ext(d.abs_url, '论文页 →', 'small-link') : ''}</div>
    </div>`;
}
R.papers = {
  more: '精读 + 跳读 →',
  line: (m) => (m.deep ? `精读第 ${esc(m.deep.day)} / ${esc(m.deep.total_days)} 天：${esc(m.deep.title)}` : `跳读 ${m.skim?.length || 0} 篇`),
  card(m) {
    const skim = (m.skim || []).map((p) => `<li><span class="dir">${esc(p.direction)}</span>
        <span><span class="st">${esc(p.title)}</span><span class="tk">${esc(p.takeaway)}</span></span>
        ${ext(p.pdf_url || p.abs_url, p.pdf_url ? 'PDF' : '论文页', 'small-link')}</li>`).join('');
    return `${deepBlock(m.deep, false)}
      <div><span class="section-label">跳读 · ${m.skim?.length || 0} 篇</span>
      ${skim ? `<ul class="skim">${skim}</ul>` : '<p class="muted" style="font-size:14px;margin-top:6px">今天没有跳读。</p>'}</div>`;
  },
  detail(m) {
    const skim = (m.skim || []).map((p) => `<article class="panel">
        <div class="card-head"><span class="meta">${esc([p.authors, p.date].filter(Boolean).join(' · '))}</span><span class="dir">${esc(p.direction)}</span></div>
        <h3>${esc(p.title)}</h3>
        <p><strong>结论：</strong>${esc(p.takeaway)}</p>
        <div class="why-box warm"><strong>为什么值得扫一眼：</strong>${esc(p.why)}</div>
        <div class="btn-row">${ext(p.pdf_url, 'PDF', 'small-link')}${ext(p.abs_url, '论文页 →', 'small-link')}</div></article>`).join('');
    return `<div class="panels">
      <section class="panel full">${deepBlock(m.deep, true)}</section>
      ${skim}
    </div>`;
  },
};

// ---------- 渲染 ----------
const main = () => document.getElementById('main');
const moreOf = (id, m) => (typeof R[id].more === 'function' ? R[id].more(m) : R[id].more);

function safe(fn, m) {
  try { return fn(m); } catch (e) { console.error(e); return '<p class="unavail">这个模块的数据格式不对，没能显示。</p>'; }
}

function renderMasthead() {
  const d = state.data;
  const dates = state.index?.dates || [];
  const i = dates.indexOf(state.date);
  const older = i >= 0 ? dates[i + 1] : null;
  const newer = i > 0 ? dates[i - 1] : null;
  const ok = MODULES.filter((m) => !isDown(d?.[m.id])).length;
  document.getElementById('masthead').innerHTML = `
    <div class="mast-left">
      <div class="mast-meta">
        <span class="brand num">FENGYUE DAILY</span>
        ${d ? `<span class="num">No. ${String(d.issue).padStart(3, '0')}</span><span>${esc(zhDate(d.date))}</span>` : ''}
        ${d?.sample ? '<span class="sample-badge">示例数据</span>' : ''}
      </div>
      <h1>${d ? `早上好，今天有 ${ok} 件事值得看一眼。` : '风月日报'}</h1>
    </div>
    <div class="mast-right">
      <nav class="pills" aria-label="切换版本">
        <a class="pill" aria-current="page" href="./index.html${location.search}">日报</a>
        <span class="pill" aria-disabled="true" title="阶段 4 再做">周报<span class="soon">待做</span></span>
        <span class="pill" aria-disabled="true" title="阶段 5 再做">Kindle PDF<span class="soon">待做</span></span>
      </nav>
      <nav class="datenav" aria-label="切换日期">
        <button class="pill" type="button" data-date="${esc(older || '')}" ${older ? '' : 'disabled'}>‹ 前一天</button>
        <button class="pill" type="button" data-date="${esc(newer || '')}" ${newer ? '' : 'disabled'}>后一天 ›</button>
      </nav>
    </div>`;
}

function cardHtml(id) {
  const meta = BY_ID[id], r = R[id], m = state.data[id];
  const down = isDown(m);
  const cls = ['card', WIDE.has(id) ? 'span2' : '', r.dark ? 'dark' : ''].join(' ');
  return `<article class="${cls}">
    <button class="card-open" type="button" data-open="${id}" aria-label="打开「${meta.title}」详情"></button>
    <div class="card-head">
      <div class="card-title"><span class="no num">${meta.no}</span><h2 class="t">${meta.title}</h2></div>
      <span class="card-more">${down ? '' : esc(moreOf(id, m))}</span>
    </div>
    ${down ? unavailable(m) : safe(r.card, m)}
  </article>`;
}

function renderHome() {
  main().innerHTML = `<div class="grid">${GRID_ORDER.map(cardHtml).join('')}</div>`;
}

function renderDetail(id) {
  const m = state.data[id];
  const tabs = MODULES.map((x) => `<button type="button" class="pill${x.id === id ? ' on' : ''}" data-open="${x.id}" ${x.id === id ? 'aria-current="true"' : ''}>${x.no} ${x.tab}</button>`).join('');
  main().innerHTML = `<div class="detail">
    <nav class="tabs" aria-label="模块">
      <button type="button" class="pill back" data-home>← 返回总览</button>${tabs}
    </nav>
    <h2 class="sr-title" style="font-size:26px">${BY_ID[id].no} · ${BY_ID[id].title}</h2>
    ${isDown(m) ? `<div class="panels"><section class="panel full">${unavailable(m)}</section></div>` : safe(R[id].detail, m)}
  </div>`;
  window.scrollTo({ top: 0 });
}

function renderFeed() {
  const items = MODULES.map((meta) => {
    const m = state.data[meta.id];
    const down = isDown(m);
    const open = state.open === meta.id;
    const line = down ? `今天没拿到数据：${reason(m)}` : safe(R[meta.id].line, m);
    return `<section class="feed-item" id="feed-${meta.id}">
      <button type="button" class="feed-btn" data-toggle="${meta.id}" aria-expanded="${open}" aria-controls="body-${meta.id}">
        <span class="no num">${meta.no}</span>
        <span class="ft"><span class="tt">${meta.title}</span><span class="ln">${line}</span></span>
        <span class="pm" aria-hidden="true">${open ? '−' : '+'}</span>
      </button>
      ${open ? `<div class="feed-body" id="body-${meta.id}">${down ? unavailable(m) : safe(R[meta.id].detail, m)}</div>` : ''}
    </section>`;
  }).join('');
  main().innerHTML = `<div class="feed">${items}</div><p class="feed-end">读完了。祝今天顺利。</p>`;
}

function renderFoot() {
  const d = state.data;
  document.getElementById('foot').innerHTML = d
    ? `生成于 ${esc(d.generated_at)}${d.sample ? ' · 这是示例数据，不是真实日报' : ''}`
    : '';
}

function render() {
  renderMasthead();
  renderFoot();
  if (!state.data) return;
  if (MOBILE.matches) renderFeed();
  else if (state.open) renderDetail(state.open);
  else renderHome();
}

// ---------- 路由：?date= 选日期，#模块 选详情 ----------
function readUrl() {
  const p = new URLSearchParams(location.search);
  const h = location.hash.slice(1);
  return { date: p.get('date'), open: BY_ID[h] ? h : null };
}

async function getJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.json();
}

async function route() {
  const u = readUrl();
  const date = u.date && state.index.dates.includes(u.date) ? u.date : state.index.latest;
  state.open = u.open;
  if (date !== state.date) {
    state.date = date;
    try {
      state.data = await getJson(`./data/daily/${date}.json`);
    } catch (e) {
      state.data = null;
      renderMasthead();
      main().innerHTML = `<p class="fatal">没能读到 ${esc(date)} 的日报：${esc(e.message)}</p>`;
      return;
    }
  }
  render();
}

function go(url, replace = false) {
  history[replace ? 'replaceState' : 'pushState'](null, '', url);
  route();
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-open],[data-home],[data-date],[data-toggle]');
  if (!t) return;
  const base = location.pathname + location.search;
  if (t.dataset.open) go(`${base}#${t.dataset.open}`);
  else if (t.hasAttribute('data-home')) go(base);
  else if (t.dataset.date) go(`${location.pathname}?date=${encodeURIComponent(t.dataset.date)}`);
  else if (t.dataset.toggle) {
    // 手机列表：原地展开，一次一个；用 replaceState，不往历史里堆记录
    const id = t.dataset.toggle;
    go(state.open === id ? base : `${base}#${id}`, true);
    document.getElementById(`feed-${id}`)?.scrollIntoView({ block: 'nearest' });
  }
});
window.addEventListener('popstate', route);
window.addEventListener('hashchange', route);
MOBILE.addEventListener('change', render);

(async function start() {
  try {
    state.index = await getJson('./data/index.json');
  } catch (e) {
    main().innerHTML = `<p class="fatal">打不开 <code>data/index.json</code>（${esc(e.message)}）。<br>
      如果你是直接双击打开的 html，浏览器不允许读本地文件，请在仓库根目录运行
      <code>python3 -m http.server -d docs 8000</code>，再打开 <code>http://localhost:8000</code>。</p>`;
    return;
  }
  route();
})();
