// The Reposts view: today's photos and videos, the schedule for the next two weeks, past reposts and every post.
// Reposts.mount(element, { server, token, signedOut }) sets it up. load() gets the latest, clear() forgets everything.
// The Plan view uses the same styles, so it reads Reposts.CSS.
// All posts and numbers come from the server after sign in. None are kept in this file or on the device.
window.Reposts = (() => {
  const CSS = `
* { box-sizing: border-box; min-width: 0; }
:host { display: block; font: 400 16px/1.45 var(--font-sans); color: var(--white); -webkit-tap-highlight-color: transparent; }
[hidden] { display: none !important; }
h1, h2, h3, p, ul, dl, dd { margin: 0; padding: 0; }
button, select, input { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; padding: 0; text-align: inherit; }
a { color: inherit; }
:focus-visible { outline: 3px solid var(--white); outline-offset: 3px; border-radius: 6px; }
main { max-width: 520px; margin: 0 auto; padding: 0 16px; }
.soft { color: var(--soft); }
.small { font-size: 14px; }

svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; display: block; }

/* pictures */
.pic { position: relative; display: block; overflow: hidden; background: var(--lift); }
.pic .words { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 8px; font-size: 14px; line-height: 1.25; color: var(--soft); text-align: center; }
.pic .words svg { width: 30px; height: 30px; stroke-width: 1.4; }
.pic .words em { font-style: normal; font-weight: 600; color: var(--white); }
.len { position: absolute; right: 6px; bottom: 6px; background: rgba(10,12,17,.82); border-radius: 5px; padding: 1px 6px; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
.dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: var(--blue); margin-right: 6px; }
.dot.gem { background: var(--pink); }

/* today */
#today .pic { margin: 0 -16px; height: clamp(230px, 38svh, 380px); }
#today header { padding: 12px 0 14px; }
.pick + .pick { margin-top: 36px; }
.pick h2 { font-size: 27px; font-weight: 750; }
#today .pic::after { content: ""; position: absolute; inset: 0; background: linear-gradient(rgba(10,12,17,.5), transparent 28%, transparent 40%, rgba(10,12,17,.93)); }
#today .pic .words { padding-bottom: 28px; font-size: 16px; }
#today .pic .words svg { width: 52px; height: 52px; stroke-width: 1.1; }
#today .pic .len { right: 16px; top: 16px; bottom: auto; z-index: 1; }
.over { position: absolute; z-index: 1; left: 16px; right: 16px; }
.over.a { top: 10px; } .over.b { bottom: 12px; }
h1 { font-size: 46px; font-weight: 800; font-stretch: 125%; letter-spacing: -.02em; line-height: 1; margin-left: -2px; }
.at { min-height: 44px; margin: -8px 0 -8px -6px; padding: 0 6px; font-weight: 700; text-decoration: underline; text-underline-offset: 4px; }
.why { font-size: 21px; font-weight: 650; line-height: 1.22; letter-spacing: -.01em; text-wrap: balance; margin-top: 3px; }
.stats { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; padding: 12px 0 10px; }
.stats b { display: block; font-size: 21px; font-weight: 700; font-stretch: 110%; letter-spacing: -.03em; line-height: 1.2; font-variant-numeric: tabular-nums; }
.stats span { font-size: 14px; color: var(--soft); }
.cap { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 15px; color: var(--soft); overflow-wrap: anywhere; }
.btn { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 50px; padding: 0 16px; border-radius: 99px; font-weight: 700; font-size: 17px; text-decoration: none; text-align: center; border: 1.5px solid var(--edge); }
.btn.go { background: var(--blue); color: #0a0c11; border-color: var(--blue); }
.acts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
.two .btn { padding: 0 8px; font-size: 16px; }
.links { display: flex; justify-content: space-between; }
.link { min-height: 46px; color: var(--soft); font-size: 15px; font-weight: 500; text-decoration: underline; text-decoration-color: var(--edge); text-underline-offset: 5px; }
.warn { margin-top: 12px; padding: 12px 14px; background: var(--pink); color: #0a0c11; border-radius: 12px; font-weight: 550; font-size: 15px; }
.warn a { font-weight: 700; }

.auto { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-top: 12px; padding: 4px 14px; min-height: 52px; background: var(--lift); border-radius: 12px; font-size: 15px; font-weight: 550; }
.auto button { flex: none; min-height: 44px; font-weight: 650; text-decoration: underline; text-underline-offset: 4px; }
#auto .btn { margin-top: 14px; width: 100%; }

.done .row { display: grid; grid-template-columns: 96px 1fr; gap: 16px; align-items: center; }
.done .row .pic { margin: 0 !important; height: 120px !important; border-radius: 12px; }
.done .row .pic::after, .done .row .len { display: none !important; }
#today .done .pic .words { padding: 8px; }
.done h3 { font-size: 21px; font-weight: 650; line-height: 1.25; margin-bottom: 4px; }

/* sections */
section { margin-top: 48px; }
#today { margin-top: 0; }
.strip-name { margin-top: 20px; font-size: 17px; font-weight: 650; }
h2 { font-size: 25px; font-weight: 700; font-stretch: 108%; letter-spacing: -.025em; line-height: 1.2; }
.strip { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding: 0 16px; margin: 10px -16px 0; padding: 0 16px 4px; scrollbar-width: none; }
.strip::-webkit-scrollbar { display: none; }
.strip button { flex: none; width: 124px; scroll-snap-align: start; }
.strip .pic { height: 155px; border-radius: 12px; }
.strip b { display: block; font-size: 15px; font-weight: 600; margin-bottom: 6px; }
.strip small { display: block; font-size: 14px; color: var(--soft); margin-top: 6px; }
.strip b + small { margin: -6px 0 6px; }

/* the schedule */
.kind + .kind { margin-top: 22px; padding-top: 20px; border-top: 1px solid var(--rule); }
.kind h3 { font-size: 21px; font-weight: 700; letter-spacing: -.01em; }
.sheet select { height: 48px; border-radius: 12px; margin-top: 5px; }
.week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; margin-top: 10px; }
.week button { min-height: 46px; border-radius: 10px; border: 1.5px solid var(--edge); font-size: 14px; font-weight: 600; text-align: center; }
.week button[aria-pressed=true] { background: var(--white); color: #0a0c11; border-color: var(--white); }
.sum { margin-top: 22px; padding: 14px; background: var(--night); border-radius: 12px; font-size: 15px; }
.sum p + p { margin-top: 8px; color: var(--soft); }
.sum .hot { color: var(--pink); }

.res { margin-top: 22px; }
.res li { list-style: none; border-top: 1px solid var(--rule); }
.res li > button { width: 100%; display: grid; grid-template-columns: 72px 1fr; gap: 14px; align-items: center; padding: 12px 0; }
.res .pic { height: 88px; border-radius: 10px; }
.res .len { display: none; }
.res .line { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 15px; }
.res b { font-size: 19px; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }

.pills { display: flex; gap: 6px; overflow-x: auto; margin: 14px -16px 0; padding: 0 16px; scrollbar-width: none; }
.pills button { flex: none; min-height: 44px; padding: 0 15px; border-radius: 99px; color: var(--soft); font-weight: 550; font-size: 15px; background: var(--lift); }
.pills button[aria-pressed=true] { background: var(--pink); color: #0a0c11; font-weight: 650; }
.sel { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
select { width: 100%; height: 44px; padding: 0 8px 0 12px; background: var(--night); border: 1.5px solid var(--edge); border-radius: 99px; font-size: 16px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin: 14px -16px 0; }
.grid button { display: block; }
.grid .pic { aspect-ratio: 4/5; }
.grid .num { padding: 5px 4px 10px 8px; font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 1.3; }
.grid .num span { display: block; font-weight: 400; color: var(--soft); font-size: 13px; }
.more { width: 100%; margin-top: 8px; }
.none { padding: 28px 16px; text-align: center; color: var(--soft); grid-column: 1/-1; }
.foot { margin: 48px 0 40px; padding-top: 18px; border-top: 1px solid var(--rule); }
.foot .btn { margin: 14px 0 22px; }

/* sheet */
.shade { position: fixed; inset: 0; z-index: 20; background: rgba(4,5,8,.72); display: flex; align-items: flex-end; justify-content: center; }
.sheet { width: 100%; max-width: 520px; max-height: 90svh; overflow-y: auto; overscroll-behavior: contain; background: var(--lift); border-radius: 22px 22px 0 0; padding: 8px 16px calc(20px + env(safe-area-inset-bottom)); }
.sheet .bar { display: flex; align-items: center; justify-content: space-between; min-height: 48px; font-weight: 650; }
.sheet .x { width: 44px; height: 44px; display: grid; place-items: center; margin-right: -10px; }
.sheet .pic { height: 24svh; border-radius: 14px; background: var(--rule); }
.sheet .why { font-size: 19px; margin: 14px 0 0; }
.sheet .full { font-size: 15px; color: var(--soft); white-space: pre-line; overflow-wrap: anywhere; }
.sheet .btn { width: 100%; margin-top: 10px; }
.sheet .acts .btn { margin: 0; font-size: 16px; font-weight: 600; }
.sheet .btn:disabled { opacity: .4; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
.chips button { min-height: 44px; padding: 0 14px; border-radius: 99px; border: 1.5px solid var(--edge); font-size: 15px; font-weight: 550; }
.chips button[aria-pressed=true] { background: var(--white); color: #0a0c11; border-color: var(--white); }
.chips .hint { border-style: dashed; border-color: var(--pink); color: var(--pink); }
.toast { position: fixed; z-index: 30; left: 50%; top: 6px; transform: translateX(-50%); width: min(488px, calc(100% - 32px)); display: flex; align-items: center; justify-content: space-between; gap: 14px; background: var(--white); color: #0a0c11; border-radius: 14px; padding: 6px 16px; min-height: 52px; font-weight: 550; font-size: 15px; }
.toast button { font-weight: 700; min-height: 44px; text-decoration: underline; text-underline-offset: 3px; }

.pic img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; }
.sheet .pic img { object-fit: contain; object-position: center; }
.gone { opacity: .55; pointer-events: none; }
.load { padding: 64px 0; text-align: center; color: var(--soft); }
.load .btn { margin: 18px auto 0; width: 200px; }
.res .when { display: block; font-size: 14px; color: var(--soft); }
.res .gain { display: block; margin: 1px 0; }
.res .plain { display: block; font-weight: 600; line-height: 1.3; margin: 2px 0; }
.typical { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
.typical b { display: block; font-size: 25px; font-weight: 700; font-stretch: 108%; letter-spacing: -.03em; line-height: 1.2; font-variant-numeric: tabular-nums; }
.typical span { display: block; font-size: 14px; color: var(--soft); }
.best { margin-top: 18px; }
.edit { display: grid; grid-template-columns: 1fr auto; gap: 8px; margin-top: 10px; }
.sheet input { width: 100%; min-height: 48px; padding: 0 14px; background: var(--night); border: 1.5px solid var(--edge); border-radius: 12px; font-size: 16px; color-scheme: dark; }
.sheet .edit .btn { width: auto; margin: 0; min-height: 48px; font-size: 15px; }
.sheet label { display: block; margin-top: 12px; font-size: 15px; }
.sheet label input { margin-top: 5px; }
.facts { margin-top: 12px; }
.facts div { display: flex; justify-content: space-between; gap: 16px; padding: 9px 0; border-top: 1px solid var(--rule); font-size: 15px; }
.facts dt { color: var(--soft); } .facts dd { text-align: right; overflow-wrap: anywhere; }
.err { margin-top: 12px; color: var(--pink); font-size: 15px; }
#sheet:empty ~ #toast .toast { top: auto; bottom: calc(16px + env(safe-area-inset-bottom)); }
::slotted(section) { margin-top: 48px !important; }`;
  const TYPES = ["photo", "video"], NAME = { photo: "Photo", video: "Video" };
  const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MOST = 3, FIRST_TIME = { photo: "17:00", video: "09:00" };
  const LIST = { provenHits: "Proven hit", hiddenGems: "Hidden gem" };
  const ICON = {
    photo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M3.5 17l5-4.5 3.5 3 3.5-3.5 5 5"/></svg>',
    video: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M10 9l5 3-5 3z"/></svg>',
  };
  const COLUMNS = { id: "Post ID", link: "Link", date: "Date", text: "Text", views: "Views", likes: "Likes", replies: "Replies", reposts: "Reposts", quotes: "Quotes", bookmarks: "Bookmarks", mediaViews: "Media views" };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const n = (v) => (v == null ? "Missing" : v.toLocaleString("en-US"));
  const short = (v) => (v == null ? "Missing" : v >= 10000 ? Math.round(v / 1000) + "K" : v >= 1000 ? (v / 1000).toFixed(1) + "K" : String(v));
  const pct = (v) => (v == null ? "Missing" : (v * 100).toFixed(1) + "%");
  const add = (day, k) => new Date(Date.parse(day) + k * 864e5).toISOString().slice(0, 10);
  const say = (day, o) => new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", ...o });
  const md = (day) => say(day, { month: "short", day: "numeric" });
  const long = (day) => say(day, { weekday: "long", month: "long", day: "numeric" });
  const clock = (at) => new Date(at).toLocaleTimeString("en-US", { timeZone: "America/Denver", hour: "numeric", minute: "2-digit" });
  const clockNow = () => new Date().toLocaleTimeString("en-GB", { timeZone: "America/Denver", hour: "2-digit", minute: "2-digit" });
  const and = (list) => (list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list.at(-1));
  const hour = (t) => { const [h, m] = t.split(":").map(Number); return (h % 12 || 12) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? " AM" : " PM"); };
  const https = (u) => (/^https:\/\//.test(u || "") ? esc(u) : "");
  const smaller = (u) => (/^https:\/\/pbs\.twimg\.com\/[^?]+$/.test(u) ? u + "?name=small" : u);

  function mount(host, { server, token, signedOut }) {
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style><main><div class="load" id="load" role="status">Loading…</div><div id="all" hidden>
      <section id="today"></section>
      <section><h2>Next up</h2><p class="soft small" id="nextsay"></p>${TYPES.map((t) => `<h3 class="strip-name" id="name-${t}"></h3><div class="strip" id="strip-${t}"></div>`).join("")}<div class="acts two"><button class="btn" data-do="plan">Schedule</button><button class="btn" data-do="oneDay">Change one day</button></div></section>
      <section id="auto" hidden></section>
      <section><h2>Results</h2><div id="results"></div></section>
      <section id="library"><h2>Library</h2>
        <div class="pills" id="lists"></div>
        <div class="sel">
          <select id="type" aria-label="Type"><option value="">All types</option><option value="photo">Photos</option><option value="video">Videos</option></select>
          <select id="tag" aria-label="Tag"></select>
          <select id="sort" aria-label="Sort by"><option value="best">Best first</option><option value="new">Newest</option><option value="views">Most views</option><option value="rate">Best engagement</option><option value="likes">Most likes</option></select>
        </div>
        <div class="grid" id="grid"></div>
        <button class="btn more" id="more" data-do="more"></button>
        <button class="link" data-do="tags">Edit tags</button>
      </section>
      <slot></slot>
      <div class="foot">
        <h2>Numbers</h2>
        <p class="soft" id="exact"></p>
        <button class="btn" data-do="import">Import a new export</button>
        <input type="file" id="file" accept=".csv,text/csv" hidden>
        <p class="soft small">Engagement is likes, replies, and double the reposts, quotes and bookmarks, divided by views.</p>
        <button class="link" data-do="backup">Download a backup</button>
      </div></div></main><div id="sheet"></div><div id="toast" role="status"></div>`;
    const $ = (id) => root.getElementById(id);
    let S = null, P = {}, view, opened, picked, draft, open, from, timer, busy = false, asked = 0;
    const forget = () => { S = null; P = {}; view = { list: "provenHits", all: false, results: false }; opened = null; picked = null; draft = null; open = null; };
    forget();

    async function call(path, body) {
      const login = token();
      const r = await fetch(server + path, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + login }, body: JSON.stringify(body || {}) });
      if (token() !== login) throw new Error("changed");
      if (r.status === 401) { signedOut(); throw new Error("changed"); }
      if (!r.ok) throw new Error("server " + r.status);
      return r.json();
    }
    function take(s) { S = s; P = Object.fromEntries(s.posts.map((p) => [p.id, p])); draw(); }

    // ---------- pieces ----------
    const len = (p) => {
      if (p.type !== "video") return p.count > 1 ? `<span class="len">${p.count} photos</span>` : "";
      if (p.ms == null) return "";
      const s = Math.round(p.ms / 1000);
      return `<span class="len">${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}</span>`;
    };
    // The words sit behind the picture, and show if it can't load.
    const inside = (p, now) => `<span class="words">${ICON[p.type]}<em>${p.type === "video" ? "Video" : "Photo"}</em></span>${https(p.thumb) ? `<img src="${https(smaller(p.thumb))}" alt="" referrerpolicy="no-referrer" decoding="async"${now ? "" : ' loading="lazy"'}>` : ""}${len(p)}`;
    const pic = (p) => `<span class="pic">${inside(p)}</span>`;
    const kind = (p) => (p.list ? `<span class="dot ${p.list === "hiddenGems" ? "gem" : ""}"></span>${LIST[p.list]}` : p.type === "video" ? "Video" : "Photo");
    const stats = (p) => `<div class="stats"><div><b>${n(p.views)}</b><span>Views</span></div><div><b>${n(p.likes)}</b><span>Likes</span></div><div><b>${n(p.reposts)}</b><span>Reposts</span></div><div><b>${pct(p.rate)}</b><span>Engagement</span></div></div>`;
    const lastRepost = (id) => S.reposts.findLast((r) => r.id === id);
    const warn = (p) => { const r = lastRepost(p.id); return r ? `<p class="warn">You reposted this on ${md(r.day)}. Undo that repost on X first, or the new one won't go through.</p>` : ""; };
    const why = (p) => esc(p.why || (S.queues[p.type].some((x) => x.own && x.id === p.id) ? "Your own choice" : `One of your next best ${p.type}s`));
    const link = (p, cls = "", extra = "") => `<a class="btn ${cls}" href="${https(p.url)}" target="_blank" rel="noopener" ${extra}>Open on X</a>`;
    const typeOf = (id) => P[id].type;
    // A place is a day and a time in the schedule, with the post that has it. One without a time only goes out by hand.
    const ofToday = (t) => S.queues[t].filter((q) => q.day === S.today), later = (t) => S.queues[t].filter((q) => q.day > S.today);
    const isToday = (id) => !!P[id] && ofToday(typeOf(id)).some((q) => q.id === id);
    const tomorrow = (day) => day === add(S.today, 1);
    const when = (q) => (q.day === S.today ? "today" : tomorrow(q.day) ? "tomorrow" : "on " + say(q.day, { weekday: "long", month: "short", day: "numeric" })) + (q.time ? " at " + hour(q.time) : "");
    const upcoming = () => TYPES.flatMap((t) => S.queues[t].filter((q) => q.id && q.time && (q.day > S.today || q.time > clockNow())).map((q) => ({ ...q, t }))).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time))[0];

    // ---------- the schedule ----------
    // A rule is { every, from, times } or { on, times }. The server's schedule.js has the same two lines.
    const usual = (rule, day) => ((rule.on ? rule.on.includes(new Date(day).getUTCDay()) : day >= rule.from && Math.round((Date.parse(day) - Date.parse(rule.from)) / 864e5) % rule.every === 0) ? rule.times : []);
    const timesOn = (t, day) => S.schedule.days[day]?.[t] ?? usual(S.schedule[t], day);
    const often = (rule) => (rule.on ? "every " + and(rule.on.map((d) => WEEK[d])) : rule.every === 1 ? "every day" : rule.every === 7 ? "once a week" : `every ${rule.every} days`);
    const says = (t, rule = S.schedule[t]) => (rule.times.length ? `${NAME[t]}s ${often(rule)} at ${and(rule.times.map(hour))}` : `No ${t}s`);

    // ---------- automatic reposts ----------
    const TROUBLE = {
      credits: "This repost didn't go out because your X credits ran out. Add some at console.x.com, or repost it yourself.",
      already: "This repost didn't go out because you've already reposted this post. Undo that on X, then repost it yourself.",
      refused: "X turned down this repost. Check the post on X, or repost it yourself.",
      busy: "X didn't answer after three tries. Check whether this repost went out before doing it yourself.",
    };
    // The line under one of today's picks.
    function autoLine(t, q) {
      const a = S.auto.today[t][q.time], skip = (words) => `<button data-do="autoSkip" data-q="${t}" data-time="${q.time}">${words}</button>`;
      if (S.auto.on && !q.time) return '<div class="auto"><span>You chose this one, so it won\'t go out by itself</span></div>';
      if (!a) return "";
      if (a.problem) return `<p class="warn">${TROUBLE[a.problem] || TROUBLE.refused}</p>`;
      if (a.is === "set") return `<div class="auto"><span>Goes out by itself at ${hour(q.time)}</span>${skip("Not today")}</div>`;
      if (a.is === "skipped") return `<div class="auto"><span>Won't go out by itself today</span>${skip("Undo")}</div>`;
      if (a.is !== "over") return "";
      // It waits for the next free place after today, behind any others that are left over.
      const next = later(t)[ofToday(t).filter((x) => x.time < q.time && S.auto.today[t][x.time]?.is !== "set").length];
      return `<div class="auto"><span>${next ? `Goes out by itself ${when(next)}` : "Won't go out by itself today"}</span></div>`;
    }
    function drawAuto() {
      const a = S.auto;
      $("auto").hidden = false;
      const off = '<div class="links"><button class="link" data-do="disconnect">Disconnect X</button></div>';
      $("auto").innerHTML = "<h2>Automatic reposts</h2>" + (a.ended ? '<p class="warn">X ended the sign-in, so automatic reposts are off. Connect X again.</p>' : "") + (
        !a.ready ? '<p class="soft">Not set up yet. The server still needs the keys from your X app.</p>'
        : !a.handle ? '<p class="soft">Your photos and videos can go out by themselves, on your schedule. Connect X first, then turn it on.</p><button class="btn" data-do="connect">Connect X</button>'
        : a.on ? `<p class="soft">On for @${esc(a.handle)}. ${TYPES.map((t) => says(t)).join(". ")}.</p><button class="btn" data-do="autoOff">Turn off</button>${off}`
        : `<p class="soft">Off. X is connected as @${esc(a.handle)}.</p><button class="btn" data-do="autoAsk">Turn on</button>${off}`);
    }
    const auto = (path, body) => work(async () => { asked++; S.auto = (await call(path, body)).auto; draw(); return S.auto; });

    // ---------- sections ----------
    function draw() {
      const left = TYPES.flatMap((t) => ofToday(t).map((q) => ({ t, q }))).sort((a, b) => !a.q.id - !b.q.id || (a.q.time || "").localeCompare(b.q.time || ""));
      const done = S.reposts.filter((r) => r.day === S.today && P[r.id]), next = upcoming();
      $("today").innerHTML = `<header><h1>Today</h1><p>${long(S.today)}</p></header>`
        + [...left.map(({ t, q }) => drawPick(t, q)), ...done.map(drawDone)].map((html) => `<div class="pick">${html}</div>`).join("")
        + (left.length || done.length ? "" : `<h2>Nothing planned today</h2><p class="soft" style="margin-top:6px">${next ? `Next is a ${next.t} ${when(next)}. ` : ""}You can still choose any post from the library.</p>`);
      for (const t of TYPES) {
        const next = later(t), days = next.map((q) => ({ q, i: S.queues[t].indexOf(q) })).filter(({ q }) => q.id);
        $("name-" + t).textContent = next.length && !days.length ? `No more ${t}s can be suggested in the next two weeks` : says(t);
        $("strip-" + t).innerHTML = days.map(({ q, i }) => { const x = P[q.id]; return `<button data-do="day" data-q="${t}" data-i="${i}"><b>${tomorrow(q.day) ? "Tomorrow" : say(q.day, { weekday: "short", day: "numeric" })}</b><small>${hour(q.time)}</small>${pic(x)}<small>${kind(x)}<br>${short(x.views)} views</small></button>`; }).join("");
      }
      const changed = Object.keys(S.schedule.days).filter((d) => d >= S.today).sort();
      $("nextsay").textContent = "Tap a post to swap or move it." + (changed.length ? ` Different just for ${and(changed.map((d) => (d === S.today ? "today" : md(d))))}.` : "");
      $("exact").textContent = S.exactFrom ? `Exact from your X export for posts since ${say(S.exactFrom, { month: "long", day: "numeric" })}. Older posts use X's API numbers.` : "These are X's API numbers. Import an export for exact ones.";
      drawAuto();
      drawResults();
      const keep = $("tag").value;
      $("tag").innerHTML = '<option value="">All tags</option>' + S.tags.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("");
      $("tag").value = S.tags.some((t) => t.id === keep) ? keep : "";
      drawLibrary();
    }

    function drawPick(t, q) {
      const p = P[q.id];
      if (!p) return `<h2>${NAME[t]}</h2><p class="soft" style="margin-top:6px">Nothing to suggest for ${hour(q.time)}. You can still choose any ${t} from the library.</p>`;
      return `<div class="pic">${inside(p, true)}
          <div class="over a"><h2>${NAME[t]}</h2>${q.time ? `<p>at <button class="at" data-do="plan" aria-label="Change the schedule. This ${t} is at ${hour(q.time)}">${hour(q.time)}</button></p>` : ""}</div>
          <div class="over b"><p class="small">${kind(p)}</p><p class="why">${why(p)}</p></div></div>
        ${S.auto.on ? "" : warn(p)}${autoLine(t, q)}${stats(p)}<p class="cap">${esc(p.text)}</p>
        <div class="acts">${link(p, opened === p.id ? "" : "go", `data-do="open" data-id="${p.id}"`)}<button class="btn ${opened === p.id ? "go" : ""}" data-do="done" data-id="${p.id}">Done</button></div>
        <div class="links"><button class="link" data-do="skip" data-id="${p.id}" data-time="${q.time || ""}">Skip for now</button><button class="link" data-do="never" data-id="${p.id}">Never repost</button></div>`;
    }
    const drawDone = (r) => `<div class="done"><div class="row">${pic(P[r.id])}<div><h3>${NAME[typeOf(r.id)]} reposted at ${clock(r.at)}</h3><p class="soft">It can come back in ${S.rest} days.</p></div></div>
        <div class="links"><button class="link" data-do="undone" data-id="${r.id}">I didn't repost it</button></div></div>`;

    // ---------- how reposts did ----------
    const resultOf = (r) => S.results && S.results.list[r.id + " " + r.at];
    const plus = (v) => (v == null ? "Missing" : (v > 0 ? "+" : v < 0 ? "\u2212" : "") + Math.abs(v).toLocaleString("en-US"));
    const many = (v, one) => plus(v) + " " + one + (Math.abs(v) === 1 ? "" : "s");
    const middle = (list) => { const v = list.filter((x) => x != null).sort((a, b) => a - b), m = v.length >> 1; return !v.length ? null : v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2); };
    const versus = (t, p) => `${t >= 0.95 && t < 1.05 ? "About the same as" : t.toFixed(1) + "x"} your typical ${p.type} repost`;
    const finished = () => S.reposts.map((r) => ({ r, p: P[r.id], x: resultOf(r) })).filter(({ p, x }) => p && x && x.is === "done" && x.views != null);
    const dayOf = (iso) => new Date(iso).toLocaleDateString("en-US", { timeZone: "America/Denver", weekday: "short", month: "short", day: "numeric" });
    const waits = (x) => ({
      starting: S.results.connected ? "Saving its starting numbers" : "Connect X below to measure it",
      waiting: S.results.connected ? `Result due ${dayOf(x.due)}, ${clock(x.due)}` : "Connect X below to get its result",
      nostart: "Not measured. Its starting numbers weren't saved.",
      missed: "Not measured. X couldn't be reached in time.",
      limit: `Not measured. Only the first ${S.results.limit} reposts are.`,
      gone: "Not measured. X no longer shows this post.",
    })[x.is];

    function drawResults() {
      const rows = S.reposts.filter((r) => P[r.id]).reverse(), R = S.results;
      if (!rows.length) { $("results").innerHTML = `<p class="soft" style="margin-top:8px">Your reposts show up here${R ? `, with the views and likes each one gained after ${R.days} days` : " after your first Done"}.</p>`; return; }
      const done = finished(), of = (type) => done.filter(({ p }) => p.type === type), types = ["photo", "video"].filter((t) => of(t).length);
      const typical = (list) => middle(list.map(({ x }) => x.views));
      const short = R ? ["photo", "video"].filter((t) => of(t).length < R.needed) : [];
      const intro = !R ? "" : `<p class="soft small" style="margin-top:4px">Views and likes gained in the ${R.days} days after each repost.</p>`
        + (types.length ? `<div class="typical">${types.map((t) => `<div><span>Typical ${t} repost</span><b>${plus(typical(of(t)))}</b><span>views, from ${of(t).length} result${of(t).length === 1 ? "" : "s"}</span></div>`).join("")}</div>` : "")
        + `<p class="soft small" style="margin-top:12px">${!short.length ? "Posts that do well when reposted move up your rankings, and weak ones move down." : `Results start changing your ${short.length === 2 ? "" : short[0] + " "}rankings after ${R.needed} ${short.length === 2 ? "of each type" : short[0] + " results"}.`}</p>`;
      const row = (r) => {
        const p = P[r.id], x = resultOf(r), ok = x && x.is === "done", t = ok && x.views != null && of(p.type).length >= R.needed && typical(of(p.type)) > 0 ? Math.max(x.views, 0) / typical(of(p.type)) : null;
        return `<li><button data-do="post" data-id="${p.id}">${pic(p)}<span><span class="when">${say(r.day, { weekday: "short", month: "short", day: "numeric" })}, ${clock(r.at)}</span>${
          ok ? `<span class="gain"><b>${many(x.views, "view")}</b></span><span class="soft small">${many(x.likes, "like")}${t == null ? "" : ". " + versus(t, p)}</span>`
          : x ? `<span class="plain">${waits(x)}</span><span class="soft small">${kind(p)}</span>` : `<span class="soft small">${kind(p)}</span>`}</span></button></li>`;
      };
      // Finished ones come first, because several are always still being measured. Show all has every repost by date.
      const open = rows.filter((r) => { const x = resultOf(r); return x && (x.is === "starting" || x.is === "waiting"); }), over = rows.filter((r) => !open.includes(r));
      const shown = view.results ? rows : (over.length ? over : rows).slice(0, 4), next = open.at(-1);
      const queued = !view.results && over.length && next ? `<p class="small" style="margin-top:16px">${open.length} still being measured. ${resultOf(next).is === "waiting" && R.connected ? `Next result ${dayOf(resultOf(next).due)}, ${clock(resultOf(next).due)}.` : ""}</p>` : "";
      $("results").innerHTML = `${intro}${queued}<ul class="res">${shown.map(row).join("")}</ul>
        ${view.results || rows.length > shown.length ? `<button class="btn more" data-do="results">${view.results ? "Show fewer" : `Show all ${rows.length}`}</button>` : ""}${compare(done, typical)}`;
    }
    // Which lists and tags do best, once there is enough to go on.
    function compare(done, typical) {
      if (done.length < 20) return "";
      const groups = [...Object.entries(LIST).map(([k, name]) => [name + "s", done.filter(({ p }) => p.list === k)]), ...S.tags.map((t) => [t.name, done.filter(({ p }) => p.tags.includes(t.id))])]
        .filter(([, list]) => list.length >= 3).map(([name, list]) => [name, typical(list), list.length]).sort((a, b) => b[1] - a[1]);
      return groups.length < 2 ? "" : `<h3 class="best">What reposts best</h3><dl class="facts">${groups.map(([name, v, k]) => `<div><dt>${esc(name)}, ${k} results</dt><dd>${many(v, "view")}</dd></div>`).join("")}</dl>`;
    }
    // Every repost of one post, for its sheet.
    function history(p) {
      const own = S.reposts.filter((r) => r.id === p.id).reverse();
      if (!S.results || !own.length) return "";
      const moves = p.times == null ? "" : p.times >= 1.05 ? `Its last repost got ${versus(p.times, p)}, so it ranks higher.` : p.times < 0.95 ? `Its last repost got ${versus(p.times, p)}, so it ranks lower.` : "";
      return `<dl class="facts">${own.map((r) => { const x = resultOf(r); return `<div><dt>Reposted ${md(r.day)}</dt><dd>${x.is === "done" ? `${many(x.views, "view")}, ${many(x.likes, "like")}` : waits(x)}${x.saved && x.startAt ? `<br><span class="soft small">Counted from ${dayOf(x.startAt)}, ${clock(x.startAt)}</span>` : ""}</dd></div>`; }).join("")}</dl>${moves ? `<p class="small" style="margin-bottom:12px">${moves}</p>` : ""}`;
    }

    function drawLibrary() {
      const count = (l) => S.posts.filter((p) => !l || p.list === l).length;
      $("lists").innerHTML = [["provenHits", "Proven hits"], ["hiddenGems", "Hidden gems"], ["", "All posts"]].map(([k, t]) => `<button data-do="list" data-k="${k}" aria-pressed="${view.list === k}">${t} ${count(k)}</button>`).join("");
      const type = $("type").value, tag = $("tag").value, sort = $("sort").value;
      const by = { new: (p) => Date.parse(p.at), views: (p) => p.views ?? -1, rate: (p) => p.rate ?? -1, likes: (p) => p.likes ?? -1, best: (p) => p.best }[sort];
      const found = S.posts.filter((p) => (!view.list || p.list === view.list) && (!type || p.type === type) && (!tag || p.tags.includes(tag))).sort((a, b) => by(b) - by(a));
      $("grid").innerHTML = (view.all ? found : found.slice(0, 9)).map((p) => `<button data-do="post" data-id="${p.id}">${pic(p)}<div class="num">${sort === "likes" ? short(p.likes) + " likes" : sort === "rate" ? pct(p.rate) : short(p.views) + " views"}<span>${p.never ? "Never repost" : lastRepost(p.id) ? "Reposted" : md(p.day)}</span></div></button>`).join("") || '<p class="none">No posts match. Try another tag or type.</p>';
      $("more").hidden = found.length <= 9;
      $("more").textContent = view.all ? "Show fewer" : `Show all ${found.length}`;
    }

    // ---------- sheets ----------
    function sheet(html, title) {
      const was = !!$("sheet").firstChild, y = was ? $("sheet").querySelector(".sheet").scrollTop : 0;
      const same = was && $("sheet").querySelector(".sheet").getAttribute("aria-label") === title;
      if (!was && html) from = root.activeElement;
      $("sheet").innerHTML = html ? `<div class="shade" data-do="close"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="bar"><span>${esc(title)}</span><button class="x" data-do="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>${html}</div></div>` : "";
      document.documentElement.style.overflow = html ? "hidden" : "";
      if (html) { $("sheet").querySelector(".x").focus({ preventScroll: true }); if (same) $("sheet").querySelector(".sheet").scrollTop = y; }
      else { open = null; if (from && from.isConnected) from.focus({ preventScroll: true }); from = null; }
    }
    function daySheet(id) {
      const t = typeOf(id), items = S.queues[t], i = items.findIndex((q) => q.id === id);
      if (i < 0) return sheet("");
      open = () => daySheet(id);
      const p = P[id], q = items[i];
      const earlier = i && items[i - 1].day === S.today && q.day !== S.today ? "Move to today" : "Move earlier";
      sheet(`${pic(p)}${warn(p)}<p class="why">${why(p)}</p>${stats(p)}
        <button class="btn go" data-do="swap" data-id="${id}" data-i="${i}">Swap for the next best</button>
        <div class="acts"><button class="btn" data-do="move" data-id="${id}" data-by="-1" ${i ? "" : "disabled"}>${earlier}</button><button class="btn" data-do="move" data-id="${id}" data-by="1" ${i >= items.length - 1 ? "disabled" : ""}>Move later</button></div>
        <div class="links"><button class="link" data-do="post" data-id="${id}">Post and tags</button><button class="link" data-do="never" data-id="${id}">Never repost</button></div>`, `${NAME[t]}, ${say(q.day, { weekday: "short", month: "short", day: "numeric" })}${q.time ? ", " + hour(q.time) : ""}`);
    }
    function postSheet(id) {
      const p = P[id];
      if (!p) return sheet("");
      open = () => postSheet(id);
      const t = p.type, now = isToday(id);
      const status = p.never ? "You chose never to repost this."
        : p.blocked.includes("dated") ? "Tagged Dated, so it isn't suggested."
        : p.blocked.includes("reposted recently") ? "Reposted in the last " + S.rest + " days, so it isn't suggested."
        : p.freeFrom ? `Posted ${md(p.day)}. It can be suggested from ${md(p.freeFrom)}.`
        : p.why ? p.why + "." : "Not in either list.";
      sheet(`${pic(p)}${warn(p)}<p class="why">${kind(p)}</p><p class="soft">${esc(status)}</p>${stats(p)}${history(p)}<p class="full">${esc(p.text)}</p>
        <div class="chips">${S.tags.map((t) => (p.hints.includes(t.id) ? `<button class="hint" data-do="tag" data-id="${id}" data-t="${esc(t.id)}">Add ${esc(t.name)}?</button>` : `<button data-do="tag" data-id="${id}" data-t="${esc(t.id)}" aria-pressed="${p.tags.includes(t.id)}">${esc(t.name)}</button>`)).join("")}</div>
        ${now ? "" : `<button class="btn go" data-do="use" data-id="${id}">${"Make it today's " + t}</button>`}
        ${link(p)}
        <div class="links"><button class="link" data-do="never" data-id="${id}">${p.never ? "Allow reposting again" : "Never repost"}</button><span class="link" style="text-decoration:none;display:flex;align-items:center">${md(p.day)}, ${p.label === "Exact" ? "exact numbers" : "API numbers"}</span></div>`, p.type === "video" ? "Video" : "Photo");
    }
    // Both sheets below change a copy, `draft`. Nothing is saved before Save.
    // Drawing again would close a phone's time wheel, so a changed time only updates the sums.
    const timeRows = (t, times, none) => (times.length ? times.map((time, i) => `<div class="edit"><input type="time" value="${esc(time)}" data-when="${t}" data-i="${i}" aria-label="${NAME[t]} ${i + 1}, Denver time" required>${times.length > 1 || none ? `<button class="btn" data-do="dropTime" data-q="${t}" data-i="${i}">Remove</button>` : "<span></span>"}</div>`).join("") : `<p class="soft" style="margin-top:8px">No ${t}s</p>`)
      + (times.length < MOST ? `<button class="link" data-do="addTime" data-q="${t}">Add ${times.length ? "another" : "a"} ${t}</button>` : "");
    function redraw(error) {
      const id = root.activeElement && root.activeElement.id;
      draft.day ? daySheetFor(error) : planSheet(error);
      if (id && $(id)) $(id).focus({ preventScroll: true });
    }
    const ruleOf = (d) => ({ ...(d.often === "on" ? { on: d.on } : { every: +d.often || 1, from: d.from }), times: d.often === "0" ? [] : [...d.times].sort() });
    function openPlan() {
      draft = Object.fromEntries(TYPES.map((t) => {
        const r = S.schedule[t], every = r.every || 1;
        const from = Array.from({ length: 7 }, (_, i) => add(S.today, i)).find((d) => !r.on && usual({ ...r, times: [1] }, d).length) || S.today;
        return [t, { often: !r.times.length ? "0" : r.on ? "on" : String(every), from, on: r.on || [1, 3, 5], times: r.times.length ? [...r.times] : [FIRST_TIME[t]] }];
      }));
      planSheet();
    }
    function planSheet(error = "") {
      open = () => planSheet();
      const options = [["0", "Never"], ["1", "Every day"], ...[2, 3, 4, 5, 6].map((k) => [String(k), `Every ${k} days`]), ["7", "Once a week"], ["on", "On chosen days"]];
      sheet(TYPES.map((t) => {
        const d = draft[t];
        return `<div class="kind"><h3>${NAME[t]}s</h3>
          <label>How often<select id="often-${t}">${options.map(([v, name]) => `<option value="${v}" ${v === d.often ? "selected" : ""}>${name}</option>`).join("")}</select></label>
          ${+d.often > 1 ? `<label>Starting<select id="from-${t}">${Array.from({ length: +d.often }, (_, i) => add(S.today, i)).map((day, i) => `<option value="${day}" ${day === d.from ? "selected" : ""}>${i ? (i === 1 ? "Tomorrow" : long(day)) : "Today"}</option>`).join("")}</select></label>` : ""}
          ${d.often === "on" ? `<div class="week">${WEEK.map((name, k) => `<button data-do="weekday" data-q="${t}" data-k="${k}" id="week-${t}-${k}" aria-pressed="${d.on.includes(k)}">${name}</button>`).join("")}</div>` : ""}
          ${d.often === "0" ? "" : `<p class="soft small" style="margin-top:12px">${d.times.length > 1 ? "Times" : "Time"} on those days, in Denver</p>${timeRows(t, d.times)}`}</div>`;
      }).join("") + `<div class="sum" id="sum">${sums()}</div>${error ? `<p class="err" role="alert">${esc(error)}</p>` : ""}
        <button class="btn go" data-do="savePlan">Save</button>`, "Schedule");
    }
    // What the draft adds up to: how many a week, what X charges, and whether there are enough posts.
    function sums() {
      const rate = Object.fromEntries(TYPES.map((t) => { const r = ruleOf(draft[t]); return [t, r.times.length * (r.on ? r.on.length / 7 : 1 / r.every)]; }));
      const all = rate.photo + rate.video, week = (t) => { const k = rate[t] * 7; return !k ? `no ${t}s` : `${k % 1 ? "about " : ""}${Math.round(k)} ${t}${Math.round(k) === 1 ? "" : "s"}`; };
      if (!all) return "<p>Nothing goes out, and you get no reminders.</p>";
      const cost = (each) => "$" + ((all * 365) / 12 * each).toFixed(2), few = TYPES.filter((t) => rate[t] * S.rest > S.ready[t]);
      return `<p>A week has ${and(TYPES.map(week))}.</p>
        <p>${S.auto.on ? "That costs" : "With automatic reposts on, that costs"} about ${cost(0.015)} a month from your X credits, and up to ${cost(0.025)} once posts repeat.</p>
        ${few.map((t) => `<p class="hot">You have ${S.ready[t]} ${t}s that can go out, and this uses ${Math.ceil(rate[t] * S.rest)} every ${S.rest} days. Some times would have nothing to send.</p>`).join("")}
        ${all > 2 ? '<p class="hot">X bans bulk or spammy reposting. Two a day or fewer is safer.</p>' : ""}`;
    }
    function openDay(day) {
      draft = { day, ...Object.fromEntries(TYPES.map((t) => [t, { times: [...timesOn(t, day)] }])) };
      daySheetFor();
    }
    function daySheetFor(error = "") {
      open = () => daySheetFor();
      const days = Array.from({ length: 14 }, (_, i) => add(S.today, i)), { day } = draft;
      sheet(`<p class="soft">Only this day changes. The rest of your schedule stays as it is.</p>
        <label>Day<select id="which">${days.map((d, i) => `<option value="${d}" ${d === day ? "selected" : ""}>${i ? (i === 1 ? "Tomorrow, " + md(d) : long(d)) : "Today"}${S.schedule.days[d] ? " (changed)" : ""}</option>`).join("")}</select></label>
        ${TYPES.map((t) => `<div class="kind" style="margin-top:20px"><h3>${NAME[t]}s</h3>${timeRows(t, draft[t].times, true)}</div>`).join("")}
        ${error ? `<p class="err" role="alert">${esc(error)}</p>` : ""}
        <button class="btn go" data-do="saveDay">Save</button>${S.schedule.days[day] ? '<button class="btn" data-do="usualDay">Back to the usual schedule</button>' : ""}`, "Change one day");
    }
    // Sends a whole schedule. The server checks it, and gives back the page's new state or what is wrong.
    const plan = (schedule, said) => work(async () => {
      if (!TYPES.every((t) => draft[t].times.every(Boolean))) return redraw("Fill in every time first.");
      asked++;
      const s = await call("/schedule", schedule);
      if (s.error) return redraw(s.error);
      take(s); sheet("");
      const next = upcoming();
      toast(`${said} ${next ? `Next is a ${next.t} ${when(next)}.` : "Nothing is planned."}`);
    });
    function autoSheet() {
      open = () => autoSheet();
      sheet(`<p>Reposts go out on X by themselves, on your schedule, until you turn this off. ${TYPES.map((t) => says(t)).join(". ")}.</p>
        <dl class="facts"><div><dt>Before each one</dt><dd>An alert an hour ahead, if reminders are on</dd></div><div><dt>To stop one</dt><dd>Tap Not today, or Skip for another one</dd></div><div><dt>Cost</dt><dd>About 1.5¢ each, from your X credits</dd></div><div><dt>Repeats</dt><dd>After ${S.rest} days. The older repost is undone first, for 1¢ more</dd></div></dl>
        <button class="btn go" data-do="autoOn">Turn on</button>`, "Automatic reposts");
    }
    function connectSheet(url) {
      open = null;
      sheet(`<p>X will ask you to let your app repost for you. Sign in there as the account you repost from, then come back here.</p>
        <p class="soft small" style="margin-top:10px">X charges your credits 1¢ to check the account. Nothing is reposted until you turn it on.</p>
        <a class="btn go" href="${https(url)}" target="_blank" rel="noopener" data-do="leave">Continue on X</a>`, "Connect X");
    }
    function tagSheet(error = "") {
      open = () => tagSheet();
      sheet(`${S.tags.map((t) => `<div class="edit"><input value="${esc(t.name)}" maxlength="24" aria-label="Tag name" data-t="${esc(t.id)}">${t.id === "dated" ? "<span></span>" : `<button class="btn" data-do="removeTag" data-t="${esc(t.id)}">Remove</button>`}</div>`).join("")}
        <div class="edit"><input id="newtag" maxlength="24" placeholder="New tag" aria-label="New tag"><button class="btn go" data-do="addTag">Add</button></div>
        ${error ? `<p class="err" role="alert">${esc(error)}</p>` : ""}
        <p class="soft small" style="margin-top:14px">Edit a name to rename it. Posts tagged Dated are never suggested, so that tag can't be removed.</p>`, "Tags");
    }
    function importSheet(r, error) {
      open = null;
      if (!r) return sheet(`<p class="soft">Download your post analytics from X, then choose the CSV file. Posts it covers get exact numbers. Your tags and repost history stay as they are.</p>${error ? `<p class="err" role="alert">${esc(error)}</p>` : ""}<button class="btn go" data-do="file">Choose file</button>`, "Import a new export");
      const cols = Object.entries(r.matched).filter(([k]) => k !== "text" && k !== "date" && k !== "mediaViews" && k !== "link");
      sheet(`<p>${n(r.found)} of the ${n(r.rows)} posts in this file are in your library.</p>
        <p class="soft small">The rest are replies, posts without a photo or video, or posts made after your library was last filled.</p>
        <dl class="facts">${r.range ? `<div><dt>Dates</dt><dd>${md(r.range.from)} to ${md(r.range.to)}, ${r.range.to.slice(0, 4)}</dd></div>` : ""}${cols.map(([k, v]) => `<div><dt>${COLUMNS[k]}</dt><dd>${v ? "from “" + esc(v) + "”" : "Not in the file"}</dd></div>`).join("")}</dl>
        ${r.problemCount ? `<p class="err">${esc(r.problems.slice(0, 5).join(" "))}${r.problemCount > 5 ? ` And ${r.problemCount - 5} more.` : ""}</p>` : ""}
        ${r.range ? "" : '<p style="margin-top:14px">The file name doesn\'t show which dates it covers. Add the dates you chose on X.</p><label>First day<input type="date" id="from"></label><label>Last day<input type="date" id="to"></label>'}
        ${error ? `<p class="err" role="alert">${esc(error)}</p>` : ""}
        <button class="btn go" data-do="save" ${r.found ? "" : "disabled"}>Use these numbers</button>`, "Check the export");
    }
    function toast(text, undo) {
      clearTimeout(timer);
      $("toast").innerHTML = `<div class="toast"><span>${esc(text)}</span>${undo ? `<button data-do="undo" data-rev="${undo}">Undo</button>` : ""}</div>`;
      timer = setTimeout(() => { $("toast").innerHTML = ""; }, 7000);
    }
    const top0 = () => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

    // ---------- changes ----------
    async function work(job) {
      if (busy) return null;
      busy = true;
      for (const id of ["all", "sheet"]) $(id).classList.add("gone");
      try { return await job(); } catch (e) {
        if (e.message !== "changed") { console.error(e); toast("That didn't save. Check your connection and try again."); }
        return null;
      } finally { busy = false; for (const id of ["all", "sheet"]) $(id).classList.remove("gone"); }
    }
    // Sends one change and shows what the server saved. Gives back null if nothing changed.
    const change = (what, more) => work(async () => {
      asked++;
      const s = await call("/act", { do: what, ...more });
      take(s);
      if (s.stale) { if (open) open(); toast("This page was out of date, so nothing changed. Try again."); return null; }
      return s;
    });

    const act = {
      open: (b) => { opened = b.dataset.id; setTimeout(() => S && draw(), 300); },
      done: async (b) => { const s = await change("done", { id: b.dataset.id }); if (s) top0(); },
      undone: async (b) => { opened = null; await change("undone", { id: b.dataset.id }); },
      skip: async (b) => { const { id, time } = b.dataset, t = typeOf(id), s = await change("skip", { id }); if (s) s.same ? toast("There's nothing else to suggest right now.") : toast(s.auto.today[t][time]?.is === "set" ? `Skipped. This one goes out at ${hour(time)}.` : "Skipped for now.", s.rev); },
      never: async (b) => {
        const id = b.dataset.id, off = P[id].never, s = await change("never", { id, on: !off });
        if (!s) return;
        if (off) return postSheet(id);
        sheet(""); toast("Won't be suggested again.", s.rev);
      },
      day: (b) => daySheet(S.queues[b.dataset.q][+b.dataset.i].id),
      swap: async (b) => {
        const { id } = b.dataset, t = typeOf(id), s = await change("swap", { id }), next = s && s.queues[t][+b.dataset.i];
        if (!s) return;
        next && next.id ? daySheet(next.id) : sheet("");
        s.same ? toast("There's nothing else to swap in right now.") : toast("Swapped.", s.rev);
      },
      move: async (b) => {
        const id = b.dataset.id, s = await change("move", { id, by: +b.dataset.by });
        if (!s) return;
        if (isToday(id)) { sheet(""); top0(); } else daySheet(id);
      },
      post: (b) => postSheet(b.dataset.id),
      use: async (b) => { const s = await change("use", { id: b.dataset.id }); if (s) { sheet(""); top0(); toast(`It's one of today's. The rest moved back.`, s.rev); } },
      tag: async (b) => { const { id, t } = b.dataset; if (await change("tag", { id, tag: t, on: !P[id].tags.includes(t) })) postSheet(id); },
      plan: () => openPlan(),
      oneDay: () => openDay(add(S.today, 1)),
      weekday: (b) => { const d = draft[b.dataset.q], k = +b.dataset.k; d.on = d.on.includes(k) ? d.on.filter((x) => x !== k) : [...d.on, k].sort(); redraw(); },
      dropTime: (b) => { draft[b.dataset.q].times.splice(+b.dataset.i, 1); redraw(); },
      addTime: (b) => {
        const { times } = draft[b.dataset.q], mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
        const free = [FIRST_TIME[b.dataset.q], "09:00", "17:00", "13:00", "20:00", "11:00", "15:00"].filter((t) => times.every((x) => Math.abs(mins(x) - mins(t)) >= 60));
        times.push((draft.day === S.today && free.find((t) => t > clockNow())) || free[0]); times.sort(); redraw();
      },
      savePlan: () => plan({ ...Object.fromEntries(TYPES.map((t) => [t, ruleOf(draft[t])])), days: S.schedule.days }, "Saved."),
      saveDay: () => {
        const { day } = draft, times = Object.fromEntries(TYPES.map((t) => [t, [...draft[t].times].sort()]));
        const late = day === S.today && TYPES.flatMap((t) => times[t].filter((x) => x && x <= clockNow() && !timesOn(t, day).includes(x)))[0];
        if (late) return redraw(`${hour(late)} has already gone by today.`);
        return plan({ ...S.schedule, days: { ...S.schedule.days, [day]: times } }, `Saved for ${day === S.today ? "today" : md(day)} only.`);
      },
      usualDay: () => { const { [draft.day]: gone, ...days } = S.schedule.days; return plan({ ...S.schedule, days }, "Back to the usual schedule."); },
      autoSkip: async (b) => { const { q: t, time } = b.dataset, skip = S.auto.today[t][time].is !== "skipped", a = await auto("/auto", { type: t, time, skip }); if (a) toast(skip ? `This ${t} stays here for later.` : `It goes out at ${hour(time)}.`); },
      autoAsk: () => autoSheet(),
      autoOn: async () => { const a = await auto("/auto", { on: true }); if (a) { sheet(""); const next = upcoming(); toast(next ? `On. Next is a ${next.t} ${when(next)}.` : "On. Nothing is planned yet."); } },
      autoOff: async () => { if (await auto("/auto", { on: false })) toast("Automatic reposts are off."); },
      connect: async () => { const r = await work(() => call("/x/connect")); if (r) connectSheet(r.url); },
      leave: () => setTimeout(() => sheet(""), 300),
      disconnect: async () => { if (await auto("/x/disconnect")) toast("X is disconnected."); },
      tags: () => tagSheet(),
      addTag: async () => { const s = await change("addTag", { name: $("newtag").value }); if (s) tagSheet(s.error); },
      removeTag: async (b) => { const s = await change("removeTag", { tag: b.dataset.t }); if (s) { tagSheet(s.error); if (!s.error) toast("Tag removed.", s.rev); } },
      list: (b) => { view.list = b.dataset.k; view.all = false; drawLibrary(); },
      more: () => { view.all = !view.all; drawLibrary(); if (!view.all) $("library").scrollIntoView(); },
      results: () => { view.results = !view.results; drawResults(); },
      import: () => importSheet(),
      file: () => $("file").click(),
      save: () => work(async () => {
        const days = $("from") ? { from: $("from").value, to: $("to").value } : {};
        if ($("from") && !(days.from && days.to)) return importSheet(picked.read, "Add both dates.");
        asked++;
        const r = await call("/import", { ...picked.file, ...days, save: true });
        if (r.error) return importSheet(picked.read, r.error);
        picked = null; sheet(""); take(r.state); toast(`Saved. ${r.found} ${r.found === 1 ? "post is" : "posts are"} covered by this export.`);
      }),
      backup: () => work(async () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(await call("/backup"), null, 2)], { type: "application/json" }));
        Object.assign(document.createElement("a"), { href: url, download: `reposts-backup-${S.today}.json` }).click();
        setTimeout(() => URL.revokeObjectURL(url), 6e4);
      }),
      undo: async (b) => { $("toast").innerHTML = ""; const s = await change("undo", { rev: +b.dataset.rev }); if (s) sheet(""); },
      close: () => sheet(""),
      retry: () => load(),
    };
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-do]");
      if (!b || busy || (b.classList.contains("shade") && e.target !== b)) return;
      act[b.dataset.do](b);
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("sheet").firstChild && !busy) sheet(""); });
    // A picture that can't load is tried once at its full address, then left out.
    root.addEventListener("error", (e) => {
      const i = e.target;
      if (i.tagName !== "IMG") return;
      if (i.src.endsWith("?name=small")) i.src = i.src.slice(0, -11); else i.remove();
    }, true);
    root.addEventListener("change", async (e) => {
      const el = e.target;
      if (["type", "tag", "sort"].includes(el.id)) { view.all = false; drawLibrary(); }
      else if (el.dataset.when) { draft[el.dataset.when].times[+el.dataset.i] = el.value; if ($("sum")) $("sum").innerHTML = sums(); }
      else if (el.id === "which") openDay(el.value);
      else if (/^(often|from)-/.test(el.id)) {
        const [what, t] = el.id.split("-"), d = draft[t];
        d[what] = el.value;
        if (what === "often" && d.from >= add(S.today, +el.value || 1)) d.from = S.today;
        redraw();
      }
      else if (el.id === "file" && el.files[0]) {
        const f = el.files[0];
        await work(async () => {
          if (f.size > 3e6) return importSheet(null, "That file is too big to be a post export.");
          const file = { name: f.name, text: await f.text() }, r = await call("/import", file);
          if (r.error) return importSheet(null, r.error);
          picked = { file, read: r }; importSheet(r);
        });
        el.value = "";
      } else if (el.dataset.t && el.tagName === "INPUT") {
        const s = await change("renameTag", { tag: el.dataset.t, name: el.value });
        if (s) { tagSheet(s.error); if (!s.error) toast("Renamed.", s.rev); }
      }
    });

    async function load() {
      const mine = ++asked;
      if (!S) $("load").textContent = "Loading…";
      try {
        const s = await call("/state");
        // A change made while this was on its way is newer, so it wins.
        if (mine !== asked) return;
        take(s);
        $("load").hidden = true; $("all").hidden = false;
      } catch (e) {
        if (e.message === "changed" || mine !== asked) return;
        console.error(e);
        if (S) toast("The latest picks didn't load. Check your connection.");
        else $("load").innerHTML = 'Your picks didn\'t load. Check your connection.<button class="btn" data-do="retry">Try again</button>';
      }
    }
    function clear() {
      asked++; forget(); clearTimeout(timer);
      sheet("");
      for (const id of ["toast", "today", ...TYPES.map((t) => "strip-" + t), "results", "grid", "lists", "tag"]) $(id).innerHTML = "";
      $("exact").textContent = "";
      $("all").hidden = true; $("load").hidden = false; $("load").textContent = "Loading…";
    }
    return { load, clear };
  }
  return { mount, CSS };
})();
