// The Plan view: what goes out next, clips from Videos that are ready to post, what was posted, and ideas.
// Planner.mount(element, { server, videos, token, signedOut, results }) sets it up. load() draws the screen the address asks for,
// clear() forgets everything, keep() holds unsaved writing through a reload. results() gives the numbers of each post on X.
// It looks like Reposts and uses the same styles, so reposts.js has to load first.
// Its screens use addresses that start with #plan, so the back button works inside it.
window.Planner = (() => {
  "use strict";
  const CSS = Reposts.CSS + `
.pic.shot img { object-position: 50% 25%; }
.pic.open { background: none; border: 1.5px dashed var(--edge); color: var(--blue); }
.pic.open .words { color: var(--blue); font-weight: 600; }
.dot.draft { background: var(--edge); } .dot.posted { background: var(--blue); } .dot.ready { background: var(--pink); }
.strip small { overflow-wrap: anywhere; }
.strip .name, .grid .name { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; color: var(--white); }
.strip button > small.name { margin-top: 1px; }
#today .res .pic { margin: 0; height: 88px; } #today .res .pic::after { display: none; } #today .res .pic .words { padding: 8px; font-size: 14px; } #today .res .pic .words svg { width: 30px; height: 30px; stroke-width: 1.4; }
.lead { margin-top: 6px; }
.gap { margin-top: 14px; }
.full-btn { width: 100%; margin-top: 10px; }
.grid.in { margin: 14px 0 0; }
.sheet .grid .pic { height: auto; border-radius: 10px; background: var(--rule); }
.sheet .grid .pic img { object-fit: cover; }
.sheet .warn + .btn { margin-top: 14px; }
.sheet .chips { margin-bottom: 4px; }
.row { display: flex; align-items: center; gap: 8px; min-height: 52px; border-bottom: 1px solid var(--rule); }
.row > span { flex: 1; overflow-wrap: anywhere; }
.row button { min-height: 44px; flex: none; }
.plus { color: var(--blue); font-weight: 650; padding: 0 6px; }
.x { width: 44px; display: grid; place-items: center; color: var(--soft); }
.new { display: grid; grid-template-columns: 1fr auto; gap: 8px; margin-top: 14px; }
.sel.one { grid-template-columns: 1fr; }

/* a post's own screens */
.page { padding: 14px 0 32px; display: flex; flex-direction: column; gap: 22px; }
.page .top { display: flex; justify-content: space-between; align-items: center; min-height: 44px; }
.page .btn { width: 100%; }
.f { display: flex; flex-direction: column; gap: 8px; }
.f > label, .lab { font-weight: 550; }
.hint { font-size: 14px; color: var(--soft); }
.hint.bad { color: var(--pink); }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.three { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.three .btn { padding: 0; font-size: 16px; }
.btn.on { background: var(--pink); color: #0a0c11; border-color: var(--pink); }
input:not([type=file]), textarea { width: 100%; min-height: 50px; padding: 0 14px; border: 1.5px solid var(--edge); border-radius: 12px; background: var(--lift); font: inherit; font-size: 16px; color: inherit; color-scheme: dark; -webkit-appearance: none; appearance: none; }
input::-webkit-date-and-time-value { text-align: left; }
textarea { display: block; padding: 12px 14px; min-height: 124px; resize: vertical; }
.page select { height: 50px; border-radius: 12px; background: var(--lift); }
.pics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.pics .pic { height: 124px; border-radius: 12px; }
.pics .pic .tools { position: absolute; inset: auto 0 0; display: flex; justify-content: space-between; }
.pics .pic .tools button { width: 44px; height: 44px; display: grid; place-items: center; background: #0a0c11cc; }
.add { position: relative; height: 124px; display: grid; place-items: center; border: 1.5px dashed var(--edge); border-radius: 12px; color: var(--blue); cursor: pointer; }
.add input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; font-size: 0; }
.add:focus-within { outline: 3px solid var(--white); outline-offset: 3px; }
.clip { display: grid; grid-template-columns: 72px 1fr auto; gap: 14px; align-items: center; }
.clip .pic { height: 88px; border-radius: 10px; } .clip .len { display: none; }
.clip b { display: block; overflow-wrap: anywhere; }
.hero { margin: 0 -16px; height: clamp(230px, 38svh, 380px); }
.hero .len { right: 16px; top: 16px; bottom: auto; }
.quote { padding: 14px 16px; background: var(--lift); border-radius: 12px; white-space: pre-wrap; overflow-wrap: anywhere; }
.page ol { margin: 0; padding-left: 22px; display: grid; gap: 8px; color: var(--soft); }
.page .part { display: flex; flex-direction: column; gap: 12px; padding-bottom: 22px; border-bottom: 1px solid var(--rule); margin: 0; }
button:disabled { opacity: .5; }
.sheet input:not([type=file]) { background: var(--night); }
@media (hover: hover) { .btn:not(.go):not(.on):hover { background: var(--lift); } .sheet .btn:not(.go):hover { background: var(--rule); } .btn.go:hover { background: var(--white); border-color: var(--white); } .link:hover { color: var(--white); } }`;
  // The planner's reminders have a service worker of their own here, so they don't replace the Reposts reminders.
  const SCOPE = "/plan/";

  function mount(host, { server, videos, token, signedOut, results, thumb }) {
    const SERVER = server;
    const thumbOf = thumb || ((file, ticket) => videos + "/thumb/" + encodeURIComponent(file) + "?t=" + encodeURIComponent(ticket));
    const root = host.attachShadow({ mode: "open" });

    const ZONE = "America/Denver", DAY = 864e5, AHEAD = 14;
    const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const PLACES = ["X", "Telegram", "Instagram"], LABEL = { draft: "Draft", ready: "Ready", posted: "Posted" };
    const OPEN = { X: "https://x.com/", Telegram: "tg://", Instagram: "https://www.instagram.com/" };
    let S = null, numbers = null, busy = false;
    const view = { list: "all", place: "", all: false, posted: false };

    // ---------- making elements ----------
    // h("button.btn.go", { onclick }, "Text", child...). Words are always added as text, never as HTML.
    function h(tag, props, ...kids) {
      const [name, ...cls] = tag.split("."), el = document.createElement(name);
      if (cls.length) el.className = cls.join(" ");
      for (const [k, v] of Object.entries(props || {})) {
        if (v === undefined || v === null || v === false) continue;
        if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
        else if (k in el && !k.includes("-") && k !== "list") el[k] = v;
        else el.setAttribute(k, v);
      }
      el.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false && x !== ""));
      return el;
    }
    function icon(path, size) {
      const t = document.createElement("template");
      t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:' + (size || 22) + "px;height:" + (size || 22) + 'px"><path d="' + path + '"/></svg>';
      return t.content.firstChild;
    }
    const LEFT = "M15 5l-7 7 7 7", CROSS = "M6 6l12 12M18 6L6 18", PLUS = "M12 5v14M5 12h14";
    const FILM = "M3 6.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM10 9l5 3-5 3z", PHOTO = "M3 6.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3.5 17l5-4.5 3.5 3 3.5-3.5 5 5", PEN = "M5 19l1-4L16 5l3 3L9 18z";
    const button = (cls, text, onclick, more) => h("button" + cls, { type: "button", onclick, ...more }, text);

    const styles = h("style", { textContent: CSS }), screenBox = h("main"), sheetBox = h("div", { id: "sheet" }), toastBox = h("div", { id: "toast", role: "status" });
    root.append(styles, screenBox, sheetBox, toastBox);
    let toastTimer = 0;
    function toast(text, action, run) {
      clearTimeout(toastTimer);
      toastBox.replaceChildren(h("div.toast", null, h("span", null, text), action ? button("", action, () => { toastBox.replaceChildren(); run(); }) : null));
      toastTimer = setTimeout(() => toastBox.replaceChildren(), 7000);
    }

    // ---------- dates, always in Denver ----------
    const parts = (at) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(at)).map((x) => [x.type, x.value]));
    const local = (at) => { const p = parts(at); return { date: p.year + "-" + p.month + "-" + p.day, time: p.hour + ":" + p.minute }; };
    const utc = (d) => Date.parse(d + "T00:00:00Z");
    const plus = (d, n) => new Date(utc(d) + n * DAY).toISOString().slice(0, 10);
    const dow = (d) => (new Date(utc(d)).getUTCDay() + 6) % 7;
    const isDate = (d) => /^20\d\d-\d\d-\d\d$/.test(d) && !isNaN(utc(d));
    const clock = (t) => { const [a, b] = t.split(":"); return (a % 12 || 12) + ":" + b + (a < 12 ? " AM" : " PM"); };
    const past = (d, t) => { const n = local(Date.now()); return d + t <= n.date + n.time; };
    // The clock time some minutes earlier, and whether that is the day before.
    function earlier(t, min) {
      const m = +t.slice(0, 2) * 60 + +t.slice(3) - min, w = (m + 1440) % 1440;
      return clock(String(Math.floor(w / 60)).padStart(2, "0") + ":" + String(w % 60).padStart(2, "0")) + (m < 0 ? " the day before" : "");
    }
    const elsewhere = () => { const n = new Date(); return local(+n).time !== String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0"); };
    const say = (d, o) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", ...o });
    const hour = (t) => { const [a, b] = t.split(":").map(Number); return (a % 12 || 12) + (b ? ":" + String(b).padStart(2, "0") : "") + (a < 12 ? " AM" : " PM"); };
    const today = () => local(Date.now()).date;
    const dayName = (d) => { const n = Math.round((utc(d) - utc(today())) / DAY); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : say(d, { weekday: "short", month: "short", day: "numeric" }); };
    const and = (list) => (list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list.at(-1));

    // ---------- talking to the server ----------
    async function call(path, body, raw) {
      const login = token();
      if (!login) throw new Error("signin");
      const auth = "Bearer " + login;
      let r;
      try {
        r = await fetch(SERVER + path, raw === "get" ? { headers: { Authorization: auth } } :
          { method: "POST", headers: { "Content-Type": raw ? raw.type : "application/json", Authorization: auth }, body: raw || JSON.stringify(body || {}) });
      } catch { throw new Error("offline"); }
      if (r.status === 401) { if (token() === login) signedOut(); throw new Error("signin"); }
      if (!r.ok) throw new Error(r.status === 404 ? "gone" : r.status === 503 ? "videos" : "server");
      return raw === "get" ? r.blob() : r.json();
    }
    const why = (e) => ({ signin: "You're signed out. Sign in again to see your planner.", offline: "Couldn't reach the server. Check your connection, then try again.", gone: "That isn't there any more.", videos: "Videos didn't answer. Try again in a minute." }[e.message] || "That didn't work. Try again in a minute.");
    // Runs one change at a time, and says so if it fails.
    async function run(work) {
      if (busy) return;
      busy = true;
      for (const el of [screenBox, sheetBox]) el.classList.add("gone");
      try { return await work(); } catch (e) { if (!["signin", "offline", "gone", "videos", "server"].includes(e.message)) console.error(e); toast(why(e)); }
      finally { busy = false; for (const el of [screenBox, sheetBox]) el.classList.remove("gone"); }
    }
    let asked = 0;
    async function fetchAll() {
      const mine = ++asked, s = await call("/state");
      if (mine !== asked) return false;
      S = s;
      return true;
    }
    // The numbers come after the rest, so a slow answer never holds up the page.
    async function fetchNumbers() {
      if (!results) return;
      try {
        const rows = await results(), found = new Map();
        for (const r of rows || []) { const id = idOf(r.link); if (id) found.set(id, r); }
        if (!S) return;
        const same = numbers && numbers.size === found.size;
        numbers = found;
        if (!same && screen === "home" && !typing()) home();
      } catch (e) { console.error(e); }
    }
    const idOf = (link) => ((link || "").match(/\/status\/(\d+)/) || [])[1] || "";
    const LINK = /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w{1,15}|i\/web)\/status(?:es)?\/(\d{5,20})(?:[/?#]\S*)?$/i;
    const resultOf = (p) => (numbers && numbers.get(idOf(p.link))) || null;
    const short = (v) => (v >= 10000 ? Math.round(v / 1000) + "K" : v >= 1000 ? (v / 1000).toFixed(1) + "K" : String(v));
    const full = (v) => v.toLocaleString("en-US");
    const took = (p) => { if (p) { const at = S.posts.findIndex((x) => x.id === p.id); if (at < 0) S.posts.push(p); else S.posts[at] = p; S.posts.sort((a, b) => (a.date + a.time + a.id < b.date + b.time + b.id ? -1 : 1)); } return p; };
    const lose = (id) => { S.posts = S.posts.filter((p) => p.id !== id); };
    const save = async (p) => { const { fresh, ...post } = p; return took((await call("/save", { post })).post); };

    // ---------- pieces ----------
    const clipOf = (p) => (p.clip && S && S.clips && S.clips.find((c) => c.id === p.clip)) || null;
    const nameOf = (p) => p.title || (p.caption ? p.caption.split("\n")[0].slice(0, 60) : "Untitled post");
    const kindOf = (p) => (p.clip || /clip|video/i.test(p.title) ? "Video" : p.photos.length ? "Photo" : "Post");
    const pictures = {};
    function photo(id, alt) {
      const img = h("img", { alt: alt || "" });
      pictures[id] = pictures[id] || call("/photo/" + id, null, "get").then(URL.createObjectURL);
      pictures[id].then((u) => { img.src = u; }, () => { delete pictures[id]; img.remove(); });
      return img;
    }
    const long = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    // The words sit behind the picture, and show if it can't load.
    const clipPic = (c, cls = "") => h("span.pic" + cls, null, h("span.words", null, icon(c.kind === "photo" ? PHOTO : FILM, 30), h("em", null, c.kind === "photo" ? "Photo" : "Video")),
      c.file && S.ticket ? h("img", { src: thumbOf(c.file, S.ticket), alt: "", referrerPolicy: "no-referrer", decoding: "async", onerror: (e) => e.target.remove() }) : null, c.secs ? h("span.len", null, long(c.secs)) : null);
    function pic(p, cls = "") {
      const c = clipOf(p);
      if (!p.photos.length && c) return clipPic(c, cls);
      return h("span.pic.shot" + cls, null, h("span.words", null, icon(kindOf(p) === "Video" ? FILM : kindOf(p) === "Photo" ? PHOTO : PEN, 30), h("em", null, p.photos.length || p.clip ? kindOf(p) : "No picture yet")),
        p.photos.length ? photo(p.photos[0]) : null, p.photos.length > 1 ? h("span.len", null, p.photos.length + " photos") : null);
    }
    const mark = (status) => [h("span.dot." + status), LABEL[status]];
    const needs = (p) => { const c = clipOf(p); return !!c && c.needs && p.status !== "posted"; };
    const caution = (p) => (needs(p) ? h("p.warn", null, "Someone else is in this clip, and no release is marked as on file.") : null);
    function reminderText(p) {
      if (p.status === "posted") return "It's posted, so there's no reminder";
      if (p.snooze > Date.now()) return "You'll get a reminder at " + clock(local(p.snooze).time);
      return p.reminded === p.date + " " + p.time || past(p.date, p.time) ? "Its reminder has already gone out" : "You'll get a reminder at " + (S.lead ? earlier(p.time, S.lead) : clock(p.time));
    }
    const captionOf = (c) => [c.caption, c.tag && !c.caption.includes(c.tag) ? "With " + c.tag : ""].filter(Boolean).join("\n\n");

    // ---------- the usual week ----------
    // The server names a place in the week the same way.
    const slotKey = (date, s) => date + " " + (dow(date) + s.time + s.title).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40);
    // Reposts has a schedule of its own, so a repost in the usual week isn't offered here. It stays in what's saved.
    const isRepost = (s) => /repost/i.test(s.title), isClip = (s) => /clip/i.test(s.title) && !isRepost(s);
    function openSlots(from, days) {
      const out = [];
      for (let n = 0; n < days; n++) {
        const date = plus(from, n), here = S.usual.filter((s) => s.dow === dow(date) && !isRepost(s)).map((s) => ({ ...s, date, key: slotKey(date, s) })).sort((a, b) => (a.time < b.time ? -1 : 1));
        const free = here.filter((s) => !S.skipped.includes(s.key) && !S.posts.some((p) => p.slot === s.key));
        // Clips planned or taken off here before the usual time was changed. Each still fills one of the day's places.
        const now = here.map((s) => s.key), old = (key) => key.startsWith(date) && isClip({ title: key }) && !now.includes(key);
        let filled = S.posts.filter((p) => p.date === date && !now.includes(p.slot) && (p.clip || old(p.slot || ""))).length + S.skipped.filter(old).length;
        out.push(...free.filter((s) => !(isClip(s) && filled-- > 0) && !past(date, s.time)));
      }
      return out.sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
    }
    // Clips on Videos that are edited, haven't gone out and aren't planned.
    const waiting = () => (S.clips || []).filter((c) => !c.posted && !c.link && !S.posts.some((p) => p.clip === c.id)).sort((a, b) => (a.kind === "photo") - (b.kind === "photo") || (b.filmed || "").localeCompare(a.filmed || ""));
    // The usual week as { title, time, on, days }, the way the schedule shows it.
    function groups(usual) {
      const out = [];
      for (const s of usual) {
        const same = out.find((g) => g.title === s.title && g.time === s.time && g.on.join() === s.on.join());
        if (same) same.days.push(s.dow); else out.push({ title: s.title, time: s.time, on: [...s.on], days: [s.dow] });
      }
      return out;
    }
    const daysSay = (days) => (days.length === 7 ? "every day" : and([...days].sort().map((d) => LONG[d])));

    // ---------- moving between screens ----------
    let turn = 0;
    const go = (hash) => { const to = "#plan" + (hash ? "-" + hash : ""); if (location.hash === to || (!hash && !route() && /^#plan/.test(location.hash))) show(); else location.hash = to; };
    const route = () => (/^#plan(-|$)/.test(location.hash) ? location.hash.replace(/^#plan-?/, "") : "");
    async function show() {
      const mine = ++turn, [what, arg = ""] = route().split("="), stale = () => mine !== turn;
      sheet(null);
      const own = { new: 1, edit: 1, post: 1, settings: 1 }[what];
      if (S && !own) home(); else if (!S) put(h("div.load", { role: "status" }, "Loading\u2026"));
      try {
        if (!S || !own) await fetchAll();
        if (stale()) return;
        if (what === "new") return form(blank(isDate(arg) ? { date: arg } : {}));
        if (what === "settings") return settings();
        if (what === "edit" || what === "post") {
          const p = took((await call("/post", { id: arg })).post);
          if (!stale()) (what === "edit" ? form : reminder)(p);
          return;
        }
        if (!typing()) home();
        fetchNumbers();
      } catch (e) {
        if (stale()) return;
        put(h("div.load", null, h("p", { role: "status" }, why(e)), button(".btn", e.message === "gone" ? "Go to Plan" : "Try again", () => (e.message === "gone" ? go("") : e.message === "signin" ? signedOut() : show()))));
      }
    }
    // Unsaved writing that a reload for an update should bring back. Each screen says what it has, if anything.
    const HELD = "plan-unsaved";
    let screen = "", unsaved = null, drawnAt = "", held = null;
    try {
      const left = JSON.parse(sessionStorage.getItem(HELD));
      sessionStorage.removeItem(HELD);
      if (left && Date.now() - left.when < 120000) held = left;
    } catch {}
    async function keep() {
      const what = unsaved && drawnAt === route() ? await unsaved() : null;
      if (what) sessionStorage.setItem(HELD, JSON.stringify({ at: drawnAt, when: Date.now(), what }));
    }
    const takeHeld = (kind) => { const left = held; if (!left || left.at !== route() || left.what.kind !== kind) return null; held = null; return left.what; };
    function put(el, which, writing) {
      screenBox.replaceChildren(el);
      unsaved = writing || null; drawnAt = route();
      if (which !== screen || !which) scrollTo(0, 0);
      screen = which || "";
    }

    // ---------- sheets ----------
    let from = null, onshut = null;
    function sheet(title, ...kids) {
      const was = !!sheetBox.firstChild;
      if (title) { if (!was) from = root.activeElement; }
      const done = onshut; onshut = null;
      if (!title && !was) return;
      const close = button(".x", null, () => sheet(null), { "aria-label": "Close" });
      if (title) close.append(icon(CROSS));
      sheetBox.replaceChildren(...(title ? [h("div.shade", { onclick: (e) => { if (e.target === e.currentTarget) sheet(null); } }, h("div.sheet", { role: "dialog", "aria-modal": "true", "aria-label": title }, h("div.bar", null, h("span", null, title), close), kids))] : []));
      document.documentElement.style.overflow = title ? "hidden" : "";
      if (title) close.focus({ preventScroll: true });
      else if (from && from.isConnected) from.focus({ preventScroll: true });
      if (done) done(false);
    }
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && sheetBox.firstChild && !busy) sheet(null); });
    // Asks before something that can't be taken back, or that needs thought.
    function ask(title, text, yes, no) {
      return new Promise((done) => {
        const end = (v) => { onshut = null; sheet(null); done(v); };
        sheet(title, h("p.soft", null, text), h("div.acts", null, button(".btn", no, () => end(false)), button(".btn.go", yes, () => end(true))));
        onshut = done;
      });
    }
    const typing = () => { const a = root.activeElement; return !!sheetBox.firstChild || !!(a && a.matches("input, textarea") && a.value); };

    // ---------- changes ----------
    const blank = (x) => {
      const now = local(Date.now());
      return { id: crypto.randomUUID().replaceAll("-", ""), date: past(now.date, "18:00") ? plus(now.date, 1) : now.date, time: "18:00", title: "", caption: "", note: "", drive: "", photos: [], on: ["X", "Telegram"], status: "draft", slot: "", clip: "", link: "", fresh: true, ...x };
    };
    const planClip = async (c, s) => took((await call("/plan-clip", { clip: c.id, ...(s && { date: s.date, time: s.time, on: s.on, slot: s.key }) })).post);
    const setStatus = async (p, status, link) => took((await call("/status", { id: p.id, status, ...(link !== undefined && { link }) })).post);
    // A clip with someone else in it asks about the release first. False keeps it a draft.
    async function cleared(p) {
      const c = clipOf(p);
      if (!c || !c.needs) return true;
      if (!await ask("Is their release on file?", "Someone else is in " + c.name + ". Set it ready only once their signed release is in your records.", "It's on file", "Keep as draft")) return false;
      return !!await run(async () => { await call("/release", { clip: c.id }); c.needs = false; return true; });
    }
    async function copy(text) {
      try { await copyText(text); toast("Caption copied"); } catch { toast("Couldn't copy. Press and hold the caption instead."); }
    }
    async function drop(p, after) {
      if (!await ask("Delete this post?", p.clip ? "The clip stays on Videos, and in your Google Drive." : "Its caption and photos here are deleted too. Google Drive isn't touched.", "Delete", "Keep")) return;
      await run(async () => { await call("/delete", { id: p.id }); lose(p.id); after(); toast("Post deleted"); });
    }

    // ---------- the main screen ----------
    const section = (title, ...kids) => h("section", null, title ? h("h2", null, title) : null, kids);
    const soft = (text, cls = "") => h("p.soft" + cls, null, text);
    let ideaBox = null;

    function home() {
      const now = today(), idea = ideaBox && ideaBox.value;
      const scroll = [...screenBox.querySelectorAll("[data-strip]")].map((el) => [el.dataset.strip, el.scrollLeft]);
      const kept = takeHeld("home");
      put(h("div", null, todayPart(now), nextPart(now), clipsPart(), postedPart(), ideasPart((kept && kept.idea) || idea || ""), allPart(), footPart()), "home", () => (ideaBox.value ? { kind: "home", idea: ideaBox.value } : null));
      for (const [k, x] of scroll) { const el = screenBox.querySelector('[data-strip="' + k + '"]'); if (el) el.scrollLeft = x; }
    }

    function todayPart(now) {
      const mine = S.posts.filter((p) => p.date === now), left = mine.filter((p) => p.status !== "posted"), done = mine.filter((p) => p.status === "posted");
      const open = openSlots(now, 1), late = S.posts.filter((p) => p.date < now && p.date >= plus(now, -7) && p.status !== "posted");
      const next = nextUp(now)[0];
      return h("section", { id: "today" }, h("header", null, h("h1", null, "Today"), h("p", null, say(now, { weekday: "long", month: "long", day: "numeric" }))),
        remind.isOff() ? h("div.auto", { style: "margin:0 0 14px" }, h("span", null, "Reminders are off on this device"), button("", "Set up", () => go("settings"))) : null,
        left.map((p) => h("div.pick", null, hero(p))), open.map((s) => h("div.pick", null, openHero(s))), done.map((p) => h("div.pick", null, doneRow(p))),
        mine.length || open.length ? null : [h("h2", null, "Nothing planned today"), soft(!next ? "The next two weeks are empty too." : (next.slot ? "The next open day is " : nameOf(next.post) + " is next, ") + (dayName(next.date) === "Tomorrow" ? "tomorrow" : dayName(next.date)) + " at " + hour(next.time) + ".", ".lead")],
        late.length ? h("div.gap", null, h("h3.strip-name", null, late.length === 1 ? "Did this one go out?" : "Did these go out?"), list(late, (p) => LABEL[p.status])) : null);
    }
    function hero(p) {
      const draft = p.status === "draft", box = pic(p);
      box.append(h("div.over.a", null, h("h2", null, kindOf(p)), h("p", null, "at ", button(".at", hour(p.time), () => go("edit=" + p.id), { "aria-label": "Change the time. It's at " + hour(p.time) }))),
        h("div.over.b", null, h("p.small", null, mark(p.status)), h("p.why", null, nameOf(p))));
      return [box, caution(p),
        h("div.auto", null, h("span", null, reminderText(p)), button("", "Later", () => run(async () => { const d = took((await call("/snooze", { id: p.id })).post); home(); toast("You'll get another reminder at " + clock(local(d.snooze).time)); }), { "aria-label": "Remind me in an hour" })),
        p.caption ? h("p.cap.gap", null, p.caption) : soft("No caption yet.", ".gap"),
        h("div.acts", null, draft ? button(".btn.go", "Finish it", () => go("edit=" + p.id)) : button(".btn.go", "Post it", () => go("post=" + p.id)), button(".btn", "Done", () => postedSheet(p))),
        h("div.links", null, p.caption ? button(".link", "Copy caption", () => copy(p.caption)) : h("span"), button(".link", "Change it", () => postSheet(p)))];
    }
    const openHero = (s) => [h("h2", null, s.title), soft("Open today at " + hour(s.time) + ".", ".lead"), button(".btn.go.full-btn", isClip(s) ? "Pick a clip" : "Write it", () => slotSheet(s))];
    const doneRow = (p) => h("div.done", null, h("div.row", { style: "border:0" }, pic(p), h("div", null, h("h3", null, nameOf(p) + " went out"), soft(p.link ? "Its link is saved, so Videos and Reposts know." : "Add its link, so Reposts can find it."))),
      h("div.links", null, p.link ? h("a.link", { href: p.link, target: "_blank", rel: "noopener", style: "display:flex;align-items:center" }, "Open on X") : button(".link", "Add its link", () => postedSheet(p)), button(".link", "It didn't go out", () => run(async () => { await setStatus(p, "ready", ""); home(); }))));

    // Posts and open places for the two weeks after today, in order.
    function nextUp(now) {
      const posts = S.posts.filter((p) => p.date > now && p.status !== "posted").map((post) => ({ date: post.date, time: post.time, post }));
      const open = openSlots(plus(now, 1), AHEAD).map((slot) => ({ date: slot.date, time: slot.time, slot }));
      return [...posts, ...open].sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
    }
    function nextPart(now) {
      const items = nextUp(now), clips = groups(S.usual.filter(isClip));
      return section("Next up", h("p.soft.small", null, (clips.length ? clips.map((g) => "Clips go out " + daysSay(g.days) + " at " + hour(g.time) + ".").join(" ") + " " : "") + "Tap a day to fill or change it."),
        h("div.strip", { "data-strip": "next" }, items.map(({ date, time, post, slot }) => button("", null, () => (post ? postSheet(post) : slotSheet(slot)))).map((b, i) => {
          const { date, time, post } = items[i];
          b.append(h("b", null, dayName(date)), h("small", null, hour(time)), post ? pic(post) : h("span.pic.open", null, h("span.words", null, icon(PLUS, 28), isClip(items[i].slot) ? "Pick a clip" : items[i].slot.title)),
            post ? h("small", null, mark(post.status)) : h("small", null, "Open"), post ? h("small.name", null, nameOf(post)) : "");
          return b;
        })),
        items.length ? null : soft("Nothing is planned yet.", ".lead"),
        h("div.acts.two", null, button(".btn", "Schedule", () => scheduleSheet()), button(".btn", "New post", () => go("new"))));
    }

    function clipsPart() {
      if (!S.clips) return section("Ready to post", soft("Videos didn't answer, so your clips aren't here. Everything else works.", ".lead"), button(".btn.full-btn", "Try again", () => show()));
      const clips = waiting(), open = openSlots(today(), AHEAD + 1).filter(isClip), films = clips.filter((c) => c.kind !== "photo"), n = Math.min(films.length, open.length);
      return section("Ready to post", h("p.soft.small", null, clips.length ? "Edited on Videos and not out yet. Tap one to plan it." : "Mark something as edited on Videos and it shows up here."),
        clips.length ? h("div.strip", { "data-strip": "clips" }, clips.map((c) => { const b = button("", null, () => clipSheet(c)); b.append(clipPic(c), h("small.name", null, c.name), c.needs ? h("small", { style: "color:var(--pink)" }, "Release not marked") : ""); return b; })) : null,
        h("div.acts.two", null, h("a.btn", { href: "https://clips.alyxyeen.com/", target: "_blank", rel: "noopener" }, "Open Videos"),
          n > 1 ? button(".btn", "Fill " + n + " open days", () => run(async () => {
            let made = 0;
            try { for (let i = 0; i < n; i++) { await planClip(films[i], open[i]); made++; } } finally { if (made) { home(); toast(made + (made === 1 ? " draft" : " drafts") + " added. Check each one, then set it ready."); } }
          })) : null));
    }

    function list(posts, says) {
      return h("ul.res", { style: "margin-top:10px" }, posts.map((p) => { const b = button("", null, () => (p.status === "posted" ? doneSheet(p) : postSheet(p))); b.append(pic(p), h("span", null, h("span.when", null, say(p.date, { weekday: "short", month: "short", day: "numeric" }) + ", " + hour(p.time)), h("span.plain", null, nameOf(p)), h("span.when", null, says(p)))); return h("li", null, b); }));
    }
    function howItDid(p) {
      const r = resultOf(p);
      return !p.link ? "No link yet" : r ? full(r.views) + " views" + (r.likes != null ? ", " + full(r.likes) + (r.likes === 1 ? " like" : " likes") : "") : numbers ? "Numbers come with your next X export" : "On X";
    }
    function postedPart() {
      const posts = S.posts.filter((p) => p.status === "posted").reverse(), some = view.posted ? posts : posts.slice(0, 4);
      return section("Posted", posts.length ? list(some, howItDid) : soft("Posts you mark as posted show up here, with their views once those are in.", ".lead"),
        posts.length > 4 ? button(".btn.more", view.posted ? "Show fewer" : "Show all " + posts.length, () => { view.posted = !view.posted; home(); }) : null);
    }

    function ideasPart(value) {
      ideaBox = h("input", { value, placeholder: "New idea", "aria-label": "New idea", maxLength: 120, enterKeyHint: "done", autocomplete: "off" });
      const set = (d) => { S.ideas = d.ideas; ideaBox.value = ""; home(); };
      return section("Ideas", S.ideas.length ? null : soft("Save ideas here, then turn them into posts.", ".lead"),
        S.ideas.map((x) => h("div.row", null, h("span", null, x.title),
          button(".plus", "Plan it", () => run(async () => {
            const p = await save(blank({ title: x.title }));
            S.ideas = (await call("/idea-remove", { id: x.id })).ideas; home(); postSheet(p);
          }), { "aria-label": "Plan it: " + x.title }),
          (() => { const b = button(".x", null, async () => { if (await ask("Delete this idea?", x.title, "Delete", "Keep")) run(async () => set(await call("/idea-remove", { id: x.id }))); }, { "aria-label": "Delete idea: " + x.title }); b.append(icon(CROSS, 16)); return b; })())),
        h("form.new", { onsubmit: (e) => { e.preventDefault(); const t = ideaBox.value.trim(); if (t) run(async () => set(await call("/idea-add", { title: t }))); } }, ideaBox, h("button.btn", { type: "submit" }, "Save")));
    }

    function allPart() {
      const of = (l) => S.posts.filter((p) => (l === "all" || p.status === l) && (!view.place || p.on.includes(view.place)));
      const found = of(view.list).slice().reverse(), again = () => home();
      const place = h("select", { "aria-label": "Where it goes", onchange: (e) => { view.place = e.target.value; again(); } }, h("option", { value: "" }, "Everywhere"), PLACES.map((x) => h("option", { value: x, selected: view.place === x }, x)));
      return section("All posts", h("div.pills", { "data-strip": "pills" }, [["all", "All"], ["draft", "Drafts"], ["ready", "Ready"], ["posted", "Posted"]].map(([k, t]) => button("", t + " " + of(k).length, () => { view.list = k; view.all = false; again(); }, { "aria-pressed": String(view.list === k) }))),
        h("div.sel.one", null, place),
        h("div.grid", null, (view.all ? found : found.slice(0, 9)).map((p) => { const b = button("", null, () => (p.status === "posted" ? doneSheet(p) : postSheet(p))); b.append(pic(p), h("div.num", null, say(p.date, { month: "short", day: "numeric" }), h("span.name", null, nameOf(p)))); return b; }),
          found.length ? null : h("p.none", null, "Nothing here yet.")),
        found.length > 9 ? button(".btn.more", view.all ? "Show fewer" : "Show all " + found.length, () => { view.all = !view.all; again(); }) : null);
    }
    const footPart = () => h("div.foot", null, h("h2", null, "Reminders"), soft(remind.isOn() ? "On for this device. You're reminded " + (S.lead ? S.lead + " minutes before each post." : "at the time of each post.") : "Your phone can tell you when it's time to post."), button(".btn", remind.isOn() ? "Change reminders" : "Set up reminders", () => go("settings")));

    // ---------- the sheets for posts, open days and clips ----------
    function pickGrid(clips, onpick) {
      return h("div.grid.in", null, clips.map((c) => { const b = button("", null, () => onpick(c)); b.append(clipPic(c), h("div.num", null, h("span.name", null, c.name), c.needs ? h("span", { style: "color:var(--pink)" }, "Release not marked") : "")); return b; }));
    }
    function slotSheet(s) {
      const clips = waiting();
      sheet(dayName(s.date) + ", " + hour(s.time),
        clips.length ? [soft("Pick a clip and it's added as a draft with its caption."), pickGrid(clips, (c) => run(async () => { const p = await planClip(c, s); home(); postSheet(p); }))]
          : soft(S.clips ? "No edited clips are waiting on Videos." : "Videos didn't answer, so your clips aren't here."),
        button(".btn", "Write something else", () => run(async () => { const p = await save(blank({ date: s.date, time: s.time, title: s.title, on: s.on, slot: s.key })); go("edit=" + p.id); })),
        button(".link", "Leave this day empty", () => run(async () => { await call("/skip", { slot: s.key }); S.skipped.push(s.key); sheet(null); home(); toast("Left empty"); })));
    }
    function clipSheet(c) {
      const open = openSlots(today(), AHEAD + 7).filter(isClip).slice(0, 6);
      const add = (s) => run(async () => { const p = await planClip(c, s); home(); postSheet(p); });
      sheet(c.name, clipPic(c), c.needs ? h("p.warn", null, "Someone else is in this clip, and no release is marked as on file. You can still draft it.") : null,
        captionOf(c) ? h("p.full.gap", null, captionOf(c)) : soft("No caption yet. You can add one on Videos or in the draft.", ".gap"),
        button(".btn.go", open.length ? "Plan it for " + dayName(open[0].date) + ", " + hour(open[0].time) : "Plan it", () => add(open[0])),
        open.length > 1 ? h("div.chips", null, open.slice(1).map((s) => button("", dayName(s.date), () => add(s)))) : null);
    }
    function postSheet(p) {
      const items = nextUp(today()), at = items.findIndex((x) => x.post && x.post.id === p.id), clips = waiting();
      // Trades places with the one before or after, so nothing else has to move.
      const move = (by) => run(async () => {
        const to = items[at + by], place = ({ date, time, slot }) => ({ date, time, slot });
        const mine = place(p), theirs = to.post ? place(to.post) : { date: to.slot.date, time: to.slot.time, slot: to.slot.key };
        const next = await save({ ...p, ...theirs });
        if (to.post) await save({ ...to.post, ...mine });
        home(); postSheet(next);
      });
      const swap = () => sheet("Swap the clip", pickGrid(clips, (c) => run(async () => {
        const old = clipOf(p), mine = !p.caption || (old && p.caption === captionOf(old));
        const next = await save({ ...p, clip: c.id, title: !p.title || p.clip || isClip({ title: p.title }) ? c.name : p.title, caption: mine ? captionOf(c) : p.caption, drive: c.drive || p.drive, status: c.needs ? "draft" : p.status });
        home(); postSheet(next);
      })));
      sheet(dayName(p.date) + ", " + hour(p.time), pic(p), caution(p), h("p.why", null, nameOf(p)), h("p.soft", null, mark(p.status), ". " + reminderText(p) + "."),
        p.caption ? h("p.full.gap", null, p.caption) : null, p.note ? h("p.full.gap", null, "Note: " + p.note) : null,
        p.status === "draft" ? button(".btn.go", "Set it ready", async () => {
            if (!p.on.length) return toast("Pick at least one place to post first.");
            // The question about a release is a sheet of its own, so it's asked before anything is saved.
            if (!await cleared(p)) return postSheet(p);
            run(async () => { const next = await setStatus(p, "ready"); sheet(null); home(); toast(nameOf(next) + " is ready. " + reminderText(next) + "."); });
          })
          : button(".btn.go", "Post it", () => go("post=" + p.id)),
        h("div.acts", null, button(".btn", "Edit", () => go("edit=" + p.id)), clips.length ? button(".btn", p.clip ? "Swap the clip" : "Add a clip", swap) : button(".btn", "Done", () => postedSheet(p))),
        at >= 0 ? h("div.acts", null, button(".btn", "Move earlier", () => move(-1), { disabled: at < 1 }), button(".btn", "Move later", () => move(1), { disabled: at >= items.length - 1 })) : null,
        h("div.links", null, button(".link", "It already went out", () => postedSheet(p)), button(".link", "Delete", () => drop(p, () => { sheet(null); home(); }))));
    }
    // Asks for the post's address on X. Pasting it here is what tells Videos and Reposts.
    function postedSheet(p, after) {
      const box = h("input", { id: "x-link", type: "url", inputMode: "url", value: p.link || "", placeholder: "Paste the link", autocomplete: "off", enterKeyHint: "done", maxLength: 300 }), bad = h("p.err", { role: "status" });
      const end = (link) => run(async () => { const next = await setStatus(p, "posted", link); sheet(null); if (after) after(next); else home(); toast(link ? "Saved. Videos and Reposts know about it now." : "Marked as posted. You can add its link later."); });
      sheet(p.status === "posted" ? "Add its link" : "Did it go out?", soft("On X, open your post, tap Share, then Copy link. Videos and Reposts get it from here."),
        h("form", { onsubmit: (e) => { e.preventDefault(); const v = box.value.trim(); if (!v) { bad.textContent = "Paste its link first, or tap Save without a link."; return; } if (!LINK.test(v)) { bad.textContent = "That isn't a link to a post on X. It has /status/ and a number in it."; return; } end(v); } },
          h("label", { htmlFor: "x-link" }, "Its link on X", box), bad, h("button.btn.go", { type: "submit" }, p.status === "posted" ? "Save" : "Yes, it's posted")),
        p.status === "posted" ? null : button(".link", "Save without a link", () => end("")));
    }
    function doneSheet(p) {
      const r = resultOf(p), one = (v, t) => h("div", null, h("b", null, v), h("span", null, t));
      sheet(say(p.date, { weekday: "short", month: "short", day: "numeric" }) + ", " + hour(p.time), pic(p), h("p.why", null, nameOf(p)),
        r ? h("div.stats", null, one(full(r.views), "Views"), r.likes != null ? one(full(r.likes), "Likes") : null, r.follows != null ? one(full(r.follows), "New follows") : null, r.rate != null ? one(r.rate.toFixed(1) + "%", "Engagement") : null) : h("p.soft", null, howItDid(p) + "."),
        p.caption ? h("p.full.gap", null, p.caption) : null,
        p.link ? h("a.btn.go", { href: p.link, target: "_blank", rel: "noopener" }, "Open on X") : button(".btn.go", "Add its link", () => postedSheet(p)),
        h("div.links", null, button(".link", "It didn't go out", () => run(async () => { await setStatus(p, "ready", ""); sheet(null); home(); })), button(".link", "Delete", () => drop(p, () => { sheet(null); home(); }))));
    }

    // ---------- the schedule ----------
    // It changes a copy. Nothing is saved before Save.
    function scheduleSheet(draft) {
      const g = draft || groups(S.usual.filter((s) => !isRepost(s))), again = () => scheduleSheet(g), bad = h("p.err", { role: "status" });
      const y = sheetBox.firstChild ? sheetBox.querySelector(".sheet").scrollTop : 0;
      sheet("Schedule", soft("These days are offered every week. Posts you've already planned stay where they are. Reposts have their own schedule, on Reposts."),
        g.map((s, i) => h("div.kind" + (i ? "" : ".gap"), null, h("input", { value: s.title, "aria-label": "Name", maxLength: 120, placeholder: "Name, like New clip", oninput: (e) => { s.title = e.target.value; } }),
          h("div.week", { role: "group", "aria-label": "Days" }, SHORT.map((d, n) => button("", d.slice(0, 2), () => { s.days = s.days.includes(n) ? s.days.filter((x) => x !== n) : [...s.days, n].sort(); again(); }, { "aria-pressed": String(s.days.includes(n)), "aria-label": LONG[n] }))),
          h("div.edit", null, h("input", { type: "time", value: s.time, "aria-label": "Time, Denver", oninput: (e) => { s.time = e.target.value; } }), button(".btn", "Remove", () => { g.splice(i, 1); again(); })),
          h("div.chips", { role: "group", "aria-label": "Where it goes" }, PLACES.map((x) => button("", x, () => { s.on = s.on.includes(x) ? s.on.filter((q) => q !== x) : PLACES.filter((q) => q === x || s.on.includes(q)); again(); }, { "aria-pressed": String(s.on.includes(x)) }))))),
        button(".link", "Add another", () => { g.push({ title: "", time: "08:00", on: ["X"], days: [] }); again(); }), bad,
        button(".btn.go", "Save", () => {
          if (g.some((s) => !s.title.trim() || !s.time || !s.days.length)) { bad.textContent = "Give each one a name, a time and at least one day."; return; }
          const usual = g.flatMap((s) => s.days.map((d) => ({ dow: d, time: s.time, title: s.title.trim(), on: s.on }))).concat(S.usual.filter(isRepost)).sort((a, b) => a.dow - b.dow || (a.time < b.time ? -1 : 1));
          run(async () => { S.usual = (await call("/settings", { usual })).usual; sheet(null); home(); toast("Schedule saved"); });
        }));
      sheetBox.querySelector(".sheet").scrollTop = y;
    }

    // ---------- new and edit ----------
    // X counts a link as 23, and emoji and wide letters as 2.
    function xCount(text) {
      let n = 0;
      const rest = text.normalize("NFC").replace(/https?:\/\/[^\s]+/gi, () => { n += 23; return ""; });
      const light = (c) => c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247);
      const bits = window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter("en").segment(rest), (s) => s.segment) : Array.from(rest);
      for (const b of bits) n += /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(b) && !/^[\u00a9\u00ae]$/.test(b) ? 2 : Array.from(b).reduce((a, c) => a + (light(c.codePointAt(0)) ? 1 : 2), 0);
      return n;
    }
    // A small copy for the planner. Drawing it again leaves out the location and other details.
    async function shrink(file) {
      const url = URL.createObjectURL(file), img = new Image();
      try {
        img.src = url; await img.decode();
        for (const [side, quality] of [[1200, 0.82], [1000, 0.72], [800, 0.6]]) {
          const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), c = h("canvas", { width: Math.max(1, Math.round(img.naturalWidth * k)), height: Math.max(1, Math.round(img.naturalHeight * k)) });
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", quality));
          c.width = c.height = 0;
          if (b && b.size < 590e3) return b;
        }
        throw new Error("photo");
      } finally { URL.revokeObjectURL(url); }
    }
    function form(post) {
      const kept = takeHeld("form");
      if (kept) post = kept.post;
      const p = { clip: "", link: "", ...post, on: [...post.on], photos: [...post.photos] }, posted = p.status === "posted";
      let dirty = !!kept, sending = 0;
      const touch = () => { dirty = true; };
      const input = (key, props) => h("input", { id: "f-" + key, value: p[key], oninput: (e) => { p[key] = e.target.value; touch(); hints(); }, ...props });
      const caption = h("textarea", { id: "f-caption", value: p.caption, rows: 5, maxLength: 5000, oninput: (e) => { p.caption = e.target.value; touch(); hints(); } });
      const note = h("textarea", { id: "f-note", value: p.note, rows: 2, maxLength: 1000, style: "min-height:76px", oninput: (e) => { p.note = e.target.value; touch(); } });
      const title = input("title", { maxLength: 120, placeholder: "Only you see this", autocomplete: "off" }), drive = input("drive", { type: "url", inputMode: "url", maxLength: 500, placeholder: "Paste the link", autocomplete: "off" });
      const count = h("span.hint"), where = h("span.hint"), when = h("span.hint"), working = h("span.hint", { role: "status" }), driveHint = h("span.hint"), linkHint = h("span.hint");
      const goodDrive = () => { try { const u = new URL(p.drive.trim()); return u.protocol === "https:" && u.hostname === "drive.google.com"; } catch { return false; } };
      const back = async () => { if (!dirty && !sending || await ask("Leave without saving?", "Your changes to this post will be lost.", "Leave", "Keep editing")) { sending = 0; dirty = false; go(""); } };

      function hints() {
        const n = xCount(p.caption), on = (x) => p.on.includes(x);
        count.textContent = n + " of 280 for X" + (on("X") && n > 280 ? ". Too long by " + (n - 280) + "." : "");
        count.classList.toggle("bad", on("X") && n > 280);
        where.textContent = (p.on.length ? "You get one reminder, with a button for each app." : "Pick at least one place to post.") + (on("X") && p.photos.length > 4 ? " X takes up to 4 photos." : "");
        const early = p.date && p.time ? S.lead ? earlier(p.time, S.lead) : clock(p.time) : "";
        when.textContent = !early ? "Pick a day and time." : posted ? "It's posted, so there's no reminder." : past(p.date, p.time) ? "That time has passed, so you won't get a reminder." : "You'll get a reminder at " + early + "." + (elsewhere() ? " Times are Denver time." : "");
        driveHint.textContent = p.drive.trim() && !goodDrive() ? "Paste a link that starts with https://drive.google.com/" : "Opens the full-size file when it's time to post.";
        driveHint.classList.toggle("bad", !!p.drive.trim() && !goodDrive());
        linkHint.textContent = p.link.trim() && !LINK.test(p.link.trim()) ? "That isn't a link to a post on X." : "Videos and Reposts get it from here.";
        linkHint.classList.toggle("bad", !!p.link.trim() && !LINK.test(p.link.trim()));
      }
      // The clip from Videos. Picking one fills in its name, caption and Drive link, and never over your own words.
      const clipBox = h("div");
      function drawClip() {
        const c = clipOf(p), choose = () => sheet("Pick a clip", pickGrid(waiting().filter((x) => x.id !== p.clip), (x) => {
          const was = clipOf(p);
          if (!p.title || (was && p.title === was.name) || isClip(p)) p.title = title.value = x.name;
          if (!p.caption || (was && p.caption === captionOf(was))) p.caption = caption.value = captionOf(x);
          if (!p.drive || (was && p.drive === was.drive)) p.drive = drive.value = x.drive;
          p.clip = x.id; touch(); sheet(null); drawClip(); hints();
        }));
        clipBox.replaceChildren(...(p.clip ? [h("div.clip", null, c ? clipPic(c) : pic({ ...p, photos: [] }), h("div", null, h("b", null, c ? c.name : "A clip from Videos"), c ? null : h("span.hint", null, S.clips ? "It isn't marked as edited on Videos any more." : "Videos didn't answer.")),
          button(".link", "Remove", () => { p.clip = ""; touch(); drawClip(); })), caution(p)].filter(Boolean) : waiting().length ? [button(".btn", "Pick a clip from Videos", choose)] : [h("span.hint", null, S.clips ? "Nothing edited is waiting on Videos." : "Videos didn't answer, so your clips aren't here.")]));
      }
      const shots = h("div.pics");
      function draw() {
        const pick = h("input", { type: "file", accept: "image/*", multiple: true, "aria-label": "Add photos", onchange: async (e) => {
          const files = [...e.target.files].slice(0, 20 - p.photos.length);
          if (!files.length) return;
          sending = files.length; touch(); draw();
          let bad = 0;
          for (const [i, f] of files.entries()) {
            working.textContent = "Adding photo " + (i + 1) + " of " + files.length + "\u2026";
            try { const b = await shrink(f), d = await call("/photo", null, b); pictures[d.id] = Promise.resolve(URL.createObjectURL(b)); p.photos.push(d.id); draw(); }
            catch (x) { bad++; }
          }
          sending = 0; draw(); hints();
          working.textContent = bad ? (bad === 1 ? "One photo wasn't added." : bad + " photos weren't added.") + " Check your connection and pick " + (bad === 1 ? "it" : "them") + " again." : "";
        } });
        const tool = (name, path, act) => { const b = button("", null, act, { "aria-label": name }); b.append(icon(path, 18)); return b; };
        shots.replaceChildren(...p.photos.map((id, i) => h("div.pic.shot", null, photo(id, "Photo " + (i + 1)), h("div.tools", null,
          i ? tool("Move photo " + (i + 1) + " earlier", LEFT, () => { p.photos.splice(i - 1, 0, p.photos.splice(i, 1)[0]); touch(); draw(); }) : h("span"),
          tool("Remove photo " + (i + 1), CROSS, () => { p.photos.splice(i, 1); touch(); draw(); hints(); })))),
          ...(p.photos.length < 20 && !sending ? [h("label.add", null, icon(PLUS, 26), pick)] : []));
      }
      const placeRow = h("div.three", { role: "group", "aria-labelledby": "f-on" }, PLACES.map((x) => {
        const b = button(".btn", x, () => { p.on = p.on.includes(x) ? p.on.filter((y) => y !== x) : PLACES.filter((y) => y === x || p.on.includes(y)); touch(); paint(); hints(); });
        const paint = () => { b.classList.toggle("on", p.on.includes(x)); b.setAttribute("aria-pressed", String(p.on.includes(x))); };
        paint(); return b;
      }));
      const finish = (status) => async () => {
        if (sending) return toast("Wait for the photos to finish.");
        if (!p.date || !p.time) return toast("Pick a day and time first.");
        if (p.drive.trim() && !goodDrive()) return toast("Check the Google Drive link.");
        if (p.link.trim() && !LINK.test(p.link.trim())) return toast("Check the link on X.");
        if (status === "ready" && !p.on.length) return toast("Pick at least one place to post.");
        const as = status === "ready" && !await cleared(p) ? "draft" : status;
        run(async () => {
          const s = await save({ ...p, link: p.link.trim(), drive: p.drive.trim(), status: as });
          dirty = false; go("");
          toast(as === "draft" ? "Draft saved" : as === "posted" ? "Saved" : past(s.date, s.time) ? "Saved. That time has passed, so there's no reminder." : reminderText(s) + ".");
        });
      };
      draw(); drawClip(); hints();
      const f = (id, name, ...kids) => h("div.f", null, id ? h("label", { htmlFor: "f-" + id }, name) : h("span.lab", null, name), kids);
      put(h("div.page", null,
        h("div.top", null, button(".link", "Cancel", back), posted ? null : button(".link", "Save draft", finish("draft"))),
        h("h1", null, p.fresh ? "New post" : "Edit post"),
        f("", "Clip", clipBox), f("title", "Name", title), f("", "Photos", shots, working), f("caption", "Caption", caption, count),
        h("div.f", null, h("span.lab", { id: "f-on" }, "Post to"), placeRow, where),
        h("div.f", null, h("div.pair", null, f("date", "Day", input("date", { type: "date" })), f("time", "Time", input("time", { type: "time" }))), when),
        posted ? f("link", "Its link on X", input("link", { type: "url", inputMode: "url", maxLength: 300, placeholder: "Paste the link", autocomplete: "off" }), linkHint) : null,
        f("drive", "Full-size file in Google Drive", drive, driveHint), f("note", "Note to self", note),
        h("div.f", null, button(".btn.go", posted ? "Save" : "Set reminder", finish(posted ? "posted" : "ready")), p.fresh ? null : button(".link", "Delete post", () => drop(p, () => { dirty = false; go(""); })))), "form", async () => {
        while (sending) await new Promise((ok) => setTimeout(ok, 200));
        return dirty ? { kind: "form", post: p } : null;
      });
    }

    // ---------- time to post ----------
    async function copyText(t) {
      try { await navigator.clipboard.writeText(t); }
      catch {
        const a = h("textarea", { value: t, style: "position:fixed;top:0;opacity:0" });
        document.body.append(a); a.select(); const ok = document.execCommand("copy"); a.remove();
        if (!ok) throw new Error("copy");
      }
    }
    function reminder(p) {
      const done = p.status === "posted";
      const tools = [p.caption ? button(".btn", "Copy caption", () => copy(p.caption)) : null, p.drive ? h("a.btn", { href: p.drive, target: "_blank", rel: "noopener noreferrer" }, p.clip ? "Video in Drive" : "Files in Drive") : null].filter(Boolean);
      const pair = (list) => (list.length ? h("div" + (list.length > 1 ? ".pair" : ".f"), null, list) : null);
      put(h("div.page", null,
        h("div.top", null, button(".link", "Plan", () => go("")), button(".link", "Edit", () => go("edit=" + p.id))),
        h("div", null, soft(say(p.date, { weekday: "long" }) + ", " + clock(p.time)), h("h1", null, done ? "Posted" : "Time to post")),
        p.photos.length > 1 ? h("div.pics", null, p.photos.map((id, i) => h("span.pic.shot", null, photo(id, "Photo " + (i + 1))))) : pic(p, ".hero"),
        h("p.why", null, nameOf(p)), caution(p), p.status === "draft" ? h("p.warn", null, "This is still a draft.") : null,
        p.caption ? h("p.quote", null, p.caption) : soft("No caption yet."), p.note ? h("p.soft", { style: "white-space:pre-line" }, p.note) : null,
        pair(tools),
        done ? (p.link ? h("a.btn.go", { href: p.link, target: "_blank", rel: "noopener" }, "Open on X") : button(".btn.go", "Add its link", () => postedSheet(p, reminder)))
          : pair(p.on.map((x) => h("a.btn.go", { href: OPEN[x], target: x === "Telegram" ? undefined : "_blank", rel: "noopener noreferrer" }, "Open " + x))),
        h("div.f", null, done ? button(".link", "It didn't go out", () => run(async () => reminder(await setStatus(p, "ready", "")))) : [button(".btn.on", "Mark as posted", () => postedSheet(p, reminder)),
          button(".link", "Remind me in an hour", () => run(async () => { const d = took((await call("/snooze", { id: p.id })).post); toast("You'll get another reminder at " + clock(local(d.snooze).time)); }))])), "post" + p.id);
    }

    // ---------- reminders on this device ----------
    const remind = (function () {
      const can = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const home = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
      let sub = null, known = false;
      const key = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
      // The planner's reminders have their own service worker, so they don't replace the Reposts reminders.
      const mine = (r) => (r && r.scope === new URL(SCOPE, location.href).href ? r : null);
      const active = (r) => r.active ? Promise.resolve(r) : new Promise((ok) => {
        const w = r.installing || r.waiting;
        w.addEventListener("statechange", () => { if (w.state === "activated") ok(r); });
      });
      async function start() {
        if (can) {
          try {
            const r = mine(await navigator.serviceWorker.getRegistration(SCOPE)), s = r && (await r.pushManager.getSubscription());
            if (s && Notification.permission === "granted") { sub = s; call("/subscribe", s.toJSON()).catch(() => {}); }
          } catch {}
        }
        known = true;
        if (screen === "home" && S) home();
      }
      async function on() {
        if (ios && !home) return "On iPhone, reminders only work from the Home Screen icon. Follow the steps below, then turn them on there.";
        if (!can) return ios ? "This iPhone can't show them yet. Check that iOS is up to date." : "This browser doesn't support reminders.";
        if ((await Notification.requestPermission()) !== "granted") return ios ? "Notifications are blocked. Allow them in iPhone Settings, Notifications, Dashboard, then try again." : "Notifications are blocked. Allow them for this site in your browser settings, then try again.";
        const [r, k] = await Promise.all([navigator.serviceWorker.register(SCOPE + "sw.js", { scope: SCOPE }).then(active), call("/key")]);
        const s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(k.key) });
        await call("/subscribe", s.toJSON());
        sub = s;
        return "Reminders are on. Send a test to check.";
      }
      async function off() {
        await call("/unsubscribe", { endpoint: sub.endpoint }); await sub.unsubscribe(); sub = null;
        return "Reminders are off on this device.";
      }
      async function test(post) {
        const r = await call("/test", { endpoint: sub.endpoint, post });
        return r.sent ? "Sent. It should arrive in a few seconds." : "The test didn't send. Turn reminders off and on, then try again.";
      }
      return { start, on, off, test, isOn: () => !!sub, isOff: () => known && !sub, forget: () => { sub = null; known = false; } };
    })();

    // ---------- reminder settings ----------
    function settings(said) {
      const status = h("p.soft", { role: "status" }, said || "");
      const next = S.posts.find((p) => p.status !== "posted" && !past(p.date, p.time)), on = remind.isOn();
      const act = (work) => async () => { if (busy) return; busy = true; status.textContent = "One moment\u2026"; try { settings(await work()); } catch (x) { status.textContent = why(x); } finally { busy = false; } };
      const part = (title, ...kids) => h("section.part", null, title ? h("h2", null, title) : null, kids);
      put(h("div.page", null, h("div.top", null, button(".link", "Plan", () => go(""))), h("h1", null, "Reminders"),
        part("", h("p", null, on ? "Reminders are on for this device." : "Reminders are off on this device."),
          on ? h("div.pair", null, button(".btn.go", "Send a test", act(() => remind.test(next ? next.id : ""))), button(".btn", "Turn off", act(remind.off))) : button(".btn.go", "Turn on reminders", act(remind.on)),
          status, on && next ? h("p.hint", null, "Tapping the test opens \u201c" + nameOf(next) + "\u201d.") : null),
        on ? null : part("Set up your iPhone", h("ol", null, h("li", null, "Open vibe.alyxyeen.com in Safari and sign in."), h("li", null, "Tap Share, then Add to Home Screen."), h("li", null, "Open Dashboard from its new icon and sign in once more."),
          h("li", null, "Open Plan, scroll down to Reminders, tap Set up reminders, then Turn on reminders, and choose Allow."), h("li", null, "Tap Send a test."))),
        h("div.f", null, h("label", { htmlFor: "s-lead" }, "When to remind me"), h("select", { id: "s-lead", onchange: (e) => { const lead = +e.target.value; run(async () => { S.lead = (await call("/settings", { lead })).lead; toast("Saved"); }); } },
          [0, 5, 10, 15, 30].map((m) => h("option", { value: m, selected: m === S.lead }, m ? m + " minutes before" : "At the exact time"))))), "settings");
    }

    // Tapping a reminder opens its post.
    if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data && typeof e.data.plan === "string") location.hash = /^[a-z0-9]+$/.test(e.data.plan) ? "#plan-post=" + e.data.plan : "#plan";
    });

    let started = false, shown = null;
    function load() {
      if (!token()) return;
      if (!started) { started = true; remind.start(); }
      const at = route();
      // A refresh only redraws the main screen, and never while something is being written or chosen.
      if (at === shown && screen && (screen !== "home" || typing() || busy)) return;
      shown = at;
      return show();
    }
    function clear() {
      turn++; asked++; started = false; shown = null; screen = ""; S = null; numbers = null; ideaBox = null; unsaved = null;
      for (const id in pictures) { pictures[id].then(URL.revokeObjectURL, () => {}); delete pictures[id]; }
      Object.assign(view, { list: "all", place: "", all: false, posted: false });
      remind.forget(); sheet(null);
      toastBox.replaceChildren(); screenBox.replaceChildren();
    }
    return { load, clear, keep };
  }
  return { mount };
})();
