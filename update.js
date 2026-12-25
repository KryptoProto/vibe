/* Checks whether a newer version of the site has been published, and reloads into it.
   The site menu (tabs.js) loads this file the first time "Check for updates" is pressed.

   SiteUpdate.check(say, after) -> "current", "updating", "late" or "failed"
     say(text)  optional, called with each message to show
     after      true when a reload has just happened, so this check never starts another

   What a site needs:
     version.json at its root           {"version":"2026-12-26.1"}
     <meta name="site-version" ...>     the same stamp, in every page
     window.SITE_UPDATE = { files: ["app.js"], page: "name" }
       files  the site's own scripts and styles, relative to its root
       page   only for sites behind the sign-in: the name the server knows the page by
     window.SHELL_VERSION               only for sites behind the sign-in: the sign-in page's
                                        own stamp, set just before the real page is written in
     window.beforeUpdate()              optional: saves unfinished work. It may return a promise.
                                        If it fails, the page is not reloaded. */
(() => {
  const NOTE = "site-update", NOTE_LASTS = 120000, WAIT = 15000;
  const SHARED = [
    "https://vibe.alyxyeen.com/tabs.js",
    "https://vibe.alyxyeen.com/update.js",
    "https://glowup.alyxyeen.com/gate.js?v=2",
  ];
  const SAYS = {
    checking: "Checking…",
    current: "Up to date",
    updating: "Updating…",
    late: "Update is still on its way. Try again in a few minutes.",
    failed: "Couldn't check. Try again when you're online.",
  };

  const limit = (promise, ms = WAIT) => {
    let timer;
    return Promise.race([promise, new Promise((_, fail) => { timer = setTimeout(() => fail(new Error("Too slow")), ms); })])
      .finally(() => clearTimeout(timer));
  };

  // Stamps are "2026-12-26.1". The number at the end can pass 9, so it can't be compared as text.
  const parts = (stamp) => {
    const m = /^(\d{4})-(\d\d)-(\d\d)\.(\d+)$/.exec(stamp || "");
    return m ? [Number(m[1] + m[2] + m[3]), Number(m[4])] : [0, 0];
  };
  const newer = (a, b) => {
    const [day, count] = parts(a), [day2, count2] = parts(b);
    return day > day2 || (day === day2 && count > count2);
  };
  const stampOf = (page) => {
    const tag = page.querySelector('meta[name="site-version"]');
    return tag ? tag.content : "";
  };

  // Left before a reload, so a page that comes back old says so instead of reloading again.
  const takeNote = () => {
    try {
      const left = Number(sessionStorage.getItem(NOTE));
      sessionStorage.removeItem(NOTE);
      return Date.now() - left < NOTE_LASTS;
    } catch { return false; }
  };

  const save = async () => { if (typeof window.beforeUpdate === "function") await window.beforeUpdate(); };

  async function published() {
    const res = await limit(fetch("/version.json?t=" + Date.now(), { cache: "no-store" }));
    if (!res.ok) throw new Error("No version.json");
    const { version } = await res.json();
    if (!parts(version)[0]) throw new Error("Unreadable stamp");
    return version;
  }

  async function publishedPrivate(name) {
    // Asking can take the tab to another site for the sign-in, so work is saved first.
    await save();
    const res = await limit(window.Gate.fetch("/page/" + name));
    if (!res.ok) throw new Error("No page");
    return stampOf(new DOMParser().parseFromString(await limit(res.text()), "text/html"));
  }

  // Puts the new files in the browser's cache, where the reload will find them.
  async function refresh(files) {
    const get = (url) => limit(fetch(url, { cache: "reload" }).then((res) => res.arrayBuffer()));
    const shared = Promise.allSettled(SHARED.map(get));
    await Promise.all([location.pathname + location.search, ...files.map((file) => new URL(file, location.origin + "/").href)].map(get));
    await shared;
  }

  const once = (target, type, ms) => new Promise((done) => {
    target.addEventListener(type, done, { once: true });
    setTimeout(done, ms);
  });

  async function refreshWorkers() {
    if (!navigator.serviceWorker) return;
    const all = await navigator.serviceWorker.getRegistrations();
    await Promise.allSettled(all.map(async (registration) => {
      await limit(registration.update()).catch(() => {});
      if (registration.installing) await once(registration.installing, "statechange", 5000);
      if (!registration.waiting) return;
      const swapped = once(navigator.serviceWorker, "controllerchange", 3000);
      registration.waiting.postMessage("update");
      await swapped;
    }));
  }

  async function check(say = () => {}, after = false) {
    const end = (state) => { say(SAYS[state]); return state; };
    const reloaded = takeNote() || after;
    try {
      say(SAYS.checking);
      const site = window.SITE_UPDATE || {};
      const mine = window.SHELL_VERSION || stampOf(document);
      // Without SHELL_VERSION the sign-in page is still showing, so there is no private page to compare.
      const behind = site.page && window.SHELL_VERSION;
      const [open, inner] = await Promise.all([published(), behind ? publishedPrivate(site.page) : ""]);
      if (!newer(open, mine) && !(behind && newer(inner, stampOf(document)))) return end("current");
      if (reloaded) return end("late");
      say(SAYS.updating);
      await refresh(site.files || []);
      await refreshWorkers().catch(() => {});
      await save();
      // Without the note nothing would stop a second reload, so no note means no reload.
      sessionStorage.setItem(NOTE, Date.now());
      location.reload();
      return "updating";
    } catch (e) {
      console.error(e);
      return end("failed");
    }
  }

  window.SiteUpdate = { check };
})();
