/*
 * Data layer. Browser se seedha YouTube ka data nahi milta (CORS), isliye public
 * Piped / Invidious API instances use hote hain. Kai instances ek saath try hote hain
 * (jo pehle jawab de wahi chalta hai). Settings mein apna instance bhi daal sakte ho.
 * Video chalane ke liye YouTube ka official embed player use hota hai (api nahi chahiye).
 */
const Api = (() => {
  const DEFAULT_PIPED = [
    'https://pipedapi.kavin.rocks',
    'https://pipedapi.adminforge.de',
    'https://api.piped.private.coffee',
    'https://pipedapi.leptons.xyz',
  ];
  const DEFAULT_INV = [
    'https://inv.nadeko.net',
    'https://yewtu.be',
    'https://invidious.nerdvpn.de',
    'https://invidious.privacyredirect.com',
  ];

  const enc = encodeURIComponent;
  const clean = (u) => String(u || '').trim().replace(/\/+$/, '');
  const bases = (def, custom) =>
    [...new Set([clean(custom), ...def].filter((u) => /^https:\/\//.test(u)))].slice(0, 4);
  const pBases = () => bases(DEFAULT_PIPED, Store.setting('piped'));
  const iBases = () => bases(DEFAULT_INV, Store.setting('inv'));

  const thumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  async function getJSON(url, ms = 8000) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(url, { signal: ctl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally {
      clearTimeout(t);
    }
  }

  /** Sabhi tasks ek saath chalao; pehla successful result jeet jaata hai. */
  function any(tasks) {
    return Promise.any(tasks.map((f) => f())).catch(() => {      throw new Error('Koi API instance jawab nahi de raha. Internet check karo, ya You → Settings mein apna Piped/Invidious instance daalo.');
    });
  }

  // ---------- normalizers ----------
  const vidId = (u) => { const m = /[?&]v=([\w-]{11})/.exec(u || ''); return m ? m[1] : ''; };
  const chId = (u) => { const m = /\/channel\/([\w-]+)/.exec(u || ''); return m ? m[1] : ''; };

  const pItem = (i) => ({
    id: vidId(i.url), title: i.title || '', uploader: i.uploaderName || '',
    uploaderId: chId(i.uploaderUrl), avatar: i.uploaderAvatar || '',
    duration: typeof i.duration === 'number' ? i.duration : 0,
    views: i.views, uploaded: i.uploadedDate || i.uploadedText || '', short: !!i.isShort,
    type: i.type || 'stream',
  });

  const iItem = (i) => ({
    id: i.videoId || '', title: i.title || '', uploader: i.author || '',
    uploaderId: i.authorId || '', avatar: '',
    duration: i.liveNow ? -1 : (i.lengthSeconds || 0),
    views: i.viewCount != null ? i.viewCount : (i.viewCountText || ''),
    uploaded: i.publishedText || '', short: false,
    type: i.type || 'video',
  });

  // Sirf asli videos: community post / poll / channel / playlist (type alag ya duration 0) hata do
  const good = (list) => list.filter((x) => x.id && x.title && x.duration !== 0 && (!x.type || x.type === 'stream' || x.type === 'video' || x.type === 'shortVideo'));

  // ---------- search ----------
  async function pSearch(b, q) {
    const d = await getJSON(`${b}/search?q=${enc(q)}&filter=videos`);
    const items = good((d.items || []).map(pItem));
    if (!items.length) throw new Error('empty');
    return { items, next: d.nextpage ? { prov: 'p', base: b, token: d.nextpage, q } : null };
  }
  async function pSearchNext(n) {
    const d = await getJSON(`${n.base}/nextpage/search?nextpage=${enc(n.token)}&q=${enc(n.q)}&filter=videos`);
    return { items: good((d.items || []).map(pItem)), next: d.nextpage ? { ...n, token: d.nextpage } : null };
  }
  async function iSearch(b, q, page) {
    const dur = /#shorts/i.test(q) ? '&duration=short' : ''; // Invidious: 4 min se chhote videos
    const d = await getJSON(`${b}/api/v1/search?q=${enc(q)}&type=video&region=IN&page=${page}${dur}`);
    const items = good((Array.isArray(d) ? d : []).filter((x) => x.videoId).map(iItem));
    if (!items.length && page === 1) throw new Error('empty');
    return { items, next: items.length ? { prov: 'i', base: b, page: page + 1, q } : null };
  }

  function search(q, next) {
    if (next) return next.prov === 'p' ? pSearchNext(next) : iSearch(next.base, next.q, next.page);
    return any([
      ...pBases().map((b) => () => pSearch(b, q)),
      ...iBases().map((b) => () => iSearch(b, q, 1)),
    ]);
  }

  // ---------- video details ----------
  async function pVideo(b, id) {
    const d = await getJSON(`${b}/streams/${id}`, 10000);
    if (!d || !d.title) throw new Error('bad');
    return {
      id, title: d.title, desc: d.description || '', uploader: d.uploader || '',
      uploaderId: chId(d.uploaderUrl), avatar: d.uploaderAvatar || '',
      subs: typeof d.uploaderSubscriberCount === 'number' ? d.uploaderSubscriberCount : -1,
      views: d.views, likes: typeof d.likes === 'number' ? d.likes : -1,
      uploaded: d.uploadDate || '', duration: d.duration || 0,
      related: good((d.relatedStreams || []).filter((x) => x.type === 'stream' || x.url).map(pItem)),
      streams: {
        video: (d.videoStreams || []).filter((s) => !s.videoOnly && s.url)
          .map((s) => ({ url: s.url, label: `${s.quality} ${s.format || ''}`.trim() })),
        audio: (d.audioStreams || []).filter((s) => s.url)
          .map((s) => ({ url: s.url, label: `${Math.round((s.bitrate || 0) / 1000)} kbps ${s.format || ''}`.trim() })),
      },
    };
  }
  async function iVideo(b, id) {
    const d = await getJSON(`${b}/api/v1/videos/${id}?local=true`, 10000);
    if (!d || !d.title) throw new Error('bad');
    const av = (d.authorThumbnails || []).slice(-1)[0];
    return {
      id, title: d.title, desc: d.descriptionHtml || d.description || '', uploader: d.author || '',
      uploaderId: d.authorId || '', avatar: av ? av.url : '',
      subs: d.subCountText || -1, views: d.viewCount, likes: typeof d.likeCount === 'number' ? d.likeCount : -1,
      uploaded: d.publishedText || '', duration: d.lengthSeconds || 0,
      related: good((d.recommendedVideos || []).map((r) => ({
        id: r.videoId, title: r.title, uploader: r.author, uploaderId: r.authorId, avatar: '',
        duration: r.lengthSeconds || 0, views: r.viewCountText || r.viewCount || '', uploaded: r.publishedText || '',
      }))),
      streams: {
        video: (d.formatStreams || []).filter((s) => s.url)
          .map((s) => ({ url: s.url, label: `${s.qualityLabel || ''} ${s.container || ''}`.trim() })),
        audio: (d.adaptiveFormats || []).filter((s) => /^audio/.test(s.type || '') && s.url)
          .map((s) => ({ url: s.url, label: `${Math.round((parseInt(s.bitrate, 10) || 0) / 1000)} kbps ${s.container || ''}`.trim() })),
      },
    };
  }
  const cache = (store, fn) => (id) => {
    if (!store.has(id)) {
      const p = fn(id);
      store.set(id, p);
      p.catch(() => store.delete(id));
      if (store.size > 40) store.delete(store.keys().next().value);
    }
    return store.get(id);
  };
  const vCache = new Map();
  const video = cache(vCache, (id) => any([...pBases().map((b) => () => pVideo(b, id)), ...iBases().map((b) => () => iVideo(b, id))]));

  // ---------- comments ----------
  const pC = (c) => ({
    author: c.author || '', avatar: c.thumbnail || '', html: c.commentText || '', time: c.commentedTime || '',
    likes: c.likeCount, replies: c.replyCount || 0, pinned: !!c.pinned, hearted: !!c.hearted,
  });
  const iC = (c) => {
    const av = (c.authorThumbnails || []).slice(-1)[0];
    return {
      author: c.author || '', avatar: av ? av.url : '', html: c.contentHtml || c.content || '',
      time: c.publishedText || '', likes: c.likeCount, replies: (c.replies && c.replies.replyCount) || 0,
      pinned: !!c.isPinned, hearted: false,
    };
  };
  async function pCom(b, id) {
    const d = await getJSON(`${b}/comments/${id}`, 10000);
    return { disabled: !!d.disabled, items: (d.comments || []).map(pC), next: d.nextpage ? { prov: 'p', base: b, token: d.nextpage, id } : null };
  }
  async function pComNext(n) {
    const d = await getJSON(`${n.base}/nextpage/comments/${n.id}?nextpage=${enc(n.token)}`, 10000);
    return { items: (d.comments || []).map(pC), next: d.nextpage ? { ...n, token: d.nextpage } : null };
  }
  async function iCom(b, id, token) {
    const d = await getJSON(`${b}/api/v1/comments/${id}${token ? '?continuation=' + enc(token) : ''}`, 10000);
    if (!d || !Array.isArray(d.comments)) throw new Error('bad');
    return { items: d.comments.map(iC), next: d.continuation ? { prov: 'i', base: b, token: d.continuation, id } : null };
  }
  function comments(id, next) {
    if (next) return next.prov === 'p' ? pComNext(next) : iCom(next.base, id, next.token);
    return any([...pBases().map((b) => () => pCom(b, id)), ...iBases().map((b) => () => iCom(b, id, ''))]);
  }

  // ---------- channel ----------
  async function pChannel(b, id) {
    const d = await getJSON(`${b}/channel/${id}`, 10000);
    if (!d || !d.name) throw new Error('bad');
    let rel = d.relatedStreams || [];
    let nextpage = d.nextpage;
    // Naye Piped mein videos "tabs" ke andar hote hain
    if (!rel.length && Array.isArray(d.tabs)) {
      const tab = d.tabs.find((t) => t && t.name === 'videos') || d.tabs.find((t) => t && t.name === 'shorts');
      if (tab && tab.data) {
        try {
          const t = await getJSON(`${b}/channels/tabs?data=${enc(tab.data)}`, 10000);
          rel = t.content || [];
          nextpage = t.nextpage;
        } catch (e) { /* khaali rahega, search fallback chalega */ }
      }
    }
    return {
      info: { id, name: d.name, avatar: d.avatarUrl || '', subs: typeof d.subscriberCount === 'number' ? d.subscriberCount : -1, desc: d.description || '' },
      items: good(rel.map(pItem)).map((v) => ({ ...v, uploader: v.uploader || d.name, uploaderId: v.uploaderId || id, avatar: v.avatar || d.avatarUrl || '' })),
      next: nextpage ? { prov: 'p', base: b, token: nextpage, id } : null,
    };
  }
  async function pChannelNext(n) {
    const d = await getJSON(`${n.base}/nextpage/channel/${n.id}?nextpage=${enc(n.token)}`, 10000);
    return { items: good((d.relatedStreams || []).map(pItem)).map((v) => ({ ...v, uploaderId: v.uploaderId || n.id })), next: d.nextpage ? { ...n, token: d.nextpage } : null };
  }
  async function iChannel(b, id) {
    const [d, vs] = await Promise.all([
      getJSON(`${b}/api/v1/channels/${id}`, 10000),
      getJSON(`${b}/api/v1/channels/${id}/videos`, 10000),
    ]);
    if (!d || !d.author) throw new Error('bad');
    const av = (d.authorThumbnails || []).slice(-1)[0];
    const avatar = av ? av.url : '';
    return {
      info: { id, name: d.author, avatar, subs: typeof d.subCount === 'number' ? d.subCount : -1, desc: d.description || '' },
      items: good((vs.videos || []).map(iItem)).map((v) => ({ ...v, uploader: d.author, uploaderId: id, avatar })),
      next: vs.continuation ? { prov: 'i', base: b, token: vs.continuation, id, name: d.author, avatar } : null,
    };
  }
  async function iChannelNext(n) {
    const vs = await getJSON(`${n.base}/api/v1/channels/${n.id}/videos?continuation=${enc(n.token)}`, 10000);
    return {
      items: good((vs.videos || []).map(iItem)).map((v) => ({ ...v, uploader: n.name, uploaderId: n.id, avatar: n.avatar })),
      next: vs.continuation ? { ...n, token: vs.continuation } : null,
    };
  }
  async function channel(id, next) {
    if (next) return next.prov === 'p' ? pChannelNext(next) : iChannelNext(next);
    // Aisa instance chuno jo videos bhi de; sirf info wala mile to search se videos bharo
    const tasks = [...pBases().map((b) => () => pChannel(b, id)), ...iBases().map((b) => () => iChannel(b, id))];
    let r;
    try {
      r = await Promise.any(tasks.map((f) => f().then((x) => { if (!x.items.length) throw new Error('no videos'); return x; })));
    } catch (e) {
      r = await any(tasks); // info to mil jaye
    }
    if (!r.items.length && r.info.name) {
      try {
        const s = await search(r.info.name);
        const mine = s.items.filter((v) => v.uploaderId === id);
        const byName = s.items.filter((v) => v.uploader === r.info.name);
        r.items = (mine.length ? mine : byName).map((v) => ({ ...v, avatar: v.avatar || r.info.avatar }));
        r.next = null;
      } catch (e) { /* khaali */ }
    }
    return r;
  }

  // ---------- related videos (API ne na diye to search se) ----------
  async function relatedBySearch(v) {
    const words = String(v.title || '').replace(/[|\-–—:()\[\]#]+/g, ' ').split(/\s+/).filter(Boolean).slice(0, 7).join(' ');
    const q = words || v.uploader;
    if (!q) return [];
    const r = await search(q);
    return r.items.filter((x) => x.id !== v.id && x.duration !== 0);
  }

  // ---------- download: sirf wahi instance jo asal mein streams de ----------
  const sCache = new Map();
  const streams = cache(sCache, (id) => {
    const has = (d) => d.streams && (d.streams.video.length || d.streams.audio.length);
    const wrap = (f) => () => f().then((d) => { if (!has(d)) throw new Error('no streams'); return d.streams; });
    return any([...pBases().map((b) => wrap(() => pVideo(b, id))), ...iBases().map((b) => wrap(() => iVideo(b, id)))]);
  });

  // ---------- search suggestions (Google ka public suggest endpoint, JSONP) ----------
  function suggest(q) {
    return new Promise((resolve) => {
      const cb = 'ytsug' + Math.random().toString(36).slice(2);
      const s = document.createElement('script');
      let finished = false;
      const done = (v) => {
        if (finished) return;
        finished = true;
        delete window[cb];
        s.remove();
        resolve(v);
      };
      window[cb] = (d) => done(((d && d[1]) || []).map((x) => (Array.isArray(x) ? x[0] : x)).filter(Boolean).slice(0, 8));
      s.onerror = () => done([]);
      s.src = `https://suggestqueries.google.com/complete/search?client=youtube&ds=yt&q=${enc(q)}&callback=${cb}`;
      document.head.appendChild(s);
      setTimeout(() => done([]), 4000);
    });
  }

  /** Seedha <video> mein chalne layak (video+audio) streams, achhi quality pehle. */
  async function playable(id) {
    const st = await streams(id);
    const q = (s) => parseInt(s.label, 10) || 0;
    const list = st.video.filter((s) => !/webm/i.test(s.label) || st.video.length === 1);
    return (list.length ? list : st.video).slice().sort((a, b) => q(b) - q(a));
  }

  return { playable, thumb, search, video, comments, channel, suggest, relatedBySearch, streams };
})();
