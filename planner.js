// The Plan view: the content planner. Plans each week's posts, keeps ideas, and sends a reminder when it's time to post.
// Planner.mount(element, { server, token, signedOut }) sets it up. load() draws the screen the address asks for, clear() forgets everything,
// keep() holds unsaved writing through a reload.
// Its screens use addresses that start with #plan, so the back button works inside it.
window.Planner = (() => {
  "use strict";
  const CSS = `
.pl { --pl-side: #10131b; --pl-card: #151922; padding-bottom: 56px; }
.pl h1, .pl h2, .pl p, .pl ul, .pl ol { margin: 0; }
.pl :where(a) { color: var(--white); }
.pl button, .pl input, .pl textarea, .pl select { font: inherit; color: inherit; }
.pl :where(button), .pl-dlg :where(button) { padding: 0; border: 0; background: none; -webkit-tap-highlight-color: transparent; }
.pl svg, .pl-dlg svg { display: block; fill: none; stroke: currentColor; stroke-width: 2; }
.pl-h1, .pl h1 { font-size: clamp(40px, 6vw, 64px); font-weight: 800; font-stretch: 125%; letter-spacing: -.02em; line-height: .95; }
.pl h2, .pl-dlg h2 { font-size: 19px; font-weight: 700; font-stretch: 108%; letter-spacing: -.015em; line-height: 1.25; }
.pl-b { display: inline-grid; place-items: center; min-height: 46px; padding: 0 20px; border: 1.5px solid var(--edge); border-radius: 99px; text-align: center; text-decoration: none; color: var(--white); font-weight: 600; }
.pl-b.pl-full { background: var(--blue); border-color: var(--blue); color: #0a0c11; font-weight: 700; }
.pl-b.pl-hot { border-color: var(--blue); color: var(--blue); }
.pl-b.pl-on { background: var(--pink); border-color: var(--pink); color: #0a0c11; }
.pl-sq { width: 46px; padding: 0; }
.pl-link { min-height: 44px; text-decoration: underline; text-decoration-color: var(--edge); text-underline-offset: 5px; color: var(--soft); font-weight: 500; }
.pl-plus { color: var(--blue); font-weight: 650; min-height: 44px; padding: 0 4px; flex: none; }
.pl-x { width: 44px; height: 44px; display: grid; place-items: center; color: var(--soft); flex: none; }
.pl-hint { font-size: 14px; color: var(--soft); }
.pl-warn { color: var(--pink); }
.pl input, .pl textarea, .pl select { width: 100%; border: 1.5px solid var(--edge); border-radius: 10px; background: var(--lift); font-size: 16px; -webkit-appearance: none; appearance: none; }
.pl input, .pl select { height: 50px; padding: 0 14px; }
.pl select { padding-right: 38px; background: var(--lift) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%239ba4b7' stroke-width='2'%3E%3Cpath d='M3 6l5 5 5-5'/%3E%3C/svg%3E") no-repeat right 14px center; font-weight: 500; }
.pl input[type=date], .pl input[type=time] { min-width: 0; text-align: left; }
.pl input::-webkit-date-and-time-value { text-align: left; }
.pl input[type=file] { border: 0; }
.pl textarea { padding: 12px 14px; resize: vertical; min-height: 116px; display: block; }
.pl label, .pl-lab { font-weight: 500; }
@media (hover: hover) { .pl :where(a):hover { color: var(--blue); } .pl-b:not(.pl-full):not(.pl-on):hover { background: var(--lift); } .pl-b.pl-full:hover { background: var(--white); border-color: var(--white); } .pl-link:hover { color: var(--white); } }

/* week */
.pl-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px 32px; padding: 30px 0 22px; }
.pl-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.pl-filters { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 0 16px; margin-left: -10px; }
.pl-filters button { min-height: 40px; padding: 0 14px; border-radius: 99px; color: var(--soft); font-weight: 500; font-size: 15px; }
.pl-filters button:hover { color: var(--white); background: var(--lift); }
.pl-filters [aria-pressed=true] { background: var(--pink); color: #0a0c11; font-weight: 650; }
.pl-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 20px; margin: 0 0 14px; padding: 6px 16px; background: var(--lift); border-left: 4px solid var(--pink); }
.pl-week { display: flex; border-top: 1px solid var(--rule); min-height: 620px; }
.pl-days { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(7, minmax(112px, 1fr)); overflow-x: auto; }
.pl-day { border-right: 1px solid var(--rule); padding: 16px 8px 24px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.pl-day h2 { margin: 0 4px 6px; font-size: 15px; font-weight: 500; font-stretch: 100%; color: var(--soft); display: flex; justify-content: space-between; align-items: baseline; }
.pl-num { font-size: 26px; font-weight: 750; font-stretch: 115%; line-height: 1; color: var(--white); font-variant-numeric: tabular-nums; }
.pl-day.pl-today h2, .pl-day.pl-today .pl-num { color: var(--pink); }
.pl-none { margin: 8px 4px; color: var(--soft); font-size: 14px; }
.pl-post { width: 100%; text-align: left; border: 1.5px solid var(--pl-card); border-radius: 12px; background: var(--pl-card); overflow: hidden; overflow-wrap: anywhere; }
.pl-post[aria-pressed=true] { border-color: var(--blue); }
.pl-post img { width: 100%; height: 84px; object-fit: cover; object-position: 50% 25%; display: block; background: var(--lift); }
.pl-post > span { display: block; padding: 10px; }
.pl-post b, .pl-post i { display: block; font-weight: 650; font-style: normal; }
.pl-post i { font-weight: 450; margin: 2px 0 8px; }
.pl-post small { display: block; font-size: 13px; color: var(--soft); }
.pl-st { display: flex !important; align-items: center; gap: 6px; font-size: 13px; color: var(--soft); }
.pl-st.pl-ready { color: var(--pink); } .pl-st.pl-posted { color: var(--blue); }
.pl-st svg { stroke-width: 1.6; } .pl-st.pl-ready circle { fill: var(--pink); } .pl-st.pl-posted circle { fill: var(--blue); }
.pl-slot { border: 1.5px dashed var(--edge); border-radius: 12px; padding: 10px; color: var(--soft); overflow-wrap: anywhere; }
.pl-slot b { display: block; font-weight: 650; color: var(--white); }
.pl-slot div { display: flex; justify-content: space-between; align-items: center; margin: 4px 0 -8px; }
.pl-side { flex: 0 0 300px; padding: 20px 22px 32px; background: var(--pl-side); display: flex; flex-direction: column; gap: 32px; }
.pl-det { overflow-wrap: anywhere; }
.pl-det h2 { margin-bottom: 12px; }
.pl-det p { color: var(--soft); } .pl-det p + p { margin-top: 14px; white-space: pre-line; }
.pl-acts { display: flex; flex-direction: column; gap: 8px; margin-top: 18px; }
.pl-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 4px 0; border-bottom: 1px solid var(--rule); }
.pl-row > span:first-child { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.pl-addidea { display: flex; gap: 8px; margin-top: 14px; }
.pl-addidea input { flex: 1; min-width: 0; }
@media (max-width: 859px) {
  .pl-top { padding-top: 22px; } .pl-tools { gap: 8px; } .pl-tools .pl-b:not(.pl-sq) { padding: 0 16px; }
  .pl-week { flex-direction: column; }
  .pl-days { display: block; flex: none; }
  .pl-day { border-right: 0; border-bottom: 1px solid var(--rule); padding: 16px 0 18px; }
  .pl-day h2 { margin: 0; justify-content: flex-start; gap: 10px; font-size: 16px; }
  .pl-day h2 .pl-num { order: -1; min-width: 30px; }
  .pl-none { margin: 0; }
  .pl-post { display: flex; }
  .pl-post img { width: 104px; height: auto; min-height: 104px; flex: none; }
  .pl-post > span { flex: 1; min-width: 0; }
  .pl-day .pl-det { padding: 6px 14px 16px; background: var(--pl-side); border-radius: 0 0 12px 12px; }
  .pl-day .pl-det h2 { display: none; }
  .pl-side { flex: none; margin-top: 18px; padding: 24px 18px 32px; border-radius: 12px; }
  .pl-side .pl-det { display: none; }
}
@media (min-width: 860px) { .pl-day .pl-det { display: none; } }

/* form, reminder and settings */
.pl-page { max-width: 560px; margin: 0 auto; padding: 28px 0 24px; display: flex; flex-direction: column; gap: 22px; font-size: 16px; }
.pl-head { display: flex; justify-content: space-between; align-items: center; }
.pl-f { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.pl-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.pl-three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.pl-three .pl-b { padding: 0; }
.pl-shot { position: relative; height: 112px; background: var(--lift); border-radius: 10px; overflow: hidden; }
.pl-shot img { width: 100%; height: 100%; object-fit: cover; display: block; }
.pl-shot div { position: absolute; inset: auto 0 0; display: flex; justify-content: space-between; }
.pl-shot button { width: 44px; height: 44px; display: grid; place-items: center; background: #0a0c11cc; color: var(--white); }
.pl-add { height: 112px; border: 1.5px dashed var(--edge); border-radius: 10px; background: var(--lift); display: grid; place-items: center; cursor: pointer; position: relative; color: var(--blue); }
.pl-add input { position: absolute; inset: 0; height: 100%; opacity: 0; cursor: pointer; font-size: 0; }
.pl-add:focus-within { outline: 3px solid var(--white); outline-offset: 3px; }
.pl-end { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.pl-b.pl-big { min-height: 54px; font-size: 17px; }
.pl-pics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.pl-pics img { width: 100%; height: 84px; object-fit: cover; display: block; background: var(--lift); border-radius: 8px; }
.pl-quote { padding: 14px 16px; background: var(--lift); border-radius: 10px; white-space: pre-wrap; overflow-wrap: anywhere; }
.pl ol { padding-left: 22px; display: grid; gap: 8px; color: var(--soft); }
.pl section.pl-set { display: flex; flex-direction: column; gap: 12px; padding-bottom: 22px; border-bottom: 1px solid var(--rule); }
.pl-usual { display: grid; gap: 8px; padding: 12px; background: var(--lift); border-radius: 12px; }
.pl-usual input, .pl-usual select { background-color: var(--night); }
.pl-load { padding: 96px 0; text-align: center; color: var(--soft); }
.pl-toast { position: fixed; left: 50%; bottom: calc(20px + env(safe-area-inset-bottom)); transform: translateX(-50%); width: max-content; max-width: calc(100vw - 40px); padding: 12px 20px; background: var(--white); color: #0a0c11; border-radius: 99px; font-weight: 600; z-index: 20; }
.pl-dlg { border: 1.5px solid var(--edge); border-radius: 16px; background: var(--lift); color: var(--white); padding: 22px; width: min(360px, calc(100vw - 40px)); font: 400 16px/1.5 var(--font-sans); }
.pl-dlg::backdrop { background: #000a; }
.pl-dlg p { margin: 8px 0 18px; color: var(--soft); }
.pl-dlg button { font: inherit; cursor: pointer; }
`;
  // The planner's reminders have a service worker of their own here, so they don't replace the Reposts reminders.
  const SCOPE = "/plan/";

  function mount(host, { server, token, signedOut }) {
    const SERVER = server;
    document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));
    host.classList.add("pl");
    let toastBox = null;

    const ZONE = "America/Denver", DAY = 864e5;
    const NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const PLACES = ["X", "Telegram", "Instagram"], LABEL = { draft: "Draft", ready: "Ready", posted: "Posted" };
    const OPEN = { X: "https://x.com/", Telegram: "tg://", Instagram: "https://www.instagram.com/" };
    const state = { from: "", week: null, ideas: null, filter: "All", sel: "", lead: 15 };

    // ---------- making elements ----------
    // h("button.b.hot", { onclick }, "Text", child...)
    function h(tag, props, ...kids) {
      const [name, ...cls] = tag.split("."), el = document.createElement(name);
      if (cls.length) el.className = cls.map((c) => "pl-" + c).join(" ");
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
      t.innerHTML = '<svg width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
      return t.content.firstChild;
    }
    const LEFT = "M15 5l-7 7 7 7", RIGHT = "M9 5l7 7-7 7", CROSS = "M6 6l12 12M18 6L6 18", PLUS = "M12 5v14M5 12h14";
    const BELL = "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4";
    function dot(status) {
      const s = h("span.st." + status), t = document.createElement("template");
      t.innerHTML = '<svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="4"/></svg>';
      s.append(t.content.firstChild, LABEL[status]);
      return s;
    }
    let toastTimer = 0;
    function toast(text) {
      const t = toastBox;
      t.textContent = text; t.hidden = false;
      clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 4000);
    }
    function ask(title, text, yes, no) {
      return new Promise((done) => {
        const d = h("dialog.dlg", { onclose: () => { d.remove(); done(d.returnValue === "yes"); } }, h("h2", null, title), h("p", null, text),
          h("div.two", null, h("button.b", { onclick: () => d.close("no") }, no), h("button.b.hot", { onclick: () => d.close("yes") }, yes)));
        document.body.append(d); d.showModal();
      });
    }

    // ---------- dates, always in Denver ----------
    const parts = (at) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(at)).map((x) => [x.type, x.value]));
    const local = (at) => { const p = parts(at); return { date: p.year + "-" + p.month + "-" + p.day, time: p.hour + ":" + p.minute }; };
    const utc = (d) => Date.parse(d + "T00:00:00Z");
    const plus = (d, n) => new Date(utc(d) + n * DAY).toISOString().slice(0, 10);
    const dow = (d) => (new Date(utc(d)).getUTCDay() + 6) % 7;
    const monday = (d) => plus(d, -dow(d));
    const isDate = (d) => /^20\d\d-\d\d-\d\d$/.test(d) && !isNaN(utc(d));
    const month = (d) => new Date(utc(d)).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
    const dayNum = (d) => +d.slice(8);
    const clock = (t) => { const [a, b] = t.split(":"); return (a % 12 || 12) + ":" + b + (a < 12 ? " AM" : " PM"); };
    const past = (d, t) => { const n = local(Date.now()); return d + t <= n.date + n.time; };
    // The clock time some minutes earlier, and whether that is the day before.
    function earlier(t, min) {
      const m = +t.slice(0, 2) * 60 + +t.slice(3) - min, w = (m + 1440) % 1440;
      return clock(String(Math.floor(w / 60)).padStart(2, "0") + ":" + String(w % 60).padStart(2, "0")) + (m < 0 ? " the day before" : "");
    }
    const elsewhere = () => { const n = new Date(); return local(+n).time !== String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0"); };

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
      if (!r.ok) throw new Error(r.status === 404 ? "gone" : "server");
      return raw === "get" ? r.blob() : r.json();
    }
    const why = (e) => ({ signin: "You're signed out. Sign in again to see your planner.", offline: "Couldn't reach the server. Check your connection, then try again.", gone: "That post isn't there any more." }[e.message] || "That didn't work. Try again in a minute.");
    // Runs something once per tap, and says so if it fails.
    async function run(button, work) {
      if (button && button.disabled) return;
      if (button) button.disabled = true;
      try { return await work(); } catch (e) { toast(why(e)); } finally { if (button) button.disabled = false; }
    }
    const pictures = {};
    function picture(id, alt) {
      const img = h("img", { alt: alt || "" });
      pictures[id] = pictures[id] || call("/photo/" + id, null, "get").then(URL.createObjectURL);
      pictures[id].then((u) => { img.src = u; }, () => { delete pictures[id]; });
      return img;
    }
    const name = (p) => p.title || (p.caption ? p.caption.split("\n")[0].slice(0, 60) : "Untitled post");

    // ---------- moving between screens ----------
    let turn = 0;
    const go = (hash) => { const to = "#plan-" + hash; if (location.hash === to) show(); else location.hash = to; };
    const route = () => (/^#plan(-|$)/.test(location.hash) ? location.hash.replace(/^#plan-?/, "") : "");
    async function show() {
      const mine = ++turn, [what, arg = ""] = route().split("="), stale = () => mine !== turn;
      const old = document.querySelector("dialog.pl-dlg[open]"); if (old) old.close("no");
      try {
        if (what === "new") return form(blank(isDate(arg) ? { date: arg } : {}));
        if (what === "settings") { const d = await call("/week", { from: monday(local(Date.now()).date) }); if (!stale()) { state.lead = d.lead; settings(d); } return; }
        if (what === "edit" || what === "post") {
          const d = (await Promise.all([call("/post", { id: arg }), state.week || call("/week", { from: monday(local(Date.now()).date) }).then((w) => { state.lead = w.lead; })]))[0];
          if (!stale()) (what === "edit" ? form : reminder)(d.post);
          return;
        }
        const from = isDate(arg) ? monday(arg) : state.from && what !== "today" ? state.from : monday(local(Date.now()).date);
        if (state.from !== from) { state.from = from; state.week = null; }
        if (state.week) week();
        const [w, i] = await Promise.all([call("/week", { from }), call("/ideas")]);
        if (stale()) return;
        state.week = w; state.lead = w.lead; state.ideas = i.ideas;
        week();
      } catch (e) {
        if (stale()) return;
        put(h("div.page", null, h("p", { role: "status" }, why(e)), h("button.b", { onclick: () => (e.message === "gone" ? go("today") : e.message === "signin" ? signedOut() : show()) }, e.message === "gone" ? "Go to this week" : "Try again")));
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
    const takeHeld = () => { const left = held; held = null; return left && left.at === route() ? left.what : null; };
    function put(el, which, writing) {
      host.replaceChildren(el);
      unsaved = writing || null; drawnAt = route();
      if (which !== screen || !which) scrollTo(0, 0);
      screen = which || "";
    }

    // ---------- week ----------
    const DOTS = " · ";
    const slotKey = (date, s) => date + " " + (dow(date) + s.time + s.title).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40);
    function openSlots(date) {
      const w = state.week;
      return w.usual.filter((s) => s.dow === dow(date) && !past(date, s.time)).map((s) => ({ ...s, date, key: slotKey(date, s) }))
        .filter((s) => !w.skipped.includes(s.key) && !w.posts.some((p) => p.slot === s.key));
    }
    const blank = (x) => {
      const now = local(Date.now());
      return { id: crypto.randomUUID().replaceAll("-", ""), date: past(now.date, "18:00") ? plus(now.date, 1) : now.date, time: "18:00", title: "", caption: "", note: "", drive: "", photos: [], on: ["X", "Telegram"], status: "draft", slot: "", fresh: true, ...x };
    };
    const strip = ({ fresh, ...p }) => p;
    async function save(p) {
      const d = await call("/save", { post: strip(p) });
      state.week = null;
      return d.post;
    }
    const again = async (sel) => { if (sel !== undefined) state.sel = sel; const from = state.from; const w = await call("/week", { from }); if (from === state.from) { state.week = w; if (screen === "week") week(); } };

    function week() {
      const w = state.week, days = Array.from({ length: 7 }, (_, i) => plus(state.from, i)), today = local(Date.now()).date, end = days[6];
      const view = w.posts.filter((p) => state.filter === "All" || p.on.includes(state.filter));
      if (!view.some((p) => p.id === state.sel)) state.sel = (matchMedia("(min-width:860px)").matches && (view.find((p) => p.status !== "posted" && p.date >= today) || view[0]) || {}).id || "";
      const slots = state.filter === "All" ? days.flatMap(openSlots) : [];
      const heading = month(state.from) + " " + dayNum(state.from) + " to " + (month(end) === month(state.from) ? "" : month(end) + " ") + dayNum(end);
      const thisWeek = state.from === monday(today);

      const addSlot = (s) => save(blank({ date: s.date, time: s.time, title: s.title, on: s.on, slot: s.key }));
      const slotCard = (s) => h("div.slot", null, h("b", null, clock(s.time)), s.title, h("div", null,
        h("button.plus", { "aria-label": "Add " + s.title + ", " + LONG[s.dow], onclick: (e) => run(e.currentTarget, async () => { const p = await addSlot(s); await again(p.id); }) }, "Add"),
        h("button.x", { "aria-label": "Remove " + s.title + ", " + LONG[s.dow] + ", from this week", onclick: (e) => run(e.currentTarget, async () => { await call("/skip", { slot: s.key }); await again(); }) }, icon(CROSS, 16))));
      const card = (p) => h("button.post", { "aria-pressed": String(p.id === state.sel), onclick: () => { state.sel = p.id === state.sel && !matchMedia("(min-width:860px)").matches ? "" : p.id; week(); } },
        p.photos.length ? picture(p.photos[0]) : null,
        h("span", null, h("b", null, clock(p.time)), h("i", null, name(p)), h("small", null, p.on.join(", ")), dot(p.status)));

      put(h("div", null,
        h("header.top", null, h("h1", null, heading), h("div.tools", null,
          h("button.b.sq", { "aria-label": "Previous week", onclick: () => go("week=" + plus(state.from, -7)) }, icon(LEFT)),
          h("button.b.sq", { "aria-label": "Next week", onclick: () => go("week=" + plus(state.from, 7)) }, icon(RIGHT)),
          thisWeek ? null : h("button.b", { onclick: () => go("today") }, "Today"),
          h("a.b.sq", { href: "#plan-settings", "aria-label": "Reminders and settings" }, icon(BELL)),
          h("a.b.full", { href: "#plan-new" + (!thisWeek && state.from > today ? "=" + state.from : "") }, "New post"))),
        h("div.filters", { role: "group", "aria-label": "Show posts for" }, ["All", ...PLACES].map((f) => h("button", { "aria-pressed": String(state.filter === f), onclick: () => { state.filter = f; week(); } }, f))),
        remind.isOff() ? h("div.bar", null, h("span", null, "Reminders are off on this device."), h("a.plus", { href: "#plan-settings", style: "display:grid;place-items:center" }, "Set up")) : null,
        slots.length > 1 ? h("div.bar", null, h("span", null, "Your usual week has " + slots.length + " posts to add."),
          h("button.plus", { onclick: (e) => run(e.currentTarget, async () => { try { for (const s of slots) await addSlot(s); } finally { await again(); } }) }, "Add all")) : null,
        h("main.week", null,
          h("div.days", null, days.map((d, i) => {
            const posts = view.filter((p) => p.date === d), free = slots.filter((s) => s.date === d);
            return h("section.day" + (d === today ? ".today" : ""), { "aria-label": LONG[i] + ", " + month(d) + " " + dayNum(d) },
              h("h2", null, h("span", null, NAMES[i]), h("span.num", null, String(dayNum(d)))),
              posts.map((p) => [card(p), p.id === state.sel ? details(p) : null]), free.map(slotCard),
              posts.length + free.length ? null : h("p.none", null, "Nothing planned"));
          })),
          h("aside.side", null, state.sel ? details(view.find((p) => p.id === state.sel)) : null, ideas(days, today)))), "week", () => host.querySelector("[aria-label='New idea']").value);
    }

    function reminderText(p) {
      if (p.status === "posted") return "No reminder, it's posted";
      if (p.snooze > Date.now()) return "Reminder: " + clock(local(p.snooze).time);
      return p.reminded === p.date + " " + p.time || past(p.date, p.time) ? "Reminder time has passed" : "Reminder: " + (state.lead ? earlier(p.time, state.lead) : clock(p.time));
    }
    function details(p) {
      const next = { draft: ["Mark as ready", "ready"], ready: ["Mark as posted", "posted"], posted: ["Move back to draft", "draft"] }[p.status];
      return h("section.det", null, h("h2", null, name(p)),
        h("p", null, LONG[dow(p.date)] + " at " + clock(p.time), h("br"), reminderText(p), p.on.length ? h("br") : null, p.on.join(", ")),
        p.note ? h("p", null, p.note) : null,
        h("div.acts", null,
          h("button.b.hot", { onclick: (e) => run(e.currentTarget, async () => { await call("/status", { id: p.id, status: next[1] }); await again(); }) }, next[0]),
          h("div.two", null, h("a.b", { href: "#plan-edit=" + p.id }, "Edit"), h("a.b", { href: "#plan-post=" + p.id }, "Open"))));
    }

    function ideas(days, today) {
      const free = [3, 1, 5, 6, 0, 2, 4].map((i) => days[i]).filter((d) => !past(d, "18:00"));
      const field = h("input", { value: takeHeld() || "", placeholder: "New idea", "aria-label": "New idea", maxLength: 120, enterKeyHint: "done", autocomplete: "off" });
      const set = (d) => { state.ideas = d.ideas; week(); };
      return h("section", null, h("h2", null, "Ideas"),
        state.ideas.map((x) => h("div.row", null, h("span", null, x.title),
          free.length ? h("button.plus", { "aria-label": "Add to week: " + x.title, onclick: (e) => run(e.currentTarget, async () => {
            const count = (d) => state.week.posts.filter((p) => p.date === d).length;
            const day = free.find((d) => count(d) < 2) || free[0];
            const p = await save(blank({ date: day, title: x.title }));
            state.filter = "All";
            state.ideas = (await call("/idea-remove", { id: x.id })).ideas;
            await again(p.id);
            toast("Added to " + LONG[dow(day)] + ". Add a photo and caption.");
          }) }, "Add") : null,
          h("button.x", { "aria-label": "Delete idea: " + x.title, onclick: async (e) => { const b = e.currentTarget; if (await ask("Delete this idea?", x.title, "Delete", "Keep")) run(b, async () => set(await call("/idea-remove", { id: x.id }))); } }, icon(CROSS, 16)))),
        state.ideas.length ? null : h("p", { style: "margin:10px 0 0;color:var(--soft)" }, "Save ideas here, then add them to a week."),
        h("form.addidea", { onsubmit: (e) => { e.preventDefault(); const t = field.value.trim(); if (t) run(e.submitter, async () => { set(await call("/idea-add", { title: t })); }); } }, field, h("button.b", { type: "submit" }, "Save")));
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
      const kept = takeHeld();
      if (kept) post = kept;
      const p = { ...post, on: [...post.on], photos: [...post.photos] }, posted = p.status === "posted";
      let dirty = !!kept, sending = 0;
      const touch = () => { dirty = true; };
      const input = (key, props) => h("input", { id: "f-" + key, value: p[key], oninput: (e) => { p[key] = e.target.value; touch(); hints(); }, ...props });
      const caption = h("textarea", { id: "f-caption", value: p.caption, rows: 5, maxLength: 5000, oninput: (e) => { p.caption = e.target.value; touch(); hints(); } });
      const note = h("textarea", { id: "f-note", value: p.note, rows: 2, maxLength: 1000, style: "min-height:76px", oninput: (e) => { p.note = e.target.value; touch(); } });
      const count = h("span.hint"), where = h("span.hint"), when = h("span.hint"), busy = h("span.hint", { role: "status" }), driveHint = h("span.hint");
      const goodDrive = () => { try { const u = new URL(p.drive.trim()); return u.protocol === "https:" && u.hostname === "drive.google.com"; } catch { return false; } };
      const back = async () => { if (!dirty && !sending || await ask("Leave without saving?", "Your changes to this post will be lost.", "Leave", "Keep editing")) { sending = 0; dirty = false; go("week=" + (state.from || p.date)); } };

      function hints() {
        const n = xCount(p.caption), on = (x) => p.on.includes(x);
        count.textContent = n + " of 280 for X" + (on("X") && n > 280 ? ". Too long by " + (n - 280) + "." : "");
        count.classList.toggle("pl-warn", on("X") && n > 280);
        where.textContent = (on("X") && on("Telegram") ? "You post it on X, then your bot copies it to Telegram." : p.on.length ? "You get one reminder with a button for each app." : "Pick at least one place to post.") + (on("X") && p.photos.length > 4 ? " X takes up to 4 photos." : "");
        const early = p.date && p.time ? state.lead ? earlier(p.time, state.lead) : clock(p.time) : "";
        when.textContent = !early ? "Pick a day and time." : posted ? "It's posted, so there's no reminder." : past(p.date, p.time) ? "That time has passed, so you won't get a reminder." : "You'll get a reminder at " + early + "." + (elsewhere() ? " Times are Denver time." : "");
        driveHint.textContent = p.drive.trim() && !goodDrive() ? "Paste a link that starts with https://drive.google.com/" : "Opens the full-size files when it's time to post.";
        driveHint.classList.toggle("pl-warn", !!p.drive.trim() && !goodDrive());
      }
      const shots = h("div.three");
      function draw() {
        const pick = h("input", { type: "file", accept: "image/*", multiple: true, "aria-label": "Add photos", onchange: async (e) => {
          const files = [...e.target.files].slice(0, 20 - p.photos.length);
          if (!files.length) return;
          sending = files.length; touch(); draw();
          let bad = 0;
          for (const [i, f] of files.entries()) {
            busy.textContent = "Adding photo " + (i + 1) + " of " + files.length + "…";
            try { const b = await shrink(f), d = await call("/photo", null, b); pictures[d.id] = Promise.resolve(URL.createObjectURL(b)); p.photos.push(d.id); draw(); }
            catch (x) { bad++; }
          }
          sending = 0; draw(); hints();
          busy.textContent = bad ? (bad === 1 ? "One photo wasn't added." : bad + " photos weren't added.") + " Check your connection and pick " + (bad === 1 ? "it" : "them") + " again." : "";
        } });
        shots.replaceChildren(...p.photos.map((id, i) => h("div.shot", null, picture(id, "Photo " + (i + 1)), h("div", null,
          i ? h("button", { type: "button", "aria-label": "Move photo " + (i + 1) + " earlier", onclick: () => { p.photos.splice(i - 1, 0, p.photos.splice(i, 1)[0]); touch(); draw(); } }, icon(LEFT, 18)) : h("span"),
          h("button", { type: "button", "aria-label": "Remove photo " + (i + 1), onclick: () => { p.photos.splice(i, 1); touch(); draw(); hints(); } }, icon(CROSS, 18))))),
          ...(p.photos.length < 20 && !sending ? [h("label.add", null, icon(PLUS, 26), pick)] : []));
      }
      const placeRow = h("div.three", { role: "group", "aria-labelledby": "f-on" }, PLACES.map((x) => {
        const b = h("button.b", { type: "button", onclick: () => { p.on = p.on.includes(x) ? p.on.filter((y) => y !== x) : PLACES.filter((y) => y === x || p.on.includes(y)); touch(); paint(); hints(); } }, x);
        const paint = () => { b.classList.toggle("pl-on", p.on.includes(x)); b.setAttribute("aria-pressed", String(p.on.includes(x))); };
        paint(); return b;
      }));
      const finish = (status) => (e) => {
        if (sending) return toast("Wait for the photos to finish.");
        if (!p.date || !p.time) return toast("Pick a day and time first.");
        if (p.drive.trim() && !goodDrive()) return toast("Check the Google Drive link.");
        if (status === "ready" && !p.on.length) return toast("Pick at least one place to post.");
        run(e.currentTarget, async () => {
          const s = await save({ ...p, status });
          dirty = false; state.sel = s.id; state.filter = "All";
          go("week=" + s.date);
          toast(status === "draft" ? "Draft saved." : status === "posted" ? "Saved." : s.snooze || !s.reminded ? "Reminder set for " + (s.snooze ? clock(local(s.snooze).time) : state.lead ? earlier(s.time, state.lead) : clock(s.time)) + "." : "Saved. That time has passed, so there's no reminder.");
        });
      };
      draw(); hints();
      put(h("div.page", null,
        h("div.head", null, h("button.link", { style: "text-decoration:none", onclick: back }, "Cancel"), posted ? null : h("button.link", { style: "color:var(--ink)", onclick: finish("draft") }, "Save draft")),
        h("h1", null, p.fresh ? "New post" : "Edit post"),
        h("div.f", null, h("label", { htmlFor: "f-title" }, "Title"), input("title", { maxLength: 120, placeholder: "Only you see this", autocomplete: "off" })),
        h("div.f", null, h("span.lab", null, "Photos"), shots, busy),
        h("div.f", null, h("label", { htmlFor: "f-caption" }, "Caption"), caption, count),
        h("div.f", null, h("span.lab", { id: "f-on" }, "Post to"), placeRow, where),
        h("div.f", null, h("div.two", null,
          h("div.f", null, h("label", { htmlFor: "f-date" }, "Post on"), input("date", { type: "date" })),
          h("div.f", null, h("label", { htmlFor: "f-time" }, "At"), input("time", { type: "time" }))), when),
        h("div.f", null, h("label", { htmlFor: "f-drive" }, "Full-size photos in Google Drive"), input("drive", { type: "url", inputMode: "url", maxLength: 500, placeholder: "Paste the link", autocomplete: "off" }), driveHint),
        h("div.f", null, h("label", { htmlFor: "f-note" }, "Note to self"), note),
        h("div.end", null, h("button.b.full.big", { onclick: finish(posted ? "posted" : "ready") }, posted ? "Save" : "Set reminder"),
          p.fresh ? null : h("button.link", { onclick: async (e) => { const b = e.currentTarget; if (await ask("Delete this post?", "Its caption and photos here are deleted too. Google Drive isn't touched.", "Delete", "Keep")) run(b, async () => { await call("/delete", { id: p.id }); if (p.slot) await call("/skip", { slot: p.slot }); state.week = null; go("week=" + (state.from || p.date)); toast("Post deleted."); }); } }, "Delete post"))), "form", async () => {
        while (sending) await new Promise((ok) => setTimeout(ok, 200));
        return dirty ? p : null;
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
    function reminder(p, undo) {
      const done = p.status === "posted", bot = p.on.includes("X") && p.on.includes("Telegram");
      const apps = p.on.filter((x) => !(bot && x === "Telegram")).reverse();
      const copy = h("button.b", { onclick: async () => { try { await copyText(p.caption); copy.textContent = "Copied"; setTimeout(() => { copy.textContent = "Copy caption"; }, 2500); } catch { toast("Couldn't copy. Press and hold the caption instead."); } } }, "Copy caption");
      const tools = [p.caption ? copy : null, p.drive ? h("a.b", { href: p.drive, target: "_blank", rel: "noopener noreferrer" }, "Photos in Drive") : null].filter(Boolean);
      const pair = (list) => (list.length ? h("div" + (list.length > 1 ? ".two" : ".f"), null, list) : null);
      const set = (status) => (e) => run(e.currentTarget, async () => { const d = await call("/status", { id: p.id, status }); state.week = null; reminder(d.post, p.status); });
      put(h("div.page.now", null,
        h("div.head", null, h("a.link", { href: "#plan-week=" + p.date, style: "padding:11px 0" }, "Week"), h("a.link", { href: "#plan-edit=" + p.id, style: "padding:11px 0" }, "Edit")),
        h("div", null, h("p", { style: "margin-bottom:8px;color:var(--soft)" }, LONG[dow(p.date)] + ", " + clock(p.time) + (p.title ? DOTS + p.title : "")), h("h1", null, done ? "Posted" : "Time to post")),
        p.status === "draft" ? h("p.warn", null, "This is still a draft.") : null,
        p.photos.length ? h("div.pics", null, p.photos.map((id, i) => picture(id, "Photo " + (i + 1)))) : null,
        p.caption ? h("p.quote", null, p.caption) : h("p.quote", { style: "color:var(--dim)" }, "No caption yet."),
        p.note ? h("p", { style: "color:var(--soft);white-space:pre-line" }, p.note) : null,
        pair(tools),
        pair(apps.map((x) => h("a.b.full.big", { href: OPEN[x], target: x === "Telegram" ? undefined : "_blank", rel: "noopener noreferrer" }, "Open " + x))),
        bot ? h("p.hint", null, "Your bot copies it from X to Telegram.") : null,
        h("div.end", null,
          h("button.b.big" + (done ? ".hot" : ".on"), { onclick: set(done ? (undo && undo !== "posted" ? undo : "ready") : "posted") }, done ? "Undo" : "Mark as posted"),
          done ? null : h("button.link", { onclick: (e) => run(e.currentTarget, async () => { const d = await call("/snooze", { id: p.id }); state.week = null; toast("You'll get another reminder at " + clock(local(d.post.snooze).time) + "."); }) }, "Remind me in an hour"))), "post" + p.id);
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
        if (screen === "week" && state.week) week();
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

    // ---------- settings ----------
    function settings(w, said) {
      const say = h("p", { role: "status", style: "color:var(--soft)" }, said || "");
      const next = w.posts.find((p) => p.status !== "posted" && !past(p.date, p.time)) || w.posts[0];
      const act = (work) => (e) => run(e.currentTarget, async () => { say.textContent = "One moment…"; try { const t = await work(); settings(w, t); } catch (x) { say.textContent = why(x); } });
      const kept = takeHeld();
      const usual = (kept || w.usual).map((s) => ({ ...s, on: [...s.on] }));
      const list = h("div.f"), saveUsual = h("button.b.hot", { hidden: !kept, onclick: (e) => run(e.currentTarget, async () => {
        if (usual.some((s) => !s.title.trim() || !s.time)) return toast("Give each one a title and time.");
        const d = await call("/settings", { usual }); state.week = null; settings({ ...w, usual: d.usual }); toast("Your usual week is saved.");
      }) }, "Save usual week");
      const touch = () => { saveUsual.hidden = false; };
      const draw = () => list.replaceChildren(...usual.map((s, i) => h("div.usual", { role: "group", "aria-label": "Usual post " + (i + 1) },
        h("div.two", null,
          h("select", { "aria-label": "Day", onchange: (e) => { s.dow = +e.target.value; touch(); } }, LONG.map((d, n) => h("option", { value: n, selected: n === s.dow }, d))),
          h("input", { type: "time", "aria-label": "Time", value: s.time, oninput: (e) => { s.time = e.target.value; touch(); } })),
        h("input", { "aria-label": "Title", value: s.title, maxLength: 120, placeholder: "Title", oninput: (e) => { s.title = e.target.value; touch(); } }),
        h("div.three", null, PLACES.map((x) => h("button.b" + (s.on.includes(x) ? ".on" : ""), { "aria-pressed": String(s.on.includes(x)), onclick: () => { s.on = s.on.includes(x) ? s.on.filter((y) => y !== x) : [...s.on, x]; touch(); draw(); } }, x))),
        h("button.link", { onclick: () => { usual.splice(i, 1); touch(); draw(); } }, "Remove"))));
      draw();
      const on = remind.isOn();
      put(h("div.page", null,
        h("div.head", null, h("a.link", { href: "#plan-week", style: "padding:11px 0" }, "Week")),
        h("h1", null, "Reminders"),
        h("section.set", null,
          h("p", null, on ? "Reminders are on for this device." : "Reminders are off on this device."),
          on ? h("div.two", null, h("button.b.hot", { onclick: act(() => remind.test(next ? next.id : "")) }, "Send a test"), h("button.b", { onclick: act(remind.off) }, "Turn off")) : h("button.b.full.big", { onclick: act(remind.on) }, "Turn on reminders"),
          say, on && next ? h("p.hint", null, "Tapping the test opens “" + name(next) + "”.") : null),
        on ? null : h("section.set", null, h("h2", null, "Set up your iPhone"), h("ol", null,
          h("li", null, "Open vibe.alyxyeen.com in Safari and sign in."), h("li", null, "Tap Share, then Add to Home Screen."),
          h("li", null, "Open Dashboard from its new icon and sign in once more."), h("li", null, "Open Plan, tap the bell, tap Turn on reminders and choose Allow."), h("li", null, "Tap Send a test."))),
        h("section.set", null, h("label", { htmlFor: "s-lead" }, "When to remind me"),
          h("select", { id: "s-lead", onchange: (e) => { const v = +e.target.value; run(e.target, async () => { const d = await call("/settings", { lead: v }); state.lead = w.lead = d.lead; state.week = null; toast("Saved."); }); } },
            [0, 5, 10, 15, 30].map((m) => h("option", { value: m, selected: m === w.lead }, m ? m + " minutes before" : "At the exact time")))),
        h("section.set", null, h("h2", null, "Your usual week"), h("p.hint", null, "These are offered in each new week. Posts you've already added don't change."), list,
          h("button.b", { onclick: () => { usual.push({ dow: 0, time: "08:00", title: "", on: ["X"] }); touch(); draw(); } }, "Add another"), saveUsual)), "settings", () => (saveUsual.hidden ? null : usual));
    }


    toastBox = h("div.toast", { role: "status", hidden: true });
    document.body.append(toastBox);
    // Tapping a reminder opens its post.
    if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data && typeof e.data.plan === "string") location.hash = /^[a-z0-9]+$/.test(e.data.plan) ? "#plan-post=" + e.data.plan : "#plan";
    });

    let started = false, shown = null;
    function load() {
      if (!token()) return;
      if (!started) { started = true; remind.start(); }
      const at = route(), typing = document.activeElement && host.contains(document.activeElement) && document.activeElement.value;
      // A refresh only redraws the week, and never while something is being written.
      if (at === shown && screen && (screen !== "week" || typing)) return;
      shown = at;
      return show();
    }
    function clear() {
      turn++; started = false; shown = null; screen = "";
      for (const id in pictures) { pictures[id].then(URL.revokeObjectURL, () => {}); delete pictures[id]; }
      Object.assign(state, { from: "", week: null, ideas: null, filter: "All", sel: "", lead: 15 });
      remind.forget();
      const open = document.querySelector("dialog.pl-dlg[open]"); if (open) open.close("no");
      toastBox.hidden = true;
      host.replaceChildren();
    }
    return { load, clear, keep };
  }
  return { mount };
})();
