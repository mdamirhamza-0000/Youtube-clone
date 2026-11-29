/* Local storage: subscriptions, history, watch later, liked, settings (koi login nahi). */
const Store = (() => {
  const load = (k, d) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; }
  };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full / blocked */ } };

  const lists = {
    history: load('yt.history', []),
    later: load('yt.later', []),
    liked: load('yt.liked', []),
    subs: load('yt.subs', []),
    recent: load('yt.recent', []),
  };

  const slim = (v) => ({
    id: v.id, title: v.title, uploader: v.uploader, uploaderId: v.uploaderId,
    avatar: v.avatar || '', duration: v.duration, views: v.views, uploaded: v.uploaded || '',
  });

  const persist = (n) => save('yt.' + n, lists[n]);

  return {
    slim,
    list: (n) => lists[n],
    has: (n, id) => lists[n].some((x) => x.id === id),
    /** Item ko list mein daalo/hatao. Return: ab list mein hai ya nahi. */
    toggle(n, item) {
      const i = lists[n].findIndex((x) => x.id === item.id);
      if (i >= 0) { lists[n].splice(i, 1); persist(n); return false; }
      lists[n].unshift(item); persist(n); return true;
    },
    /** Item ko sabse aage laao (history ke liye). */
    push(n, item, max = 200) {
      const i = lists[n].findIndex((x) => x.id === item.id);
      if (i >= 0) lists[n].splice(i, 1);
      lists[n].unshift(item);
      if (lists[n].length > max) lists[n].length = max;
      persist(n);
    },
    remove(n, id) { lists[n] = lists[n].filter((x) => x.id !== id); persist(n); },
    clear(n) { lists[n] = []; persist(n); },
    pushRecent(q) {
      lists.recent = [q, ...lists.recent.filter((x) => x !== q)].slice(0, 12);
      persist('recent');
    },
    setting: (k, d = '') => load('yt.set.' + k, d),
    setSetting: (k, v) => save('yt.set.' + k, v),
  };
})();
