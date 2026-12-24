// The Link clicks view: how often each link on links.alyxyeen.com is opened.
// Clicks.mount(element, { server, token, signedOut }) sets it up. load() gets the latest, clear() forgets everything.
window.Clicks = (() => {
  const CSS = `
.lc .ranges { order: 0; margin: 26px 0 0 -10px; width: auto; max-width: 420px; }
.lc .hero { padding-top: 22px; }
.lc-links { list-style: none; margin-top: 18px; }
.lc-links li { padding: 13px 0; border-top: 1px solid var(--rule); }
.lc-links .line { display: flex; align-items: baseline; gap: 12px; }
.lc-links .line b { font-weight: 600; overflow-wrap: anywhere; }
.lc-links .line small { color: var(--soft); font-size: 14px; white-space: nowrap; }
.lc-links .line span { margin-left: auto; font-weight: 650; font-size: 19px; font-variant-numeric: tabular-nums; }
.lc-links .track { height: 8px; margin-top: 8px; }
.lc-links .track i { display: block; height: 100%; min-width: 0; background: var(--blue); border-radius: 0 4px 4px 0; }
.lc-links p { font-size: 14px; color: var(--soft); margin-top: 6px; }
.lc-days { position: relative; display: flex; align-items: flex-end; gap: 2px; height: 200px; margin-top: 44px; border-bottom: 1px solid var(--edge); }
.lc-days button { position: relative; flex: 1 1 0; min-width: 0; height: 100%; padding: 0; border: 0; background: none; display: flex; align-items: flex-end; justify-content: center; }
.lc-days button i { width: 100%; max-width: 26px; background: var(--blue); border-radius: 4px 4px 0 0; }
.lc-days button:hover i, .lc-days button:focus-visible i { background: var(--white); }
.lc-days button:focus-visible { outline-offset: 0; }
.lc-days .fx-tip { top: -36px; font-size: 14px; }
.lc-days .fx-tip span { font-size: 13px; }
.lc-ends { display: flex; justify-content: space-between; margin-top: 8px; font-size: 14px; color: var(--soft); }
.lc-load { padding: 96px 0; text-align: center; color: var(--soft); }
.lc-load button { display: block; margin: 18px auto 0; min-height: 46px; padding: 0 22px; border: 1.5px solid var(--edge); border-radius: 99px; background: none; color: var(--white); font-weight: 600; }
.lc a { color: var(--white); text-underline-offset: 4px; text-decoration-color: var(--edge); }`;
  const RANGES = [[7, "7D", "7 days"], [30, "30D", "30 days"], [90, "90D", "90 days"], [365, "1Y", "1 year"], [0, "All", "All time"]];
  const KIND = { icon: "Icon under your bio", hidden: "Hidden", removed: "Deleted" };
  const PAGE = '<a href="https://links.alyxyeen.com/" target="_blank" rel="noopener">links.alyxyeen.com</a>';
  const KEY = "link-clicks-range";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const n = (v) => v.toLocaleString("en-US");
  const some = (v, one, many = one + "s") => n(v) + " " + (v === 1 ? one : many);
  const add = (day, k) => new Date(Date.parse(day) + k * 864e5).toISOString().slice(0, 10);
  const md = (day, o) => new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", ...o });

  // One bar a day, or a week or month at a time once days would be too thin to read.
  function bars(d) {
    const start = d.first && d.first > d.from ? d.first : d.from;
    const span = Math.round((Date.parse(d.today) - Date.parse(start)) / 864e5) + 1;
    const step = span <= 45 ? 1 : span <= 400 ? 7 : 30;
    const got = Object.fromEntries(d.daily.map((r) => [r.day, r]));
    const out = [];
    for (let end = d.today; end >= start; end = add(end, -step)) {
      const b = { from: add(end, 1 - step), to: end, clicks: 0, visits: 0 };
      if (b.from < start) b.from = start;
      for (let day = b.from; day <= end; day = add(day, 1)) if (got[day]) { b.clicks += got[day].clicks; b.visits += got[day].visits; }
      out.unshift(b);
    }
    return { step, out };
  }

  function mount(host, { server, token, signedOut }) {
    document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));
    host.classList.add("lc");
    let days = 30, D = null, asked = 0;
    try { const k = localStorage.getItem(KEY); if (k !== null && RANGES.some((r) => r[0] === Number(k))) days = Number(k); } catch {}

    function draw() {
      const d = D, t = d.total, top = Math.max(1, ...d.links.map((l) => l.clicks));
      const say = [];
      if (!d.first) say.push(`Nothing yet. Clicks on ${PAGE} show up here as they happen.`);
      else {
        say.push(`From <strong>${some(t.visits, "visit")}</strong> to ${PAGE}.`);
        if (t.visits) say.push(`<strong>${Math.min(100, Math.round(t.clickers / t.visits * 100))}%</strong> of visits opened a link.`);
        if (d.before) { const x = t.clicks - d.before.clicks; say.push(x ? `${n(Math.abs(x))} ${x > 0 ? "more" : "fewer"} ${Math.abs(x) === 1 ? "click" : "clicks"} than the ${d.days} days before.` : `The same number of clicks as the ${d.days} days before.`); }
        else if (d.first > d.from) say.push(`Counting started ${md(d.first)}.`);
      }
      const { step, out } = bars(d), high = Math.max(1, ...out.map((b) => b.clicks));
      const when = (b) => b.from === b.to ? md(b.from, { weekday: "short" }) : md(b.from) + " to " + md(b.to);
      const best = out.reduce((a, b) => (b.clicks > a.clicks ? b : a));
      const facts = (rows, name) => rows.map((r) => `<div><dt>${esc(name(r.name))}</dt><dd>${n(r.n)}</dd></div>`).join("");
      host.innerHTML = `
        <div class="ranges" role="group" aria-label="Date range">${RANGES.map(([v, s, l]) => `<button type="button" data-lc="${v}" aria-label="${l}" aria-pressed="${v === days}">${s}</button>`).join("")}</div>
        <p class="note" role="status" hidden></p>
        <div class="hero"><p class="count"><span>${n(t.clicks)}</span><small>${t.clicks === 1 ? "click" : "clicks"}</small></p><p class="say">${say.join(" ")}</p></div>
        <section class="part"><h2>Clicks by link</h2><ul class="lc-links">${d.links.map((l) => `<li>
          <div class="line"><b>${esc(l.label)}</b>${KIND[l.kind] ? `<small>${KIND[l.kind]}</small>` : ""}<span>${n(l.clicks)}</span></div>
          <div class="track"><i style="width:${l.clicks / top * 100}%"></i></div>
          ${d.before && (l.clicks || l.before) ? `<p>${n(l.before)} in the ${d.days} days before</p>` : ""}</li>`).join("")}</ul></section>
        ${d.first ? `<section class="part"><h2>Clicks per ${step === 1 ? "day" : step === 7 ? "week" : "30 days"}</h2>${t.clicks ? `<p class="fx-sub">Busiest: ${when(best)}, with ${some(best.clicks, "click")}.</p>` : ""}
          <div class="lc-days">${out.map((b, i) => `<button type="button" data-bar="${i}" aria-label="${when(b)}: ${some(b.clicks, "click")}, ${some(b.visits, "visit")}"><i style="height:${b.clicks ? Math.max(2, b.clicks / high * 100) : 0}%"></i></button>`).join("")}<div class="fx-tip" hidden></div></div>
          <div class="lc-ends"><span>${md(out[0].from)}</span>${out.length > 1 ? `<span>${md(d.today)}</span>` : ""}</div></section>` : ""}
        ${t.visits ? `<div class="pair even"><section class="part"><h2>Where visits came from</h2><dl class="facts">${facts(d.sources, (s) => s)}</dl></section>
        <section class="part"><h2>Visits by device</h2><dl class="facts">${facts(d.devices, (s) => s === "mobile" ? "Phone or tablet" : "Computer")}</dl></section></div>` : ""}
        ${t.asked ? `<section class="part"><h2>18+ check</h2><p class="fx-sub">${some(t.asked, "visit")} saw the age check, and ${n(t.passed)} passed it.</p></section>` : ""}
        <footer class="foot"><p>Your own visits aren't counted while you're signed in on that browser. Days follow Mountain Time. "Direct" means the app or browser didn't say where the visit came from. No names or IP addresses are kept.</p></footer>`;
      const box = host.querySelector(".lc-days"), tip = host.querySelector(".fx-tip");
      if (box) {
        const show = (e) => {
          const b = e.target.closest("[data-bar]"); if (!b) return;
          const x = out[b.dataset.bar];
          tip.innerHTML = `${some(x.clicks, "click")}<span>${when(x)}, ${some(x.visits, "visit")}</span>`; tip.hidden = false;
          tip.style.left = Math.max(0, Math.min(box.clientWidth - tip.offsetWidth, b.offsetLeft + b.offsetWidth / 2 - tip.offsetWidth / 2)) + "px";
        };
        box.addEventListener("pointerover", show); box.addEventListener("focusin", show); box.addEventListener("click", show);
        box.addEventListener("pointerleave", () => { tip.hidden = true; });
        box.addEventListener("focusout", () => { tip.hidden = true; });
      }
    }

    async function load() {
      const mine = ++asked, login = token();
      if (!D) host.innerHTML = '<div class="lc-load" role="status">Loading…</div>';
      try {
        const r = await fetch(server + "/clicks", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + login }, body: JSON.stringify({ days }) });
        if (mine !== asked || token() !== login) return;
        if (r.status === 401) return signedOut();
        if (!r.ok) throw new Error("server " + r.status);
        const d = await r.json();
        if (mine !== asked || token() !== login) return;
        D = d; draw();
      } catch (e) {
        if (mine !== asked) return;
        console.error(e);
        const words = "Your link clicks didn't load. Check your connection.";
        const note = host.querySelector(".note");
        if (D && note) { note.textContent = words; note.hidden = false; }
        else host.innerHTML = `<div class="lc-load" role="status">${words}<button type="button" data-lc-retry>Try again</button></div>`;
      }
    }
    host.addEventListener("click", (e) => {
      if (e.target.closest("[data-lc-retry]")) return load();
      const b = e.target.closest("[data-lc]"); if (!b) return;
      days = Number(b.dataset.lc);
      try { localStorage.setItem(KEY, days); } catch {}
      host.querySelectorAll("[data-lc]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      load();
    });
    return { load, clear() { asked++; D = null; host.replaceChildren(); } };
  }
  return { mount };
})();
