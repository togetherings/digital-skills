/*
  Edugame Devices: a pretend Android phone for lessons.

    var phone = EdugameDevices.phone(element, { t: words, scenario: {...} });
    phone.on(function (event, state) { ... });    // every tap that does something
    phone.highlight(function (state) { return "nav:home"; });   // "show me": a ring round what to tap
    phone.reset(scenario);                         // start again

  Nothing here knows about the lessons: they give it a scenario (what's on the phone) and listen to its events.
  Apps plug in with EdugameDevices.registerApp (see apps/). Plain JavaScript for old phones: no libraries.
  Words come from opts.t(key, vars), keys like "devices.phone.pin_enter" (devices/README.md lists them).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  D.version = "0.1.0";
  var APPS = D.apps = D.apps || {};

  /** An app: { id, name (word key), icon, color, open(ctx, args) -> { el, back(), show(args), state() } }. */
  D.registerApp = function (app) { APPS[app.id] = app; };

  /** A small helper for making elements: h("button", {class: "x", onclick: fn}, [children or text]). */
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "html") el.innerHTML = v;
      else if (k === "text") el.textContent = v;
      else el.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return el;
  }
  D.h = h;

  function copy(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }

  var DEFAULTS = {
    pin: "1234",
    locked: true,
    time: "09:41",
    date: "",
    battery: 78,
    network: "Faya Mobile",
    wifiName: "Faya Home",
    settings: { wifi: false, data: true, airplane: false, torch: false, dark: false },
    dock: ["phone", "messages", "browser", "camera"],
    home: ["clock", "gallery", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"],
    notifications: []
  };
  var TILES = [
    { key: "wifi", icon: "wifi", word: "devices.tile.wifi" },
    { key: "data", icon: "data", word: "devices.tile.data" },
    { key: "airplane", icon: "airplane", word: "devices.tile.airplane" },
    { key: "torch", icon: "torch", word: "devices.tile.torch" },
    { key: "dark", icon: "moon", word: "devices.tile.dark" }
  ];

  D.phone = function (container, opts) {
    opts = opts || {};
    var t = opts.t || function (k) { return k; };
    var listeners = [], hint = null;
    var sc, st, apps, notes;

    var root = h("div", { "class": "egd-phone", role: "group" });
    var screen = h("div", { "class": "egd-screen" });
    var status = h("button", { "class": "egd-status", type: "button", "data-target": "status-bar" });
    var main = h("div", { "class": "egd-main" });
    var shade = h("div", { "class": "egd-shade", hidden: true });
    var nav = h("div", { "class": "egd-nav", role: "toolbar" });
    var live = h("div", { "class": "egd-live", "aria-live": "polite" });
    var dialog = null;
    screen.appendChild(status);
    screen.appendChild(main);
    screen.appendChild(shade);
    screen.appendChild(nav);
    root.appendChild(screen);
    root.appendChild(live);
    container.appendChild(root);

    // ------------------------------------------------------------------ events

    function emit(type, detail) {
      var e = detail || {};
      e.type = type;
      var s = state();
      listeners.slice().forEach(function (fn) { fn(e, s); });
    }
    function say(text) { live.textContent = ""; setTimeout(function () { live.textContent = text; }, 30); }

    function state() {
      var inst = st.app && apps[st.app];
      return {
        locked: st.locked, pinPad: st.pinPad, pinEntered: st.entered.length, view: st.view, app: st.app, shade: st.shade,
        recents: st.recents.slice(), settings: copy(st.settings), dialog: !!dialog,
        appState: inst && inst.state ? inst.state() : null
      };
    }

    // ------------------------------------------------------------------ the parts

    function appName(id) { return APPS[id] ? t(APPS[id].name) : id; }

    function appIcon(id, label, target, onclick) {
      var a = APPS[id] || {};
      return h("button", { "class": "egd-appicon", type: "button", "data-target": target || "app:" + id, onclick: onclick },
        [h("span", { "class": "egd-appicon-img", style: "background:" + (a.color || "#555"), html: D.icon(a.icon) }),
         label === false ? null : h("span", { "class": "egd-appicon-name", text: appName(id) })]);
    }

    function renderStatus() {
      var s = st.settings, onWall = st.view === "lock" || st.view === "home" || st.view === "drawer" || st.view === "recents";
      status.className = "egd-status" + (onWall ? " egd-on-wall" : "");
      status.setAttribute("aria-label", t("devices.phone.status_bar") + ". " + statusWords());
      status.setAttribute("aria-expanded", st.shade ? "true" : "false");
      var icons = [];
      if (s.airplane) icons.push(D.icon("airplane"));
      else {
        if (s.wifi) icons.push(D.icon("wifi"));
        icons.push(D.icon("signal"));
        if (s.data && !s.wifi) icons.push('<span class="egd-4g">4G</span>');
      }
      status.innerHTML = '<span class="egd-time">' + sc.time + "</span>" +
        '<span class="egd-status-icons">' + icons.join("") + '<span class="egd-battery">' + D.icon("battery") +
        "<span>" + sc.battery + "%</span></span></span>";
    }
    function statusWords() {
      var s = st.settings, out = [sc.time];
      if (s.airplane) out.push(t("devices.tile.airplane"));
      else {
        out.push(t(s.wifi ? "phone.wifi_on" : "phone.wifi_off"));
        if (s.data && !s.wifi) out.push(t("devices.tile.data"));
      }
      out.push(t("devices.phone.battery", { n: sc.battery }));
      return out.join(", ");
    }

    function renderNav() {
      nav.innerHTML = "";
      nav.setAttribute("aria-label", t("devices.phone.nav"));
      [["back", "devices.nav.back"], ["home", "devices.nav.home"], ["recent", "devices.nav.recent"]].forEach(function (b) {
        nav.appendChild(h("button", { "class": "egd-navbtn", type: "button", "data-target": "nav:" + b[0],
          "aria-label": t(b[1]), html: D.icon(b[0]), onclick: function () { press(b[0]); } }));
      });
    }

    function renderShade() {
      shade.hidden = !st.shade;
      if (!st.shade) { shade.innerHTML = ""; return; }
      shade.innerHTML = "";
      var tiles = h("div", { "class": "egd-tiles" });
      TILES.forEach(function (tile) {
        var on = !!st.settings[tile.key];
        tiles.appendChild(h("button", { "class": "egd-tile" + (on ? " egd-on" : ""), type: "button", "data-target": "tile:" + tile.key,
          role: "switch", "aria-checked": on ? "true" : "false",
          onclick: function () { set(tile.key, !st.settings[tile.key], "tile"); } },
          [h("span", { "class": "egd-tile-icon", html: D.icon(tile.icon) }), h("span", { text: t(tile.word) })]));
      });
      var list = h("div", { "class": "egd-notes", role: "list", "aria-label": t("devices.phone.notifications") });
      if (!notes.length) list.appendChild(h("p", { "class": "egd-empty", text: t("devices.phone.no_notifications") }));
      notes.forEach(function (n) {
        list.appendChild(h("div", { role: "listitem" }, [h("button", { "class": "egd-note", type: "button", "data-target": "note:" + n.id,
          onclick: function () { tapNote(n); } },
          [h("span", { "class": "egd-note-icon", style: "background:" + ((APPS[n.app] || {}).color || "#555"), html: D.icon((APPS[n.app] || {}).icon) }),
           h("span", { "class": "egd-note-text" }, [h("strong", { text: n.title }), h("span", { text: n.text })])])]));
      });
      var panel = h("div", { "class": "egd-shade-panel", role: "dialog", "aria-label": t("devices.phone.shade") }, [tiles, list,
        h("button", { "class": "egd-shade-close", type: "button", "data-target": "shade-close", "aria-label": t("devices.phone.close_shade"),
          html: D.icon("up"), onclick: function () { closeShade(); } })]);
      shade.appendChild(panel);
      shade.appendChild(h("button", { "class": "egd-scrim", type: "button", tabindex: "-1", "aria-hidden": "true", onclick: function () { closeShade(); } }));
      swipe(panel, { up: closeShade });
    }

    // ---------------------------------------------------------------- the views

    function renderMain() {
      var inside = root.contains(document.activeElement) && document.activeElement !== document.body;
      main.innerHTML = "";
      main.className = "egd-main egd-view-" + st.view;
      if (st.view === "lock") main.appendChild(st.pinPad ? pinView() : lockView());
      else if (st.view === "home") main.appendChild(homeView());
      else if (st.view === "drawer") main.appendChild(drawerView());
      else if (st.view === "recents") main.appendChild(recentsView());
      else if (st.view === "app") main.appendChild(apps[st.app].el);
      if (dialog) main.appendChild(dialog);
      if (inside) {
        var first = main.querySelector("[data-focus]") || main.querySelector("button, input");
        if (first) first.focus();
      }
    }

    function render() {
      root.setAttribute("aria-label", t("devices.phone.name"));
      if (st.settings.dark) root.setAttribute("data-dark", ""); else root.removeAttribute("data-dark");
      renderStatus();
      renderNav();
      renderShade();
      renderMain();
      glow();
    }

    function lockView() {
      var v = h("div", { "class": "egd-lock" }, [
        h("div", { "class": "egd-lock-time", text: sc.time }),
        h("div", { "class": "egd-lock-date", text: sc.date }),
        notes.length ? h("p", { "class": "egd-lock-notes", text: t("devices.phone.lock_notes", { n: notes.length }) }) : null,
        h("div", { "class": "egd-lock-bottom" }, [
          h("button", { "class": "egd-unlock", type: "button", "data-target": "lock", "data-focus": true, onclick: showPin },
            [h("span", { html: D.icon("lock") }), h("span", { text: t("devices.phone.swipe_unlock") })])
        ])
      ]);
      swipe(v, { up: showPin, down: openShade });
      return v;
    }

    function pinView() {
      var dots = h("div", { "class": "egd-pin-dots", "aria-hidden": "true" });
      for (var i = 0; i < sc.pin.length; i++) dots.appendChild(h("span", { "class": i < st.entered.length ? "egd-full" : "" }));
      var pad = h("div", { "class": "egd-pin-pad" });
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].forEach(function (k) {
        if (k === "") { pad.appendChild(h("span")); return; }
        if (k === "del") {
          pad.appendChild(h("button", { "class": "egd-key egd-key-del", type: "button", "data-target": "pin:del", "aria-label": t("devices.phone.pin_delete"),
            html: D.icon("backspace"), onclick: function () { st.entered = st.entered.slice(0, -1); renderMain(); glow(); } }));
          return;
        }
        pad.appendChild(h("button", { "class": "egd-key", type: "button", "data-target": "pin:" + k, text: k, onclick: function () { pinKey(k); } }));
      });
      var v = h("div", { "class": "egd-pin" }, [
        h("span", { "class": "egd-pin-lock", html: D.icon("lock") }),
        h("p", { "class": "egd-pin-say", "data-focus": true, tabindex: "-1", text: st.pinWrong ? t("devices.phone.pin_wrong") : t("devices.phone.pin_enter") }),
        dots,
        h("p", { "class": "egd-sr", text: t("devices.phone.pin_count", { n: st.entered.length, total: sc.pin.length }) }),
        pad
      ]);
      v.addEventListener("keydown", function (e) {
        if (/^[0-9]$/.test(e.key)) { e.preventDefault(); pinKey(e.key); }
        else if (e.key === "Backspace") { e.preventDefault(); st.entered = st.entered.slice(0, -1); renderMain(); }
      });
      return v;
    }

    function homeView() {
      var grid = h("div", { "class": "egd-grid" });
      sc.home.forEach(function (id) { if (APPS[id]) grid.appendChild(appIcon(id, null, null, function () { openApp(id); })); });
      var dock = h("div", { "class": "egd-dock" });
      sc.dock.forEach(function (id) { if (APPS[id]) dock.appendChild(appIcon(id, false, null, function () { openApp(id); })); });
      Array.prototype.forEach.call(dock.querySelectorAll("button"), function (b, i) { b.setAttribute("aria-label", appName(sc.dock[i])); });
      var v = h("div", { "class": "egd-home" }, [grid,
        h("button", { "class": "egd-all-apps", type: "button", "data-target": "all-apps", "aria-label": t("devices.phone.all_apps"),
          html: D.icon("up"), onclick: openDrawer }),
        dock]);
      swipe(v, { up: openDrawer, down: openShade });
      return v;
    }

    function drawerView() {
      var ids = Object.keys(APPS).filter(function (id) { return !sc.only || sc.only.indexOf(id) >= 0; });
      ids.sort(function (a, b) { return appName(a).localeCompare(appName(b)); });
      var grid = h("div", { "class": "egd-grid" });
      ids.forEach(function (id) { grid.appendChild(appIcon(id, null, null, function () { openApp(id); })); });
      var v = h("div", { "class": "egd-drawer" }, [h("h2", { "class": "egd-drawer-title", text: t("devices.phone.all_apps"), tabindex: "-1", "data-focus": true }), grid]);
      swipe(v, { down: function () { if (v.scrollTop <= 0) goHome(); } });
      return v;
    }

    function recentsView() {
      var v = h("div", { "class": "egd-recents" });
      v.appendChild(h("h2", { "class": "egd-sr", text: t("devices.nav.recent"), tabindex: "-1", "data-focus": true }));
      if (!st.recents.length) {
        v.appendChild(h("p", { "class": "egd-recents-empty", text: t("devices.phone.no_recents") }));
        return v;
      }
      var row = h("div", { "class": "egd-cards" });
      st.recents.forEach(function (id) {
        var a = APPS[id];
        row.appendChild(h("div", { "class": "egd-card" }, [
          h("div", { "class": "egd-card-top" }, [
            h("span", { "class": "egd-card-icon", style: "background:" + a.color, html: D.icon(a.icon) }),
            h("span", { "class": "egd-card-name", text: appName(id) }),
            h("button", { "class": "egd-card-close", type: "button", "data-target": "close:" + id,
              "aria-label": t("devices.phone.close_app", { app: appName(id) }), html: D.icon("close"), onclick: function () { closeApp(id); } })
          ]),
          h("button", { "class": "egd-card-body", type: "button", "data-target": "card:" + id,
            "aria-label": t("devices.phone.switch_to", { app: appName(id) }), onclick: function () { openApp(id, null, "recents"); } },
            [h("span", { "class": "egd-card-big", style: "color:" + a.color, html: D.icon(a.icon) })])
        ]));
      });
      v.appendChild(row);
      v.appendChild(h("button", { "class": "egd-clear", type: "button", "data-target": "clear-all", text: t("devices.phone.clear_all"),
        onclick: function () { st.recents.slice().forEach(function (id) { closeApp(id, true); }); emit("recents.clear"); render(); } }));
      return v;
    }

    // ---------------------------------------------------------------- actions

    function showPin() {
      if (st.view !== "lock" || st.pinPad) return;
      st.pinPad = true; st.entered = ""; st.pinWrong = false;
      emit("lock.swipe");
      render();
    }
    function pinKey(k) {
      if (st.entered.length >= sc.pin.length) return;
      st.entered += k;
      st.pinWrong = false;
      if (st.entered.length < sc.pin.length) { renderMain(); glow(); return; }
      if (st.entered === sc.pin) unlock();
      else {
        st.entered = ""; st.pinWrong = true;
        say(t("devices.phone.pin_wrong"));
        emit("pin.wrong");
        renderMain(); glow();
      }
    }
    function unlock() {
      st.locked = false; st.pinPad = false; st.entered = "";
      st.view = "home";
      emit("unlock");
      var go = st.afterUnlock;
      st.afterUnlock = null;
      if (go) { openNote(go); return; }
      render();
    }

    function goHome() {
      if (st.locked) return;
      st.view = "home"; st.shade = false; st.app = null;
      render();
    }
    function openDrawer() {
      if (st.locked) return;
      st.view = "drawer";
      emit("drawer.open");
      render();
    }

    function openApp(id, args, from) {
      if (!APPS[id]) return;
      st.shade = false;
      if (!apps[id]) apps[id] = APPS[id].open(context(id), args);
      else if (args && apps[id].show) apps[id].show(args);
      st.recents = [id].concat(st.recents.filter(function (r) { return r !== id; }));
      st.view = "app"; st.app = id;
      emit("app.open", { app: id, from: from || "home" });
      render();
    }
    function closeApp(id, quiet) {
      delete apps[id];
      st.recents = st.recents.filter(function (r) { return r !== id; });
      if (st.app === id) st.app = null;
      if (!quiet) { emit("app.close", { app: id }); render(); }
    }

    function press(button) {
      if (dialog) { closeDialog(); return; }
      if (button === "back") {
        if (st.shade) { closeShade(); emit("nav.back"); return; }
        if (st.view === "lock") { if (st.pinPad) { st.pinPad = false; st.afterUnlock = null; render(); } emit("nav.back"); return; }
        if (st.view === "app" && apps[st.app].back && apps[st.app].back()) { emit("nav.back", { app: st.app }); render(); return; }
        if (st.view === "recents" && st.app && apps[st.app]) { st.view = "app"; emit("nav.back"); render(); return; }
        st.view = "home"; st.app = null;
        emit("nav.back");
        render();
        return;
      }
      if (st.locked) { emit("nav." + button, { ignored: true }); return; }
      st.shade = false;
      if (button === "home") { st.view = "home"; st.app = null; emit("nav.home"); render(); return; }
      if (button === "recent") {
        if (st.view === "recents") {           // pressed twice: back to the app before
          if (st.recents[0]) { openApp(st.recents[0], null, "recents"); return; }
          st.view = "home";
        } else st.view = "recents";
        emit("nav.recent");
        render();
      }
    }

    function openShade() {
      if (st.shade) return;
      st.shade = true;
      emit("shade.open");
      render();
      var first = shade.querySelector(".egd-tile");
      if (first && root.contains(document.activeElement)) first.focus();
    }
    function closeShade() {
      if (!st.shade) return;
      st.shade = false;
      emit("shade.close");
      render();
      if (root.contains(document.activeElement) || document.activeElement === document.body) status.focus();
    }

    function tapNote(n) {
      emit("notification.tap", { id: n.id, app: n.app });
      if (st.locked) {          // a phone asks for the PIN first, then opens it
        st.shade = false; st.afterUnlock = n;
        st.view = "lock"; st.pinPad = true; st.entered = ""; st.pinWrong = false;
        render();
        return;
      }
      openNote(n);
    }
    function openNote(n) {
      notes = notes.filter(function (x) { return x !== n; });
      st.shade = false;
      openApp(n.app, n.open || null, "notification");
    }

    /** Changes a setting, as the phone and its apps do: set("wifi", true). */
    function set(key, value, from) {
      if (st.settings[key] === value) return;
      st.settings[key] = value;
      if (key === "airplane" && value) { st.settings.wifi = false; st.settings.data = false; }
      if ((key === "wifi" || key === "data") && value && st.settings.airplane) st.settings.airplane = false;
      say(t(TILES.filter(function (x) { return x.key === key; })[0] ? "devices.tile." + key : key) + ": " + t(value ? "phone.on" : "phone.off"));
      Object.keys(apps).forEach(function (id) { if (apps[id].redraw) apps[id].redraw(); });
      emit("setting.change", { key: key, value: value, from: from || "settings" });
      render();
    }

    // A dialog inside the phone (Android's confirm boxes): showDialog(text, [{label, target, run}]).
    function showDialog(text, buttons) {
      dialog = h("div", { "class": "egd-dialog-wrap" }, [h("div", { "class": "egd-dialog", role: "alertdialog", "aria-label": text }, [
        h("p", { text: text, tabindex: "-1", "data-focus": true }),
        h("div", { "class": "egd-dialog-buttons" }, buttons.map(function (b) {
          return h("button", { type: "button", "data-target": b.target, text: b.label, onclick: function () { closeDialog(); if (b.run) b.run(); } });
        }))
      ])]);
      renderMain(); glow();
    }
    function closeDialog() { dialog = null; renderMain(); glow(); }

    // Swipes: a drag of 40px or more, up or down. Taps still work everywhere, so no one needs to swipe.
    // A swipe starts on the element and may end anywhere (so the window listens for its end); the click a browser
    // may send after a swipe is dropped: a swipe isn't a tap.
    function swipe(el, ways) {
      el.addEventListener("pointerdown", function (e) {
        var y0 = e.clientY, x0 = e.clientX;
        function up(ev) {
          done();
          var dy = ev.clientY - y0, dx = ev.clientX - x0;
          if (Math.abs(dy) < 40 || Math.abs(dy) < Math.abs(dx)) return;
          dropClick();
          if (dy < 0 && ways.up) ways.up();
          if (dy > 0 && ways.down) ways.down();
        }
        function done() {
          window.removeEventListener("pointerup", up, true);
          window.removeEventListener("pointercancel", done, true);
        }
        window.addEventListener("pointerup", up, true);
        window.addEventListener("pointercancel", done, true);
      });
    }
    function dropClick() {
      var until = Date.now() + 400;
      window.addEventListener("click", function once(ev) {
        window.removeEventListener("click", once, true);
        if (Date.now() < until) { ev.stopPropagation(); ev.preventDefault(); }
      }, true);
    }
    swipe(status, { down: openShade });
    status.addEventListener("click", function () { if (st.shade) closeShade(); else openShade(); });

    // ---------------------------------------------------------------- the "show me" ring

    function glow() {
      Array.prototype.forEach.call(root.querySelectorAll(".egd-glow"), function (el) { el.classList.remove("egd-glow"); });
      if (!hint) return;
      var target = typeof hint === "function" ? hint(state()) : hint;
      if (!target) return;
      var el = root.querySelector('[data-target="' + target + '"]');
      if (el) {
        el.classList.add("egd-glow");
        if (el.scrollIntoView && !isVisible(el)) el.scrollIntoView({ block: "nearest" });
      }
    }
    function isVisible(el) {
      var r = el.getBoundingClientRect(), m = main.getBoundingClientRect();
      return r.top >= m.top && r.bottom <= m.bottom;
    }

    // ---------------------------------------------------------------- apps' view of the phone

    function context(id) {
      return {
        t: t, h: h, icon: D.icon,
        data: sc[id] || {},            // the scenario's data for this app: scenario.messages, scenario.browser ...
        settings: function () { return copy(st.settings); },
        set: set,
        emit: function (type, detail) { detail = detail || {}; detail.app = id; emit(type, detail); },
        render: function () { if (st.app === id) { renderMain(); glow(); } },
        open: openApp,
        dialog: showDialog,
        say: say,
        scenario: sc
      };
    }

    // ---------------------------------------------------------------- the API

    function reset(scenario) {
      sc = copy(scenario || {});
      Object.keys(DEFAULTS).forEach(function (k) { if (sc[k] === undefined) sc[k] = copy(DEFAULTS[k]); });
      Object.keys(DEFAULTS.settings).forEach(function (k) { if (sc.settings[k] === undefined) sc.settings[k] = DEFAULTS.settings[k]; });
      sc.pin = String(sc.pin);
      st = { locked: !!sc.locked, pinPad: false, entered: "", pinWrong: false, view: sc.locked ? "lock" : "home",
             app: null, shade: false, recents: [], settings: copy(sc.settings), afterUnlock: null };
      apps = {};
      notes = copy(sc.notifications);
      dialog = null;
      (sc.recents || []).slice().reverse().forEach(function (id) { if (APPS[id]) { apps[id] = APPS[id].open(context(id)); st.recents.unshift(id); } });
      if (sc.open && !st.locked) { openApp(sc.open.app, sc.open.args, "setup"); return api; }
      render();
      return api;
    }

    var api = {
      el: root,
      on: function (fn) { listeners.push(fn); return api; },
      off: function (fn) { listeners = listeners.filter(function (f) { return f !== fn; }); return api; },
      state: state,
      reset: reset,
      highlight: function (target) { hint = target || null; glow(); return api; },
      refresh: function () { Object.keys(apps).forEach(function (id) { if (apps[id].redraw) apps[id].redraw(); }); render(); return api; },     // after the language changes
      open: function (id, args) { openApp(id, args, "setup"); return api; },
      press: press,
      set: set,
      destroy: function () { listeners = []; if (root.parentNode) root.parentNode.removeChild(root); }
    };
    reset(opts.scenario);
    return api;
  };
})();
