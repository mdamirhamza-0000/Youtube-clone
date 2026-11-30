/* Chhote helpers: escape, formatting, icons, HTML templates. */
const $ = (s, r = document) => r.querySelector(s);

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ic = (d, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = {
  search: 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  homeO: 'M12 5.69l5 4.5V18h-2v-6H9v6H7v-7.81l5-4.5M12 3L2 12h3v8h6v-6h2v6h6v-8h3L12 3z',
  shorts: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z',
  shortsO: 'M10 16.5l6-4.5-6-4.5v9zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z',
  subs: 'M20 8H4V6h16v2zm-2-6H6v2h12V2zm4 10v8c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2v-8c0-1.1.9-2 2-2h16c1.1 0 2 .9 2 2zm-6 4l-6-3.27v6.53L16 16z',
  you: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z',
  play: 'M8 5v14l11-7z',
  pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  more: 'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  refresh: 'M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
  up: 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z',
  down: 'M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z',
  share: 'M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z',
  later: 'M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm4.2 14.2L11 13V7h1.5v5.2l4.5 2.7-.8 1.3z',
  download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  chevron: 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
  trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  history: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
  settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
  speed: 'M20.38 8.57l-1.23 1.85a8 8 0 0 1-.22 7.58H5.07A8 8 0 0 1 15.58 6.85l1.85-1.23A10 10 0 0 0 3.35 19a2 2 0 0 0 1.72 1h13.85a2 2 0 0 0 1.74-1 10 10 0 0 0-.27-10.44zm-9.79 6.84a2 2 0 0 0 2.83 0l5.66-8.49-8.49 5.66a2 2 0 0 0 0 2.83z',
  list: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
};
const I = (name, cls) => ic(ICON[name], cls);

// ---------- formatting ----------
function fmtDur(s) {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(sec)}` : `${m}:${p(sec)}`;
}
function fmtNum(n) {
  if (n < 1000) return String(n);
  const f = (x, u) => (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10) + u;
  if (n < 1e6) return f(n / 1e3, 'K');
  if (n < 1e9) return f(n / 1e6, 'M');
  return f(n / 1e9, 'B');
}
function fmtViews(v) {
  if (v == null || v === '' || v < 0) return '';
  if (typeof v === 'string') return v;
  return fmtNum(v) + ' views';
}
const meta = (v) => [v.uploader, fmtViews(v.views), v.uploaded].filter(Boolean).join(' · ');
const toSec = (t) => t.split(':').reduce((a, x) => a * 60 + Number(x), 0);

/** HTML ya text ko safe, clickable text banao (links + timestamps). */
function rich(html) {
  const doc = new DOMParser().parseFromString(String(html || '').replace(/<br\s*\/?>/gi, '\n'), 'text/html');
  const text = esc(doc.body.textContent || '');
  return text.split(/(https?:\/\/[^\s<]+)/).map((part, i) => {
    if (i % 2) return `<a href="${part}" target="_blank" rel="noopener noreferrer nofollow">${part}</a>`;
    return part.replace(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/g, (m) => `<a href="#" data-act="seek" data-t="${toSec(m)}">${m}</a>`);
  }).join('').replace(/\n/g, '<br>');
}

/** youtube link / id se video id nikalo. */
function parseYT(s) {
  s = String(s || '').trim();
  let m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtube-nocookie\.com\/embed\/)([\w-]{11})/.exec(s);
  return m ? m[1] : '';
}

// ---------- templates ----------
function avatar(name, url, size, attrs = '') {
  const hue = [...String(name || '?')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 360;
  const img = /^https?:\/\//.test(url || '') ? `<img src="${esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
  return `<span class="av" ${attrs} style="width:${size}px;height:${size}px;font-size:${Math.round(size / 2.2)}px;background:hsl(${hue} 45% 35%)">${esc(String(name || '?').trim().charAt(0).toUpperCase() || '?')}${img}</span>`;
}

const durBadge = (d) => (!d ? '' : d < 0 ? '<span class="dur live">LIVE</span>' : `<span class="dur">${fmtDur(d)}</span>`);

/** Home / Search / Related: bada thumbnail wala card. */
const card = (v) => `<article class="card" data-act="play" data-id="${esc(v.id)}">
  <div class="thumb"><img loading="lazy" alt="" src="${Api.thumb(v.id)}">${durBadge(v.duration)}</div>
  <div class="crow">
    ${avatar(v.uploader, v.avatar, 36, `data-act="channel" data-ch="${esc(v.uploaderId)}"`)}
    <div class="cinfo"><h3 class="ctitle">${esc(v.title)}</h3><p class="cmeta">${esc(meta(v))}</p></div>
    <button class="icon sm" data-act="menu" data-id="${esc(v.id)}" aria-label="More">${I('more')}</button>
  </div></article>`;

/** Library lists: chhota horizontal row. */
const row = (v, trailing = '') => `<article class="vrow" data-act="play" data-id="${esc(v.id)}">
  <div class="thumb"><img loading="lazy" alt="" src="${Api.thumb(v.id)}">${durBadge(v.duration)}</div>
  <div class="cinfo"><h3 class="ctitle">${esc(v.title)}</h3><p class="cmeta wrap">${esc(meta(v))}</p></div>${trailing}</article>`;

const shortSlide = (v) => `<section class="sslide" data-id="${esc(v.id)}">
  <img class="sposter" alt="" src="${Api.thumb(v.id)}">
  <div class="splay"></div>
  <div class="stap" data-act="stap"></div>
  <div class="sinfo">
    <div class="srow2">${avatar(v.uploader, v.avatar, 32, `data-act="channel" data-ch="${esc(v.uploaderId)}"`)}
      <b data-act="channel" data-ch="${esc(v.uploaderId)}">${esc(v.uploader)}</b>
      ${v.uploaderId ? `<button class="ssub" data-act="ssub" data-id="${esc(v.id)}">${Store.has('subs', v.uploaderId) ? 'Subscribed' : 'Subscribe'}</button>` : ''}</div>
    <p class="stitle2">${esc(v.title)}</p>
  </div>
  <div class="sact">
    <button class="sbtn${Store.has('liked', v.id) ? ' on' : ''}" data-act="slike" data-id="${esc(v.id)}" aria-label="Like">${I('up')}<span>Like</span></button>
    <button class="sbtn${Store.has('later', v.id) ? ' on' : ''}" data-act="slater" data-id="${esc(v.id)}" aria-label="Save">${I('later')}<span>Save</span></button>
    <button class="sbtn" data-act="sshare" data-id="${esc(v.id)}" aria-label="Share">${I('share')}<span>Share</span></button>
  </div>
  <div class="splayicon">${I('play')}</div>
</section>`;

const spinner = '<div class="center"><div class="spin"></div></div>';
const errorView = (msg) => `<div class="center col"><b>Kuch gadbad ho gayi</b><p class="muted">${esc(msg)}</p><button class="btn" data-act="retry">Retry</button></div>`;
const logo = () => `<span class="logo"><span class="logo-dot">${I('play')}</span>YouTube Clone</span>`;
