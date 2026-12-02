/* App: router, screens, player. */
const CHIPS = ['All', 'NEET', 'Physics', 'Chemistry', 'Biology', 'NCERT', 'PYQ', 'Mock Test', 'Revision', 'Motivation', 'Study Tips'];
const TABS = [
  ['Home', 'home', 'homeO', '#/'],
  ['Shorts', 'shorts', 'shortsO', '#/shorts'],
  ['Subscriptions', 'subs', 'subs', '#/subs'],
  ['You', 'you', 'you', '#/you'],
];

const view = $('#view');
const V = new Map(); // id -> video (menu/actions ke liye)
const reg = (list) => { list.forEach((v) => v && v.id && V.set(v.id, v)); return list; };
const S = { rid: 0, chip: 0, feeds: {}, scroll: {}, cur: '', chipKey: '', skipSave: false, io: null, ch: null };

const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}

// ======================================================================= theme
function applyTheme() {
  const t = Store.setting('theme', 'auto');
  const root = document.documentElement;
  if (t === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  $('meta[name=theme-color]').setAttribute('content', dark ? '#0f0f0f' : '#ffffff');
}

// ======================================================================= generic infinite list
function infinite(host, fetchPage, o = {}) {
  const rid = S.rid;
  const render = o.render || card;
  let next = null, done = !!o.done, busy = false, first = !(o.prefill && o.prefill.length);
  host.innerHTML = '';
  if (!first) { host.insertAdjacentHTML('beforeend', o.prefill.map(render).join('')); if (o.onAdd) o.onAdd(); }
  const sent = document.createElement('div');
  sent.className = 'sentinel';
  host.after(sent);

  const load = async () => {
    if (busy || done || rid !== S.rid) return;
    busy = true;
    if (first) host.innerHTML = spinner;
    try {
      const r = await fetchPage(next);
      if (rid !== S.rid) return;
      if (first) host.innerHTML = '';
      next = r.next;
      if (!r.next) done = true;
      reg(r.items);
      host.insertAdjacentHTML('beforeend', r.items.map(render).join(''));
      if (o.onAdd) o.onAdd();
      if (first && !host.children.length) host.innerHTML = o.empty || '<div class="center muted">Kuch nahi mila.</div>';
      first = false;
    } catch (e) {
      if (rid !== S.rid) return;
      if (first) {
        host.innerHTML = errorView(e.message);
        host.querySelector('[data-act=retry]').onclick = () => { first = true; done = false; load(); };
      } else {
        done = true;
      }
    } finally {
      busy = false;
      if (rid === S.rid && !done) { io.unobserve(sent); io.observe(sent); }
    }
  };
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) load(); }, { rootMargin: '800px' });
  S.io = io;
  io.observe(sent);
  if (first) load();
}

// ======================================================================= router
function route() {
  if (S.cur === 'home' && !S.skipSave) S.scroll[S.chipKey] = window.scrollY;
  S.skipSave = false;
  S.rid++;
  if (S.io) { S.io.disconnect(); S.io = null; }
  shortsCleanup();
  hideMenu();

  const h = location.hash.replace(/^#/, '') || '/';
  const parts = h.split('/');
  const seg = parts[1] || '';
  let arg = parts.slice(2).join('/');
  try { arg = decodeURIComponent(arg); } catch (e) { /* as is */ }

  const tabIdx = { '': 0, shorts: 1, subs: 2, you: 3 }[seg];
  document.body.classList.toggle('no-nav', tabIdx === undefined);
  document.body.classList.toggle('on-shorts', seg === 'shorts');
  document.querySelectorAll('#nav button').forEach((b, i) => b.classList.toggle('sel', i === tabIdx));
  S.cur = seg || 'home';
  if (seg === '') S.cur = 'home';
  window.scrollTo(0, 0);

  if (seg === '') homeScreen();
  else if (seg === 'shorts') shortsScreen();
  else if (seg === 'subs') subsScreen();
  else if (seg === 'you') youScreen();
  else if (seg === 'search') searchScreen(arg);
  else if (seg === 'channel') channelScreen(arg);
  else if (seg === 'list') listScreen(arg);
  else if (seg === 'settings') settingsScreen();
  else { location.hash = '#/'; }
}

const subTop = (title, actions = '') => `<div class="top sub-top"><button class="icon" data-act="back" aria-label="Back">${I('back')}</button><span class="stitle">${esc(title)}</span>${actions}</div>`;
const head = (actions = '') => `<div class="sticky-head"><div class="top">${logo()}<span class="grow"></span>${actions}</div></div>`;

// ======================================================================= home
function homePool(chip) {
  const sfx = ['', ' lecture', ' one shot', ' revision', ' important questions', ' tricks', ' 2027'];
  switch (chip) {
    case 'All': return ['NEET 2027 preparation', 'NEET physics lecture', 'NEET chemistry lecture', 'NEET biology lecture', 'NEET strategy toppers', 'NEET 2027 motivation', 'NEET quick revision', 'NEET PYQ solved', 'NEET NCERT'];
    case 'NEET': return sfx.map((s) => 'NEET' + s);
    case 'PYQ': return ['NEET PYQ solved', 'NEET previous year questions physics', 'NEET PYQ chemistry', 'NEET PYQ biology', 'NEET 2025 paper solution', 'NEET 2024 paper solution'];
    case 'Mock Test': return ['NEET mock test', 'NEET mock test discussion', 'NEET full test paper solution', 'NEET test series analysis'];
    case 'Revision': return ['NEET quick revision', 'NEET last minute revision', 'NEET one shot revision', 'NEET formula revision'];
    case 'Motivation': return ['NEET motivation', 'NEET topper story', 'NEET droppers motivation', 'NEET preparation tips'];
    case 'Study Tips': return ['NEET study strategy toppers', 'NEET study plan', 'NEET time table', 'NEET how to study biology'];
    default: return sfx.map((s) => `NEET ${chip}${s}`);
  }
}

function newFeed(chip, fresh) {
  const pool = homePool(chip);
  const arr = fresh ? shuffle(pool) : pool;
  const n = chip === 'All' ? 3 : 2;
  return { items: [], seen: new Set(), qs: arr.slice(0, n).map((q) => ({ q, next: null, done: false })), rest: arr.slice(n), end: false };
}

async function feedMore(chip) {
  const st = S.feeds[chip] || (S.feeds[chip] = newFeed(chip, false));
  let active = st.qs.filter((x) => !x.done);
  while (active.length < 2 && st.rest.length) {
    const q = { q: st.rest.shift(), next: null, done: false };
    st.qs.push(q);
    active.push(q);
  }
  if (!active.length) { st.end = true; return { items: [], next: null }; }

  const results = await Promise.all(active.map(async (q) => {
    try {
      const r = await Api.search(q.q, q.next);
      q.next = r.next;
      if (!r.next) q.done = true;
      return r.items;
    } catch (e) {
      q.done = true; q.failed = true;
      return [];
    }
  }));

  const merged = [];
  const longest = Math.max(0, ...results.map((r) => r.length));
  for (let i = 0; i < longest; i++) results.forEach((r) => { if (r[i]) merged.push(r[i]); });
  // sirf normal videos: live (-1) aur Shorts (<=60s) nahi
  const out = merged.filter((v) => v.duration > 60 && !st.seen.has(v.id));
  out.forEach((v) => st.seen.add(v.id));

  if (!st.items.length && !out.length && active.every((q) => q.failed)) {
    delete S.feeds[chip];
    throw new Error('Koi video nahi mila. Internet check karo.');
  }
  st.items.push(...out);
  st.end = !st.qs.some((q) => !q.done) && !st.rest.length;
  return { items: out, next: st.end ? null : 1 };
}

function homeScreen() {
  const chip = CHIPS[S.chip];
  S.chipKey = chip;
  view.innerHTML = `<div class="sticky-head">
      <div class="top">${logo()}<span class="grow"></span>
        <button class="icon" data-act="refresh" aria-label="Refresh">${I('refresh')}</button>
        <button class="icon" data-act="gosearch" aria-label="Search">${I('search')}</button></div>
      <div class="chips">${CHIPS.map((c, i) => `<button class="chip${i === S.chip ? ' sel' : ''}" data-act="chip" data-i="${i}">${esc(c)}</button>`).join('')}</div>
    </div><div id="feed" class="grid"></div>`;
  const st = S.feeds[chip];
  infinite($('#feed'), () => feedMore(chip), { prefill: st && st.items, done: !!(st && st.end) });
  if (st && st.items.length) window.scrollTo(0, S.scroll[chip] || 0);
}

// ======================================================================= search
function doSearch(text) {
  text = (text || '').trim();
  if (!text) return;
  const id = parseYT(text);
  if (id) { openVideo(id); return; }
  Store.pushRecent(text);
  const target = '#/search/' + encodeURIComponent(text);
  if (location.hash === target) route(); else location.hash = target;
}

function searchScreen(q) {
  view.innerHTML = `<div class="sticky-head"><div class="top sub-top">
      <button class="icon" data-act="back" aria-label="Back">${I('back')}</button>
      <form id="sform" class="sbox"><input id="sinput" type="search" placeholder="Search ya YouTube link paste karo" autocomplete="off" enterkeyhint="search" value="${esc(q)}">
      <button class="icon" aria-label="Search">${I('search')}</button></form></div></div>
    <div id="sugg" onmousedown="event.preventDefault()"></div><div id="results" class="grid"></div>`;
  const input = $('#sinput'), sugg = $('#sugg');
  const showList = (list, icon) => {
    sugg.innerHTML = list.map((s) => `<button class="srow" data-act="sq" data-q="${esc(s)}">${I(icon)}<span>${esc(s)}</span></button>`).join('');
  };
  let timer = 0, seq = 0;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const v = input.value.trim();
    if (!v) { showList(Store.list('recent'), 'history'); return; }
    timer = setTimeout(async () => {
      const my = ++seq;
      const list = await Api.suggest(v);
      if (my === seq && document.activeElement === input && input.value.trim() === v) showList(list, 'search');
    }, 200);
  });
  input.addEventListener('focus', () => { if (!input.value.trim()) showList(Store.list('recent'), 'history'); });
  input.addEventListener('blur', () => setTimeout(() => { if (q) sugg.innerHTML = ''; }, 150));
  $('#sform').addEventListener('submit', (e) => { e.preventDefault(); input.blur(); doSearch(input.value); });

  if (q) {
    infinite($('#results'), (next) => Api.search(q, next));
  } else {
    showList(Store.list('recent'), 'history');
    input.focus();
  }
}

// ======================================================================= shorts
const SH = { active: null, io: null, tok: 0 };

function shortsCleanup() {
  if (SH.io) { SH.io.disconnect(); SH.io = null; }
  if (SH.active) deactivateShort(SH.active);
  SH.active = null;
}

function deactivateShort(el) {
  if (!el) return;
  const box = el.querySelector('.splay');
  if (box) {
    box.querySelectorAll('video').forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); });
    box.innerHTML = '';
  }
  el.classList.remove('active', 'paused');
}

async function activateShort(el) {
  if (SH.active === el) return;
  deactivateShort(SH.active);
  SH.active = el;
  const tok = ++SH.tok;
  const id = el.dataset.id;
  el.classList.add('active');
  const box = el.querySelector('.splay');
  box.innerHTML = '';
  const v0 = V.get(id);
  if (v0) Store.push('history', Store.slim(v0));

  const embed = () => {
    if (SH.active !== el || SH.tok !== tok) return;
    box.innerHTML = `<iframe src="${embedUrl(id, `&loop=1&playlist=${id}&controls=0`)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    el.classList.add('embed');
  };

  let q = null;
  if (adfree()) { try { q = await withTimeout(Api.playable(id), 6000); } catch (e) { q = null; } }
  if (SH.active !== el || SH.tok !== tok) return;
  if (q && q.length) {
    let qi = Math.max(0, q.findIndex((s) => (parseInt(s.label, 10) || 0) <= 720));
    const v = document.createElement('video');
    v.loop = true; v.playsInline = true; v.autoplay = true;
    v.setAttribute('playsinline', '');
    v.onerror = () => { if (qi < q.length - 1) { qi++; v.src = q[qi].url; v.play().catch(() => {}); } else embed(); };
    // Asli Short vertical hota hai: landscape video ko feed se hatao, vertical ko poori screen par bharo
    v.onloadedmetadata = () => {
      const ar = v.videoWidth / (v.videoHeight || 1);
      if (ar > 1.05) {
        const nx = el.nextElementSibling;
        deactivateShort(el);
        if (SH.active === el) SH.active = null;
        el.remove();
        if (nx) { nx.scrollIntoView(); activateShort(nx); }
      } else if (ar < 0.75) {
        v.style.objectFit = 'cover';
      }
    };
    v.onpause = () => el.classList.toggle('paused', true);
    v.onplay = () => el.classList.toggle('paused', false);
    v.src = q[qi].url;
    box.appendChild(v);
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
  } else {
    embed();
  }
  // agla Short pehle se taiyar rakho
  const nx = el.nextElementSibling;
  if (nx && nx.dataset.id && adfree()) Api.playable(nx.dataset.id).catch(() => {});
}

function shortsScreen() {
  if (P.id) closePlayer(); // Shorts ke saath purana player band
  view.innerHTML = `<div class="sttl">Shorts</div><div class="sscroll"><div id="shorts"></div></div>`;
  const scroller = $('.sscroll');
  SH.io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio >= 0.6) activateShort(e.target); });
  }, { root: scroller, threshold: [0.6] });
  const watch = () => document.querySelectorAll('.sslide:not([data-obs])').forEach((n) => { n.dataset.obs = '1'; SH.io.observe(n); });

  // Sirf in topics ke Shorts: NEET / education / medical / health / unki news. Hindi + India par zor.
  const topics = [
    'neet 2027', 'neet ug hindi', 'neet physics', 'neet chemistry', 'neet biology', 'ncert biology hindi', 'neet pyq', 'neet strategy motivation',
    'mbbs doctor', 'aiims', 'medical student india', 'doctor health tips hindi', 'health tips india', 'health news hindi', 'medical news india',
    'human body facts hindi', 'nutrition diet india', 'study tips hindi', 'board exam class 12 hindi', 'education news india', 'neet result counselling news',
  ];
  const qs = topics.map((t) => ({ q: `#shorts ${t}`, next: null, done: false, fails: 0 }));
  const seen = new Set();
  const isShort = (v) => v.duration > 0 && v.duration <= 180 && (v.short || v.duration <= 61 || /#shorts?\b/i.test(v.title));
  // Topic: education / NEET / medical / health / news
  const TOPIC = /neet|nta\b|aiims|mbbs|medical|medicine|doctor|dr\.|health|hospital|nurs|pharm|disease|cancer|diabet|heart|vitamin|nutrition|diet|anatomy|human body|biology|physics|chemistry|ncert|cbse|board|exam|study|syllabus|class ?(9|10|11|12)|jee|pyq|result|counsel|education|school|college|university|news|नीट|परीक्षा|पढ़ाई|पढाई|स्वास्थ्य|सेहत|डॉक्टर|बायोलॉजी|फिजिक्स|केमिस्ट्री|रिजल्ट|शिक्षा|मेडिकल|दवा|बीमारी|इलाज|समाचार|खबर|न्यूज़|न्यूज|एम्स|कक्षा/i;
  // India signal: Devanagari, Hindi/India words, Indian exams/coaching
  const INDIA = /[\u0900-\u097F]|hindi|india|bharat|desi|neet|nta\b|ncert|cbse|aiims|jee|pyq|mbbs|upsc|ssc|wallah|unacademy|allen|aakash|vedantu|competishun|motion|physicswallah|class ?(9|10|11|12)|नीट/i;
  const text = (v) => `${v.title} ${v.uploader}`;
  const loose = new Map();
  let rr = 0, netFails = 0;
  infinite($('#shorts'), async () => {
    for (let round = 0; round < 6; round++) {
      const active = qs.filter((x) => !x.done);
      if (!active.length) return { items: [], next: null };
      const batch = [0, 1, 2].map((i) => active[(rr + i) % active.length]).filter((x, i, arr) => arr.indexOf(x) === i);
      rr += 3;
      const res = await Promise.all(batch.map(async (q) => {
        try {
          const r = await Api.search(q.q, q.next);
          q.next = r.next;
          if (!r.next) q.done = true;
          return r.items;
        } catch (e) {
          if (++q.fails >= 2) q.done = true;
          return null;
        }
      }));
      if (res.every((r) => r === null)) { if (++netFails >= 3) throw new Error('Shorts load nahi hue. Internet check karo ya thodi der baad try karo.'); continue; }
      const items = [];
      res.flat().forEach((v) => {
        if (!v || !isShort(v) || seen.has(v.id) || !TOPIC.test(text(v))) return;
        if (INDIA.test(text(v))) { seen.add(v.id); items.push(v); } else if (!loose.has(v.id)) loose.set(v.id, v);
      });
      if (items.length) return { items, next: 1 };
    }
    // kai round mein Indian Short nahi mila: topic wale baaki (non-Indian) dikha do, khaali screen se behtar
    if (loose.size) {
      const rest = [...loose.values()].filter((v) => !seen.has(v.id));
      rest.forEach((v) => seen.add(v.id));
      loose.clear();
      if (rest.length) return { items: rest, next: 1 };
    }
    return { items: [], next: qs.some((x) => !x.done) ? 1 : null };
  }, { render: shortSlide, onAdd: watch, empty: '<div class="center muted sempty">Koi Short nahi mila. Refresh karke dekho ya baad mein try karo.</div>' });
}

// ======================================================================= subscriptions / you / lists
function subsScreen() {
  const subs = Store.list('subs');
  if (!subs.length) {
    view.innerHTML = `${head()}<div class="center col empty">${I('subs', 'big')}<b>Subscriptions khaali hain</b><p class="muted">Kisi channel par Subscribe dabao, uske naye videos yahan dikhenge.</p></div>`;
    return;
  }
  view.innerHTML = `${head()}<div class="subrow">${subs.map((c) => `<button class="subtile" data-act="channel" data-ch="${esc(c.id)}">${avatar(c.name, c.avatar, 52)}<span>${esc(c.name)}</span></button>`).join('')}</div><div id="sfeed" class="grid"></div>`;
  infinite($('#sfeed'), async () => {
    const lists = await Promise.all(subs.slice(0, 15).map((s) => Api.channel(s.id).then((r) => r.items.slice(0, 6)).catch(() => [])));
    const out = [];
    for (let i = 0; i < 6; i++) lists.forEach((l) => { if (l[i]) out.push(l[i]); });
    if (!out.length) throw new Error('Channels ke videos load nahi hue. Thodi der baad try karo.');
    return { items: out, next: null };
  });
}

function youScreen() {
  const lr = (href, icon, label, n) => `<a class="lrow" href="${href}">${I(icon)}<span>${label}</span>${n != null ? `<em>${n}</em>` : ''}</a>`;
  view.innerHTML = `${head()}
    <div class="you-head">${avatar('You', '', 64)}<div><b>You</b><p class="muted">Koi login nahi. Sab kuch sirf is device mein save hota hai.</p></div></div>
    ${lr('#/list/history', 'history', 'History', Store.list('history').length)}
    ${lr('#/list/later', 'later', 'Watch later', Store.list('later').length)}
    ${lr('#/list/liked', 'up', 'Liked videos', Store.list('liked').length)}
    ${lr('#/settings', 'settings', 'Settings')}`;
}

function listScreen(name) {
  const titles = { history: 'History', later: 'Watch later', liked: 'Liked videos' };
  if (!titles[name]) { location.hash = '#/you'; return; }
  const items = Store.list(name);
  const clear = name === 'history' && items.length ? `<button class="btn-text" data-act="clear" data-list="history">Clear all</button>` : '';
  view.innerHTML = `${subTop(titles[name], clear)}<div id="lst"></div>`;
  reg(items);
  $('#lst').innerHTML = items.length
    ? items.map((v) => row(v, `<button class="icon sm" data-act="rm" data-list="${name}" data-id="${esc(v.id)}" aria-label="Remove">${I('close')}</button>`)).join('')
    : '<div class="center muted">Yahan abhi kuch nahi hai.</div>';
}

function settingsScreen() {
  const t = Store.setting('theme', 'auto');
  view.innerHTML = `${subTop('Settings')}<div class="settings">
    <h4>Theme</h4>
    <div class="chips wrap">${[['auto', 'Phone ke hisaab se'], ['dark', 'Dark'], ['light', 'Light']].map(([v, l]) => `<button class="chip${t === v ? ' sel' : ''}" data-act="theme" data-v="${v}">${l}</button>`).join('')}</div>
    <h4>Player</h4>
    <div class="chips wrap">${[['on', 'Ad-free (direct stream)'], ['off', 'YouTube player']].map(([v, l]) => `<button class="chip${Store.setting('adfree', 'on') === v ? ' sel' : ''}" data-act="adfree" data-v="${v}">${l}</button>`).join('')}</div>
    <p class="muted">Ad-free mode mein video seedha stream se chalta hai (ads nahi aate). Stream na mile to apne aap YouTube ka player chalta hai (usme ads aa sakte hain).</p>
    <h4>API instance (optional)</h4>
    <p class="muted">Videos ki list/comments Piped ya Invidious public instances se aate hain. Agar koi instance band ho jaye to apna instance yahan daalo (https://...).</p>
    <label>Piped API URL<input id="setPiped" type="url" placeholder="https://pipedapi.example.com" value="${esc(Store.setting('piped'))}"></label>
    <label>Invidious URL<input id="setInv" type="url" placeholder="https://invidious.example.com" value="${esc(Store.setting('inv'))}"></label>
    <button class="btn" data-act="saveinst">Save</button>
    <h4>Data</h4>
    <div class="chips wrap"><button class="chip" data-act="clear" data-list="history">History clear karo</button><button class="chip" data-act="clear" data-list="recent">Search history clear karo</button></div>
    <h4>Version</h4>
    <p class="muted small">Site: ${esc(location.host)}<br>Update: ${esc(document.lastModified)}</p>
    <button class="btn" data-act="reload">Naya version load karo</button>
    <p class="muted small">Yeh YouTube ka official app/website nahi hai. Video YouTube ke embedded player se chalta hai.</p></div>`;
}

// ======================================================================= channel
function paintChannel() {
  const c = S.ch;
  if (!c) return;
  const subbed = Store.has('subs', c.id);
  const subs = c.subs >= 0 ? `${fmtNum(c.subs)} subscribers` : '';
  $('#chHead').innerHTML = `<div class="ch-head">${avatar(c.name, c.avatar, 72)}<div class="grow"><h2>${esc(c.name)}</h2><p class="muted">${esc(subs)}</p></div>
    <button class="sub${subbed ? ' on' : ''}" data-act="chsub">${subbed ? 'Subscribed' : 'Subscribe'}</button></div>`;
}

function channelScreen(id) {
  S.ch = null;
  view.innerHTML = `${subTop('Channel')}<div id="chHead"></div><div id="chVids" class="grid"></div>`;
  infinite($('#chVids'), async (next) => {
    const r = await Api.channel(id, next);
    if (!next && r.info) { S.ch = r.info; paintChannel(); $('.stitle').textContent = r.info.name; }
    return r;
  });
}

// ======================================================================= menu / dialog / share
function hideMenu() { $('#menu').classList.add('hidden'); }

function showMenu(anchor, items) {
  const m = $('#menu');
  m.innerHTML = items.map((it, i) => `<button data-mi="${i}">${esc(it.label)}</button>`).join('');
  m._items = items;
  m.classList.remove('hidden');
  const r = anchor.getBoundingClientRect();
  const w = m.offsetWidth, h = m.offsetHeight;
  let top = r.bottom + 4;
  if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 4);
  m.style.top = top + 'px';
  m.style.left = Math.min(Math.max(8, r.right - w), innerWidth - w - 8) + 'px';
}

function showDialog(html) {
  const d = $('#dialog');
  d.innerHTML = `<div class="dlg" role="dialog">${html}</div>`;
  d.classList.remove('hidden');
}
const closeDialog = () => $('#dialog').classList.add('hidden');

async function shareVideo(id, title) {
  const url = 'https://youtu.be/' + id;
  try {
    if (navigator.share) { await navigator.share({ title, url }); return; }
    await navigator.clipboard.writeText(url);
    toast('Link copy ho gaya');
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    window.prompt('Link copy karo:', url);
  }
}

function toggleLater(v) {
  const on = Store.toggle('later', Store.slim(v));
  toast(on ? 'Watch later mein save hua' : 'Watch later se hata diya');
}

// ======================================================================= player
const P = { yt: null, ready: false, id: null, initial: null, expanded: false, pushed: false, state: -1, info: {}, related: [], comments: null, loading: false, fallback: false, disliked: false, mode: '', quals: [], q: 0 };
let ytLoading = null;
const nvp = () => $('#nvp');
const adfree = () => Store.setting('adfree', 'on') !== 'off';
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

function loadYT() {
  if (window.YT && YT.Player) return Promise.resolve();
  if (ytLoading) return ytLoading;
  ytLoading = new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = resolve;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { ytLoading = null; reject(new Error('yt api')); };
    document.head.appendChild(s);
    setTimeout(() => { if (!(window.YT && YT.Player)) { ytLoading = null; reject(new Error('timeout')); } }, 10000);
  });
  return ytLoading;
}

function embedUrl(id, extra = '') { return `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1${extra}`; }

function setState(n) {
  P.state = n;
  $('#miniPlay').innerHTML = I(n === 1 ? 'pause' : 'play');
  if (n === 1) $('#ytErr').classList.add('hidden');
  if (n === 0) { // video khatam: agla related chalao
    const nxt = P.related.find((v) => v.id !== P.id);
    if (nxt) openVideo(nxt.id, !P.expanded);
  }
}

/** Dono players (direct stream / YouTube embed) ke liye ek jaisa control. */
const Pl = {
  play() { if (P.mode === 'native') nvp().play().catch(() => {}); else if (P.ready) P.yt.playVideo(); },
  pause() { if (P.mode === 'native') nvp().pause(); else if (P.ready) P.yt.pauseVideo(); },
  seek(t) { if (P.mode === 'native') nvp().currentTime = t; else if (P.ready) P.yt.seekTo(t, true); },
  ok() { return P.mode === 'native' || (P.mode === 'embed' && P.ready); },
  rate() { return P.mode === 'native' ? nvp().playbackRate : P.yt.getPlaybackRate(); },
  setRate(r) { if (P.mode === 'native') nvp().playbackRate = r; else P.yt.setPlaybackRate(r); },
  rates() { return P.mode === 'native' ? [0.5, 0.75, 1, 1.25, 1.5, 2] : (P.yt.getAvailablePlaybackRates() || [0.5, 1, 1.5, 2]).filter((r) => r <= 2); },
  time() { try { return P.mode === 'native' ? nvp().currentTime : P.yt.getCurrentTime(); } catch (e) { return 0; } },
  dur() { try { return P.mode === 'native' ? (nvp().duration || 0) : P.yt.getDuration(); } catch (e) { return 0; } },
};

/** Chalta hua video band karo (dono modes). */
function stopAll() {
  const v = nvp();
  v.pause();
  v.removeAttribute('src');
  v.load();
  try { if (P.yt && P.ready) P.yt.stopVideo(); } catch (e) { /* ignore */ }
  const f = $('#ytp');
  if (P.fallback && f && f.tagName === 'IFRAME') f.src = 'about:blank';
}

async function startPlayer(id) {
  stopAll();
  P.mode = '';
  P.quals = [];
  if (adfree()) {
    try {
      const q = await withTimeout(Api.playable(id), 7000);
      if (P.id !== id) return;
      if (q.length) { playNative(id, q); return; }
    } catch (e) {
      if (P.id !== id) return;
    }
  }
  startEmbed(id);
}

function playNative(id, quals) {
  P.mode = 'native';
  P.quals = quals;
  P.q = Math.max(0, quals.findIndex((s) => (parseInt(s.label, 10) || 0) <= 720)); // 720p ya usse neeche ki best
  const v = nvp();
  v.classList.remove('hidden');
  $('#ytp').classList.add('hidden');
  v.onplay = () => setState(1);
  v.onpause = () => { if (!v.ended) setState(2); };
  v.onended = () => setState(0);
  v.onerror = () => { // stream chala nahi: YouTube ke player par lautao
    if (P.id !== id || P.mode !== 'native') return;
    if (P.q < P.quals.length - 1) { P.q++; v.src = P.quals[P.q].url; v.play().catch(() => {}); return; }
    startEmbed(id);
  };
  v.src = quals[P.q].url;
  v.play().catch(() => {});
  paintInfo();
}

async function startEmbed(id) {
  const v = nvp();
  v.pause();
  v.removeAttribute('src');
  v.classList.add('hidden');
  $('#ytp').classList.remove('hidden');
  P.mode = 'embed';
  P.quals = [];
  paintInfo();
  try { await loadYT(); } catch (e) { P.fallback = true; }
  if (P.id !== id) return; // user ne dusra video khol liya
  if (P.fallback || !(window.YT && YT.Player)) {
    P.fallback = true;
    let f = $('#ytp');
    if (!f || f.tagName !== 'IFRAME') {
      const n = document.createElement('iframe');
      n.id = 'ytp';
      n.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      n.allowFullscreen = true;
      f.replaceWith(n);
      f = n;
    }
    f.src = embedUrl(id);
    return;
  }
  if (!P.yt) {
    P.initial = id;
    const vars = { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 };
    if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
    P.yt = new YT.Player('ytp', {
      width: '100%', height: '100%', videoId: id, playerVars: vars,
      events: {
        onReady: () => { P.ready = true; if (P.id && P.id !== P.initial && P.mode === 'embed') P.yt.loadVideoById(P.id); },
        onStateChange: (e) => setState(e.data),
        onError: () => { $('#ytErr').classList.remove('hidden'); $('#ytErrLink').href = 'https://www.youtube.com/watch?v=' + P.id; },
      },
    });
  } else if (P.ready) {
    P.yt.loadVideoById(id);
  }
}

function pickQuality(el) {
  showMenu(el, P.quals.map((s, i) => ({
    label: `${s.label}${i === P.q ? '  ✓' : ''}`,
    fn: () => {
      const v = nvp(), t = v.currentTime;
      P.q = i;
      v.src = s.url;
      v.onloadedmetadata = () => { v.currentTime = t; v.onloadedmetadata = null; };
      v.play().catch(() => {});
      paintInfo();
    },
  })));
}

function expand() {
  const w = $('#watch');
  w.classList.remove('hidden', 'mini');
  document.body.classList.add('noscroll');
  document.body.classList.remove('has-mini');
  P.expanded = true;
  if (!P.pushed) { history.pushState({ w: 1 }, ''); P.pushed = true; }
}

function collapse() {
  P.expanded = false;
  P.pushed = false;
  $('#watch').classList.add('mini');
  document.body.classList.remove('noscroll');
  document.body.classList.add('has-mini');
}

/** UI se minimize: history entry hatao (popstate collapse karega). */
function minimize() {
  if (!P.expanded) return;
  if (P.pushed) { P.pushed = false; history.back(); } else collapse();
}

function closePlayer() {
  stopAll();
  P.mode = '';
  P.id = null;
  P.expanded = false;
  P.state = -1;
  $('#watch').classList.add('hidden');
  $('#ytErr').classList.add('hidden');
  document.body.classList.remove('noscroll', 'has-mini');
}

/** keepMini = true: video mini player mein hi rahe (autoplay-next ke liye). */
function openVideo(id, keepMini = false) {
  hideMenu();
  closeDialog();
  const v = V.get(id);
  P.id = id;
  P.detailErr = '';
  P.info = v ? { ...v } : { id, title: '', uploader: '', uploaderId: '', avatar: '', views: '', uploaded: '' };
  P.related = [];
  P.comments = null;
  P.disliked = false;
  P.loading = true;
  $('#watch').classList.toggle('short', !!(v && v.duration > 0 && v.duration <= 61));
  if (v) Store.push('history', Store.slim(v));
  if (keepMini) $('#watch').classList.remove('hidden'); else expand();
  $('#ytErr').classList.add('hidden');
  $('#watch').scrollTo(0, 0);
  $('#miniTitle').textContent = P.info.title || 'Loading…';
  $('#miniPlay').innerHTML = I('pause');
  paintInfo(); paintSide(); paintComments();
  startPlayer(id);
  loadDetails(id);
  loadComments(id, false);
}

async function loadDetails(id) {
  try {
    const d = await Api.video(id);
    if (P.id !== id) return;
    for (const k in d) if (d[k] !== '' && d[k] != null) P.info[k] = d[k];
    P.related = reg(d.related || []);
    V.set(id, P.info);
    Store.push('history', Store.slim(P.info));
    $('#miniTitle').textContent = P.info.title;
  } catch (e) {
    if (P.id !== id) return;
    P.detailErr = e.message;
  }
  if (P.id !== id) return;
  P.loading = false;
  paintInfo();
  paintSide();
  // API se related na mile to title se search karke dikhao
  if (!P.related.length) {
    try {
      const rel = reg(await Api.relatedBySearch(P.info));
      if (P.id !== id) return;
      P.related = rel;
      P.detailErr = '';
    } catch (e) { /* neeche message dikhega */ }
    if (P.id === id) paintSide();
  }
}

async function loadComments(id, more) {
  if (!more) P.comments = { items: [], next: null, state: 'loading' };
  else P.comments.state = 'loading';
  paintComments();
  try {
    const r = await Api.comments(id, more ? P.comments.next : null);
    if (P.id !== id) return;
    P.comments.items.push(...r.items);
    P.comments.next = r.next;
    P.comments.state = r.disabled ? 'disabled' : 'ok';
  } catch (e) {
    if (P.id !== id) return;
    P.comments.state = 'err';
  }
  paintComments();
}

function paintInfo() {
  const d = P.info, id = P.id;
  if (!id) return;
  const liked = Store.has('liked', id), later = Store.has('later', id);
  const subbed = d.uploaderId && Store.has('subs', d.uploaderId);
  const subs = typeof d.subs === 'string' ? d.subs : (d.subs >= 0 ? `${fmtNum(d.subs)} subscribers` : '');
  const likes = d.likes >= 0 && d.likes != null ? fmtNum(d.likes + (liked ? 1 : 0)) : (liked ? 'Liked' : 'Like');
  const line = [fmtViews(d.views), d.uploaded].filter(Boolean).join(' · ');
  $('#wInfo').innerHTML = `
    <h1 class="w-title">${esc(d.title || 'Loading…')}</h1>
    <p class="w-meta">${esc(line)}</p>
    <div class="w-ch">
      ${avatar(d.uploader, d.avatar, 40, `data-act="channel" data-ch="${esc(d.uploaderId)}"`)}
      <div class="grow" data-act="channel" data-ch="${esc(d.uploaderId)}"><b>${esc(d.uploader)}</b><span class="muted">${esc(subs)}</span></div>
      ${d.uploaderId ? `<button class="sub${subbed ? ' on' : ''}" data-act="sub">${subbed ? 'Subscribed' : 'Subscribe'}</button>` : ''}
    </div>
    <div class="pills">
      <span class="pillgrp"><button class="pill${liked ? ' on' : ''}" data-act="like">${I('up')}${esc(likes)}</button><button class="pill${P.disliked ? ' on' : ''}" data-act="dislike" aria-label="Dislike">${I('down')}</button></span>
      <button class="pill" data-act="wshare">${I('share')}Share</button>
      <button class="pill${later ? ' on' : ''}" data-act="wlater">${I('later')}${later ? 'Saved' : 'Save'}</button>
      <button class="pill" data-act="download">${I('download')}Download</button>
      <button class="pill" data-act="speed">${I('speed')}Speed</button>
      ${P.quals.length > 1 ? `<button class="pill" data-act="quality">${I('settings')}${esc(P.quals[P.q].label.split(' ')[0])}</button>` : ''}
    </div>
    ${d.desc ? `<div class="desc" data-act="desc"><div class="desc-t">${rich(d.desc)}</div><span class="more">…more</span></div>` : ''}`;
}

function paintSide() {
  const el = $('#wSide');
  if (P.loading) { el.innerHTML = spinner; return; }
  if (P.related.length) el.innerHTML = P.related.map(card).join('');
  else el.innerHTML = P.detailErr ? `<p class="muted center">Related videos load nahi hue.</p>` : '';
}

function paintComments() {
  const c = P.comments, el = $('#wComments');
  if (!c) { el.innerHTML = ''; return; }
  const item = (x) => `<div class="cm">${avatar(x.author, x.avatar, 36)}<div class="grow">
      <div class="cm-h">${x.pinned ? '<em>Pinned</em> ' : ''}<b>${esc(x.author)}</b> <span class="muted">${esc(x.time)}</span></div>
      <div class="cm-t">${rich(x.html)}</div>
      <div class="cm-f muted">${I('up')}${x.likes ? esc(fmtNum(x.likes)) : ''}${x.replies ? `<span>${esc(x.replies)} replies</span>` : ''}${x.hearted ? '<span class="heart">❤</span>' : ''}</div></div></div>`;
  let body = c.items.map(item).join('');
  if (c.state === 'loading') body += spinner;
  else if (c.state === 'err') body += `<p class="muted center">Comments load nahi hue.</p><div class="center"><button class="btn" data-act="cmretry">Retry</button></div>`;
  else if (c.state === 'disabled') body += '<p class="muted center">Is video par comments band hain.</p>';
  else if (c.next) body += `<div class="center"><button class="btn" data-act="cmmore">Aur comments</button></div>`;
  el.innerHTML = `<h3 class="cm-title">Comments</h3>${body}`;
}

async function openDownload() {
  const id = P.id;
  const hasAny = (st) => st && (st.video.length || st.audio.length);
  const paint = (body) => showDialog(`<h3>Download</h3>${body}<button class="btn" data-act="closedlg">Close</button>`);
  const links = (st) => {
    const name = encodeURIComponent((P.info.title || id).slice(0, 80));
    const list = (arr, ext) => arr.slice(0, 8).map((s) => `<a class="dl" href="${esc(s.url)}#ytdl=${name}.${ext}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`).join('');
    return `${st.video.length ? `<h4>Video (awaaz ke saath)</h4>${list(st.video, 'mp4')}` : ''}${st.audio.length ? `<h4>Sirf audio</h4>${list(st.audio, 'm4a')}` : ''}`;
  };
  if (hasAny(P.info.streams)) { paint(links(P.info.streams)); return; }
  paint('<div class="center"><div class="spin"></div></div><p class="muted center">Download links dhoond raha hoon…</p>');
  try {
    const st = await Api.streams(id);
    if (P.id !== id) return;
    P.info.streams = st;
    paint(links(st));
  } catch (e) {
    if (P.id !== id) return;
    paint('<p class="muted">Is video ke download links kisi bhi instance se nahi mile (YouTube aksar inhe block kar deta hai). Thodi der baad try karo ya You → Settings mein apna Piped/Invidious instance daalo.</p>');
  }
}

function toggleSub(item) {
  const on = Store.toggle('subs', item);
  toast(on ? 'Subscribed' : 'Unsubscribed');
}

// ======================================================================= events
document.addEventListener('click', (e) => {
  const t = e.target;
  if (!t.closest('#menu')) hideMenu();
  if (t.id === 'dialog') closeDialog();

  const mi = t.closest('[data-mi]');
  if (mi) { const m = $('#menu'); const it = m._items[+mi.dataset.mi]; hideMenu(); if (it) it.fn(); return; }

  const el = t.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const id = el.dataset.id;

  switch (act) {
    case 'play': openVideo(id); break;
    case 'channel':
      e.preventDefault();
      if (!el.dataset.ch) break;
      if (P.expanded) { P.pushed = false; collapse(); }
      location.hash = '#/channel/' + encodeURIComponent(el.dataset.ch);
      break;
    case 'menu': {
      e.stopPropagation();
      const v = V.get(id);
      if (!v) break;
      showMenu(el, [
        { label: Store.has('later', id) ? 'Watch later se hatao' : 'Watch later mein save karo', fn: () => toggleLater(v) },
        { label: 'Share', fn: () => shareVideo(id, v.title) },
      ]);
      break;
    }
    case 'back': history.length > 1 ? history.back() : (location.hash = '#/'); break;
    case 'gosearch': location.hash = '#/search'; break;
    case 'chip': S.chip = +el.dataset.i; route(); break;
    case 'refresh': {
      const chip = CHIPS[S.chip];
      S.feeds[chip] = newFeed(chip, true);
      S.scroll[chip] = 0;
      S.skipSave = true;
      route();
      break;
    }
    case 'sq': doSearch(el.dataset.q); break;
    case 'rm': Store.remove(el.dataset.list, id); route(); break;
    case 'clear':
      Store.clear(el.dataset.list);
      toast('Clear ho gaya');
      route();
      break;
    case 'reload':
      (async () => {
        try {
          if ('serviceWorker' in navigator) (await navigator.serviceWorker.getRegistrations()).forEach((r) => r.unregister());
          if (window.caches) (await caches.keys()).forEach((k) => caches.delete(k));
        } catch (err) { /* ignore */ }
        location.reload();
      })();
      break;
    case 'adfree': Store.setSetting('adfree', el.dataset.v); route(); break;
    case 'theme': Store.setSetting('theme', el.dataset.v); applyTheme(); route(); break;
    case 'saveinst':
      Store.setSetting('piped', $('#setPiped').value.trim());
      Store.setSetting('inv', $('#setInv').value.trim());
      toast('Save ho gaya');
      break;
    case 'chsub':
      if (S.ch) { toggleSub({ id: S.ch.id, name: S.ch.name, avatar: S.ch.avatar }); paintChannel(); }
      break;
    // ---- watch page
    case 'sub':
      if (P.info.uploaderId) { toggleSub({ id: P.info.uploaderId, name: P.info.uploader, avatar: P.info.avatar }); paintInfo(); }
      break;
    case 'like': {
      const v = Store.slim(P.info);
      const on = Store.toggle('liked', v);
      if (on) P.disliked = false;
      toast(on ? 'Liked videos mein add hua' : 'Like hata diya');
      paintInfo();
      break;
    }
    case 'dislike':
      P.disliked = !P.disliked;
      if (P.disliked && Store.has('liked', P.id)) Store.remove('liked', P.id);
      paintInfo();
      break;
    case 'wshare': shareVideo(P.id, P.info.title); break;
    case 'wlater': toggleLater(P.info); paintInfo(); break;
    case 'download': openDownload(); break;
    case 'closedlg': closeDialog(); break;
    case 'quality': pickQuality(el); break;
    case 'stap': {
      const v = el.parentElement.querySelector('video');
      if (v) { if (v.paused) v.play().catch(() => {}); else v.pause(); }
      break;
    }
    case 'slike': {
      const sv = V.get(id);
      if (!sv) break;
      const on = Store.toggle('liked', Store.slim(sv));
      el.classList.toggle('on', on);
      toast(on ? 'Liked videos mein add hua' : 'Like hata diya');
      break;
    }
    case 'slater': {
      const sv = V.get(id);
      if (!sv) break;
      const on = Store.toggle('later', Store.slim(sv));
      el.classList.toggle('on', on);
      toast(on ? 'Watch later mein save hua' : 'Watch later se hata diya');
      break;
    }
    case 'sshare': shareVideo(id, (V.get(id) || {}).title); break;
    case 'ssub': {
      const sv = V.get(id);
      if (!sv || !sv.uploaderId) break;
      const on = Store.toggle('subs', { id: sv.uploaderId, name: sv.uploader, avatar: sv.avatar || '' });
      el.textContent = on ? 'Subscribed' : 'Subscribe';
      el.classList.toggle('on', on);
      toast(on ? 'Subscribed' : 'Unsubscribed');
      break;
    }
    case 'speed': {
      if (!Pl.ok()) { toast('Player abhi load ho raha hai'); break; }
      const cur = Pl.rate();
      showMenu(el, Pl.rates().map((r) => ({ label: `${r}x${r === cur ? '  ✓' : ''}`, fn: () => Pl.setRate(r) })));
      break;
    }
    case 'desc': if (!t.closest('a')) el.classList.toggle('open'); break;
    case 'seek':
      e.preventDefault();
      e.stopPropagation();
      if (Pl.ok()) { Pl.seek(+el.dataset.t); $('#watch').scrollTo({ top: 0, behavior: 'smooth' }); }
      break;
    case 'cmmore': loadComments(P.id, true); break;
    case 'cmretry': loadComments(P.id, P.comments && P.comments.items.length > 0); break;
    default: break;
  }
});

// mini player + watch bar buttons
$('#wMin').addEventListener('click', minimize);
$('#miniShield').addEventListener('click', () => expand());
$('#miniTitle').addEventListener('click', () => expand());
$('#miniClose').addEventListener('click', closePlayer);
$('#miniPlay').addEventListener('click', () => {
  if (!Pl.ok()) return;
  if (P.state === 1) Pl.pause(); else Pl.play();
});

window.addEventListener('popstate', () => {
  if (P.expanded) { collapse(); return; }
  route();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('#dialog').classList.contains('hidden')) closeDialog();
  else if (P.expanded) minimize();
});

// mini player progress bar
setInterval(() => {
  if (!P.id || P.expanded || P.state !== 1 || !Pl.ok()) return;
  const d = Pl.dur();
  if (d > 0) $('#miniProg i').style.width = Math.min(100, (Pl.time() / d) * 100) + '%';
}, 500);

// ======================================================================= init
(function init() {
  $('#nav').innerHTML = TABS.map(([label, on, off, href]) => `<button data-href="${href}" aria-label="${label}"><span class="ico-on">${I(on)}</span><span class="ico-off">${I(off)}</span><span class="lbl">${label}</span></button>`).join('');
  $('#nav').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (P.expanded) { P.pushed = false; collapse(); }
    if (location.hash === b.dataset.href || (b.dataset.href === '#/' && !location.hash)) { window.scrollTo(0, 0); route(); } else location.hash = b.dataset.href;
  });
  $('#wMin').innerHTML = I('chevron');
  $('#miniPlay').innerHTML = I('pause');
  $('#miniClose').innerHTML = I('close');

  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  route();

  const sp = $('#splash');
  setTimeout(() => { sp.classList.add('out'); setTimeout(() => sp.remove(), 400); }, 900);

  // ?v=VIDEO_ID wale links seedha video kholte hain
  const v = new URLSearchParams(location.search).get('v');
  if (v && /^[\w-]{11}$/.test(v)) {
    history.replaceState(null, '', location.pathname + location.hash);
    openVideo(v);
  }

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
