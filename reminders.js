// The Reminders panel: turns the daily reminder on or off for this device and sets its time.
// Reminders.mount(element, { server, token }) draws it. token() gives the current login, or a promise of it.
window.Reminders = (() => {
  const can = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const home = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const clock = (t) => { const [h, m] = t.split(":").map(Number); return (h % 12 || 12) + ":" + String(m).padStart(2, "0") + (h < 12 ? " AM" : " PM"); };
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  const CSS = `
.rem { max-width: 560px; }
.rem p { color: var(--soft); }
.rem .rem-row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 18px; }
.rem label { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 18px; padding: 12px 0; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); font-weight: 500; }
.rem input { min-height: 44px; padding: 8px 14px; background: var(--lift); border: 1.5px solid var(--edge); border-radius: 10px; font-size: 17px; color-scheme: dark; }
.rem button { min-height: 48px; padding: 0 22px; border: 1.5px solid var(--edge); border-radius: 99px; background: none; font-weight: 600; }
.rem button.main { border-color: var(--blue); background: var(--blue); color: #0a0c11; font-weight: 700; }
.rem ol { margin: 14px 0 0; padding-left: 1.3em; }
.rem li { margin-top: 8px; padding-left: 4px; }
.rem .rem-say { min-height: 24px; margin-top: 14px; color: var(--white); }`;

  async function mount(box, { server, token }) {
    if (!document.getElementById("rem-css")) document.head.append(el("style", { id: "rem-css", textContent: CSS }));
    box.classList.add("rem");
    const body = el("div"), say = el("p", { className: "rem-say" });
    say.setAttribute("role", "status");
    box.replaceChildren(el("h2", { textContent: "Reminders" }), body, say);
    let sub = null, time = null, busy = false;

    async function call(path, data) {
      const login = await token();
      if (!login) throw new Error("login");
      const r = await fetch(server + path, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + login }, body: JSON.stringify(data || {}) });
      if (!r.ok) throw new Error(r.status === 401 ? "login" : "server");
      return r.json();
    }
    const act = (work) => async () => {
      if (busy) return;
      busy = true; say.textContent = "One moment…";
      body.querySelectorAll("button").forEach((b) => { b.disabled = true; });
      let text;
      try { text = await work(); } catch (e) {
        console.error(e);
        text = e.message === "login" ? "Sign in again, then try once more." : "That didn't work. Check your connection and try again.";
      }
      busy = false; draw(); say.textContent = text;
    };
    const button = (text, work, main) => el("button", { type: "button", textContent: text, className: main ? "main" : "", onclick: act(work) });

    async function on() {
      if ((await Notification.requestPermission()) !== "granted")
        return ios ? "Notifications are blocked. Allow them in iPhone Settings, under Notifications, Dashboard. Then try again." : "Notifications are blocked. Allow them for this site in your browser settings, then try again.";
      await navigator.serviceWorker.register("/sw.js");
      const [ready, k] = await Promise.all([navigator.serviceWorker.ready, call("/key")]);
      const s = await ready.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(k.key) });
      await call("/subscribe", s.toJSON());
      sub = s;
      time = (await call("/reminders")).time;
      return "Reminders are on. Send a test to check.";
    }
    async function off() {
      await call("/unsubscribe", { endpoint: sub.endpoint });
      await sub.unsubscribe();
      sub = null;
      return "Reminders are off on this device.";
    }
    async function test() {
      const r = await call("/test", { endpoint: sub.endpoint });
      return r.sent ? "Sent. It should arrive in a few seconds." : "The test didn't send. Turn reminders off and on, then try again.";
    }

    function picker() {
      let timer = 0;
      const input = el("input", { type: "time", value: time, required: true });
      // The phone's time wheel reports every turn, so it waits for a pause before saving.
      input.onchange = () => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
          if (!input.value || input.value === time) { input.value = time; return; }
          try { time = (await call("/reminders", { time: input.value })).time; say.textContent = "Saved. You'll get it at " + clock(time) + ", Denver time."; dispatchEvent(new CustomEvent("repost-time", { detail: time })); }
          catch (e) { console.error(e); input.value = time; say.textContent = "The new time didn't save. Try again."; }
        }, 700);
      };
      return el("label", {}, "Remind me at", input);
    }

    function draw() {
      if (sub) return body.replaceChildren(
        el("p", { textContent: "On for this device. You get one a day, only when there's a pick you haven't reposted." }),
        ...(time ? [picker()] : []),
        el("div", { className: "rem-row" }, button("Send a test", test, true), button("Turn off", off)));
      if (ios && !home) return body.replaceChildren(
        el("p", { textContent: "On iPhone, reminders only work from the Home Screen app." }),
        el("ol", {}, ...["In Safari, tap Share, then Add to Home Screen.", "Open Dashboard from its new icon and sign in.", "Come back to Reminders and tap Turn on."].map((t) => el("li", { textContent: t }))));
      if (!can) return body.replaceChildren(el("p", { textContent: ios ? "This iPhone can't show reminders yet. Check that iOS is up to date." : "This browser doesn't support reminders." }));
      body.replaceChildren(
        el("p", { textContent: "Get one a day when your pick is ready. It never shows the post on your lock screen." }),
        el("div", { className: "rem-row" }, button("Turn on", on, true)));
    }

    // Follows a new time saved on the day's pick.
    addEventListener("repost-time", (e) => {
      if (time === e.detail) return;
      time = e.detail;
      const input = body.querySelector("input");
      if (input) input.value = time;
    });

    if (can) {
      try {
        const r = await navigator.serviceWorker.getRegistration("/"), s = r && (await r.pushManager.getSubscription());
        if (s && Notification.permission === "granted") sub = s;
      } catch {}
    }
    draw();
    // Saves this device again on each visit, in case its address changed.
    if (sub) try {
      await call("/subscribe", sub.toJSON());
      time = (await call("/reminders")).time;
      draw();
    } catch (e) { console.error(e); say.textContent = "Your reminder time didn't load. Check your connection and reopen this page."; }
  }
  return { mount };
})();
