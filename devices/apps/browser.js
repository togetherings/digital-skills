/*
  Edugame Devices: the phone's Browser. It never goes on the internet, and works in one of two ways:

  - Made-up pages, written in the scenario (lessons about scams use these):
    scenario.browser = { bookmarks: [url], pages: { url: { title, secure, blocks: [...] } } }
    A page's blocks: { h }, { p }, { note }, { warn }, { link, to }, { button, id, to }, { field, id, secret }.
    Events: page.open {url}, link.tap {url}, page.button {url, id, filled: [field ids]}, page.type {url, id}.

  - Real web pages, from the game (opts.web, see devices/web.js), when the scenario has no pages:
    scenario.browser = { home: "http://box.lan/home", insecure: ["box.lan"], start: url, shortcuts: [{title, url}] }
    Like a phone's own browser: the address bar at the top, Home, the tabs button (with the number of tabs) and the
    menu (Forward, Reload, New tab); the phone's Back button goes back a page. Touch and hold a link (or right-click
    it) for its menu: Open in new tab. Events, as the computer's browser sends them: page.open {url, tab, found,
    from: "link" | "address" | "back" | "forward" | "reload" | "home" | "shortcut" | "switch" | "setup"},
    link.tap {url, newTab}, tab.new {tab, from: "button" | "menu" | "link"}, tab.switch {tab}, tab.close {tab},
    tabs.open, menu.open, link.menu {url}, page.button {url, id, filled}.

  Open it at a page with phone.open("browser", { url: "pay.faya/help" }).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  D.registerApp({
    id: "browser", name: "devices.app.browser", icon: "browser", color: "#1e7a46",
    open: function (ctx, args) {
      if (ctx.web && !ctx.data.pages) return webBrowser(ctx, args);
      var h = ctx.h, t = ctx.t;
      var pages = ctx.data.pages || {}, history = [], editing = false, filled = {};
      var el = h("div", { "class": "egd-app egd-browser" });

      function url() { return history.length ? history[history.length - 1] : null; }

      function go(to, quiet) {
        to = String(to || "").trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
        if (!to) return;
        history.push(to);
        filled = {};
        editing = false;
        if (!quiet) ctx.emit("page.open", { url: to, found: !!pages[to] });
        draw();
      }

      function draw() {
        el.innerHTML = "";
        var u = url(), page = u ? pages[u] : null;
        var bar = h("div", { "class": "egd-addr" });
        if (editing) {
          var input = h("input", { type: "text", "class": "egd-addr-input", "data-target": "address", value: u || "",
            "aria-label": t("devices.browser.address"), placeholder: t("devices.browser.search"), autocomplete: "off", spellcheck: "false" });
          input.addEventListener("keydown", function (e) {
            if (e.key === "Enter") { e.preventDefault(); go(input.value); ctx.render(); }
            if (e.key === "Escape") { editing = false; draw(); ctx.render(); }
          });
          bar.appendChild(input);
          setTimeout(function () { input.focus(); input.select(); }, 0);
        } else {
          var secure = page && page.secure;
          bar.appendChild(h("button", { "class": "egd-addr-show", type: "button", "data-target": "address",
            "aria-label": t("devices.browser.address") + ": " + (u || t("devices.browser.search")) + (u ? ". " + t(secure ? "browser.secure" : "browser.not_secure") : ""),
            onclick: function () { editing = true; draw(); ctx.render(); } }, [
            u ? h("span", { "class": "egd-addr-sign" + (secure ? "" : " egd-warn"), html: ctx.icon(secure ? "lock" : "warning") }) : null,
            h("span", { "class": "egd-addr-text", text: u || t("devices.browser.search") })
          ]));
        }
        el.appendChild(bar);
        var body = h("div", { "class": "egd-page", tabindex: "-1", "data-focus": true });
        if (!u) drawStart(body);
        else if (!page) body.appendChild(h("div", { "class": "egd-page-missing" }, [
          h("h2", { text: t("devices.browser.offline_title") }), h("p", { text: t("devices.browser.offline", { url: u }) })]));
        else drawPage(body, u, page);
        el.appendChild(body);
      }

      function drawStart(body) {
        body.appendChild(h("h2", { "class": "egd-start-title", text: t("devices.app.browser") }));
        var marks = (ctx.data.bookmarks || []).filter(function (b) { return pages[b]; });
        if (!marks.length) return;
        body.appendChild(h("h3", { "class": "egd-start-sub", text: t("devices.browser.bookmarks") }));
        var list = h("div", { "class": "egd-marks" });
        marks.forEach(function (b) {
          list.appendChild(h("button", { "class": "egd-mark", type: "button", "data-target": "bookmark:" + b,
            onclick: function () { go(b); ctx.render(); } }, [h("strong", { text: pages[b].title }), h("span", { text: b })]));
        });
        body.appendChild(list);
      }

      function drawPage(body, u, page) {
        (page.blocks || []).forEach(function (b, i) {
          if (b.h) body.appendChild(h("h2", { text: b.h }));
          else if (b.p) body.appendChild(h("p", { text: b.p }));
          else if (b.note) body.appendChild(h("p", { "class": "egd-page-note", text: b.note }));
          else if (b.warn) body.appendChild(h("p", { "class": "egd-page-warn", text: b.warn }));
          else if (b.link) body.appendChild(h("button", { "class": "egd-link", type: "button", "data-target": "page-link:" + (b.id || i), text: b.link,
            onclick: function () { ctx.emit("link.tap", { url: b.to, from: u }); go(b.to); ctx.render(); } }));
          else if (b.field) {
            var id = b.id || "field" + i;
            var input = h("input", { type: b.secret ? "password" : "text", "class": "egd-field", "data-target": "field:" + id,
              autocomplete: "off", inputmode: b.secret ? "numeric" : null });
            input.addEventListener("input", function () {
              var was = !!filled[id];
              filled[id] = input.value !== "";
              if (filled[id] && !was) ctx.emit("page.type", { url: u, id: id });
            });
            body.appendChild(h("label", { "class": "egd-field-label" }, [h("span", { text: b.field }), input]));
          } else if (b.button) body.appendChild(h("button", { "class": "egd-page-btn", type: "button", "data-target": "page-button:" + (b.id || i), text: b.button,
            onclick: function () {
              ctx.emit("page.button", { url: u, id: b.id || "button" + i, filled: Object.keys(filled).filter(function (k) { return filled[k]; }) });
              if (b.to) { go(b.to); ctx.render(); }
            } }));
        });
      }

      function show(a) { if (a && a.url) go(a.url); else draw(); }
      function back() {
        if (editing) { editing = false; draw(); return true; }
        if (!history.length) return false;
        history.pop();
        filled = {};
        draw();
        return true;
      }

      show(args);
      return { el: el, show: show, back: back, redraw: draw, state: function () { return { url: url() }; } };
    }
  });

  var HOLD = 550;          // touch and hold (ms), as the computer's touch screen uses

  function webBrowser(ctx, args) {
    var h = ctx.h, t = ctx.t, W = D.web, web = ctx.web;
    var data = ctx.data || {}, insecure = data.insecure || [];
    var tabs = [], active = 0, view = "page", menu = false, linkMenu = null, toast = null, toastTimer = null;
    var el = h("div", { "class": "egd-app egd-browser egd-webapp" });
    var page = h("div", { "class": "egd-page egd-web", tabindex: "-1", "data-focus": true });

    function tab() { return tabs[active]; }
    function newTab(url, from, background) {
      tabs.push({ history: [], index: -1, title: t("devices.browser.new_tab"), url: null, links: [], body: null });
      var n = tabs.length - 1;
      ctx.emit("tab.new", { tab: n, from: from });
      if (!background) { active = n; view = "page"; }
      if (url) go(url, from === "link" ? "link" : from, n); else draw();
      return n;
    }
    function go(url, from, n) {
      n = n === undefined ? active : n;
      var tb = tabs[n];
      url = W.normal(url, tb.url, insecure);
      if (!url) return;
      tb.history = tb.history.slice(0, tb.index + 1);
      tb.history.push(url);
      tb.index = tb.history.length - 1;
      show(n, from);
    }
    function show(n, from) {
      var tb = tabs[n], url = tb.history[tb.index];
      tb.url = url;
      tb.title = W.shown(url);
      tb.body = null;
      tb.links = [];
      var found = !!(web.has && web.has(url));
      if (!found) {
        draw();
        ctx.emit("page.open", { url: url, tab: n, found: false, from: from });
        return;
      }
      draw();
      web.load(url).then(function (html) {
        if (tb.url !== url) return;
        var p = W.render(html, url, { asset: web.asset, insecure: insecure, rebase: web.rebase ? web.rebase(url) : null });
        tb.title = p.title;
        tb.body = p.body;
        tb.links = p.links.filter(function (l) { return web.has(l); });
        wire(p.body, url);
        if (n === active) { draw(); page.scrollTop = 0; }
        ctx.render();
        ctx.emit("page.open", { url: url, tab: n, found: true, from: from, title: p.title });
      });
    }

    // ------------------------------------------------------------ drawing

    function draw() {
      el.innerHTML = "";
      if (view === "tabs") { drawTabs(); return; }
      el.appendChild(bar());
      var tb = tab();
      page.innerHTML = "";
      if (!tb.url) drawNewTab();
      else if (tb.body) { page.appendChild(tb.body); }
      else if (!(web.has && web.has(tb.url))) drawMissing(tb.url);
      el.appendChild(page);
      if (menu) el.appendChild(drawMenu());
      if (linkMenu) el.appendChild(drawLinkMenu());
      if (toast) el.appendChild(h("div", { "class": "egd-toast", role: "status", text: toast }));
    }

    function bar() {
      var tb = tab(), secure = tb.url && /^https:/.test(tb.url);
      var input = h("input", { type: "text", "class": "egd-addr-field", "data-target": "address", value: tb.url ? W.shown(tb.url) : "",
        placeholder: t("devices.browser.search"), "aria-label": t("devices.browser.address"), autocomplete: "off", spellcheck: "false", inputmode: "url" });
      input.addEventListener("focus", function () { input.select(); });
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); if (input.value.trim()) { go(input.value, "address"); ctx.render(); } }
        if (e.key === "Escape") { input.value = tb.url ? W.shown(tb.url) : ""; input.blur(); }
      });
      var sign = tb.url ? h("span", { "class": "egd-addr-sign" + (secure ? "" : " egd-warn"), title: t(secure ? "devices.browser.secure" : "devices.browser.not_secure"),
        "aria-label": t(secure ? "devices.browser.secure" : "devices.browser.not_secure"), role: "img", html: ctx.icon(secure ? "lock" : "warning") }) : null;
      var label = tb.url && !secure ? h("span", { "class": "egd-addr-label", text: t("devices.browser.not_secure") }) : null;
      return h("div", { "class": "egd-addr egd-web-bar" }, [
        data.home ? h("button", { type: "button", "class": "egd-icon-btn", "data-target": "browser-home", "aria-label": t("devices.browser.home"),
          html: ctx.icon("home_folder"), onclick: function () { go(data.home, "home"); ctx.render(); } }) : null,
        h("div", { "class": "egd-addr-box" }, [sign, label, input]),
        h("button", { type: "button", "class": "egd-icon-btn egd-tabs-btn", "data-target": "tabs-button",
          "aria-label": t("devices.browser.tabs_count", { n: tabs.length }),
          onclick: function () { view = "tabs"; menu = false; linkMenu = null; ctx.emit("tabs.open"); draw(); ctx.render(); } }, [h("span", { html: ctx.icon("tabs") }), h("span", { "class": "egd-tabs-n", text: String(tabs.length) })]),
        h("button", { type: "button", "class": "egd-icon-btn", "data-target": "browser-menu", "aria-label": t("devices.browser.menu"), "aria-expanded": menu ? "true" : "false",
          html: ctx.icon("more"), onclick: function () { menu = !menu; linkMenu = null; if (menu) ctx.emit("menu.open"); draw(); ctx.render(); } })
      ]);
    }

    function drawMenu() {
      var tb = tab();
      function item(target, word, enabled, fn) {
        return h("button", { type: "button", role: "menuitem", "class": "egd-menu-item", "data-target": target, disabled: !enabled, text: t(word),
          onclick: function () { menu = false; fn(); ctx.render(); } });
      }
      return h("div", { "class": "egd-menu-wrap" }, [
        h("button", { type: "button", "class": "egd-menu-scrim", tabindex: "-1", "aria-hidden": "true", onclick: function () { menu = false; draw(); ctx.render(); } }),
        h("div", { "class": "egd-menu", role: "menu", "aria-label": t("devices.browser.menu") }, [
          item("menu:forward", "devices.browser.forward", tb.index < tb.history.length - 1, forward),
          item("menu:reload", "devices.browser.reload", !!tb.url, function () { show(active, "reload"); }),
          item("menu:new-tab", "devices.browser.new_tab", true, function () { newTab(null, "menu"); })
        ])
      ]);
    }

    function drawLinkMenu() {
      var to = linkMenu;
      function item(target, word, fn) {
        return h("button", { type: "button", role: "menuitem", "class": "egd-menu-item", "data-target": target, text: t(word),
          onclick: function () { linkMenu = null; fn(); draw(); ctx.render(); } });
      }
      return h("div", { "class": "egd-menu-wrap egd-sheet-wrap" }, [
        h("button", { type: "button", "class": "egd-menu-scrim", tabindex: "-1", "aria-hidden": "true", onclick: function () { linkMenu = null; draw(); ctx.render(); } }),
        h("div", { "class": "egd-sheet", role: "menu", "aria-label": W.shown(to) }, [
          h("p", { "class": "egd-sheet-title", text: W.shown(to) }),
          item("ctx:new-tab", "devices.browser.open_link_tab", function () { follow(to, true); }),
          item("ctx:open-link", "devices.browser.open_link", function () { follow(to, false); })
        ])
      ]);
    }

    function drawTabs() {
      var head = h("div", { "class": "egd-tabs-head" }, [
        h("h2", { text: t("devices.browser.tabs_count", { n: tabs.length }), tabindex: "-1", "data-focus": true }),
        h("button", { type: "button", "class": "egd-tabs-new", "data-target": "tab-new", "aria-label": t("devices.browser.new_tab") },
          [h("span", { html: ctx.icon("plus") }), h("span", { text: t("devices.browser.new_tab") })])
      ]);
      head.lastChild.addEventListener("click", function () { newTab(null, "button"); ctx.render(); });
      var list = h("div", { "class": "egd-tab-cards" });
      tabs.forEach(function (tb, i) {
        list.appendChild(h("div", { "class": "egd-tab-card" + (i === active ? " egd-on" : "") }, [
          h("button", { type: "button", "class": "egd-tab-card-body", "data-target": "tab:" + i, "aria-current": i === active ? "true" : null,
            onclick: function () { switchTo(i); } }, [h("strong", { text: tb.title }), h("span", { text: tb.url ? W.shown(tb.url) : "" })]),
          h("button", { type: "button", "class": "egd-icon-btn", "data-target": "tab-close:" + i, "aria-label": t("devices.browser.close_tab", { title: tb.title }),
            html: ctx.icon("close"), onclick: function () { closeTab(i); } })
        ]));
      });
      el.appendChild(head);
      el.appendChild(list);
    }

    function drawMissing(url) {
      page.appendChild(h("div", { "class": "egd-web-missing" }, [
        h("span", { "class": "egd-web-missing-icon", html: ctx.icon("wifi_off") }),
        h("h2", { text: t("devices.browser.missing_title") }),
        h("p", { text: t("devices.browser.missing", { url: W.shown(url) }) }),
        h("p", { text: t("devices.browser.missing_why") })
      ]));
    }
    function drawNewTab() {
      var kids = [h("h2", { "class": "egd-start-title", text: t("devices.browser.new_tab") })];
      (data.shortcuts || []).forEach(function (s) {
        kids.push(h("button", { type: "button", "class": "egd-mark", "data-target": "shortcut:" + s.url, onclick: function () { go(s.url, "shortcut"); ctx.render(); } },
          [h("strong", { text: s.title }), h("span", { text: W.shown(W.normal(s.url, null, insecure)) })]));
      });
      page.appendChild(h("div", { "class": "egd-marks" }, kids));
    }

    // Links: a tap opens here; touch and hold (or a right-click) opens the link's menu.
    function wire(body, url) {
      Array.prototype.forEach.call(body.querySelectorAll("[data-href]"), function (a) {
        var to = a.getAttribute("data-href"), timer = null, held = false, x0 = 0, y0 = 0;
        function cancel() { if (timer !== null) { clearTimeout(timer); timer = null; } }
        a.addEventListener("pointerdown", function (e) {
          if (e.button !== 0) return;
          held = false; x0 = e.clientX; y0 = e.clientY;
          cancel();
          timer = setTimeout(function () { timer = null; held = true; openLinkMenu(to); }, HOLD);
        });
        a.addEventListener("pointermove", function (e) { if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 10) cancel(); });
        a.addEventListener("pointerup", cancel);
        a.addEventListener("pointercancel", cancel);
        a.addEventListener("click", function (e) {
          e.preventDefault();
          if (held) { held = false; return; }
          follow(to, e.ctrlKey || e.metaKey);
        });
        a.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); follow(to, e.ctrlKey || e.metaKey); } });
        a.addEventListener("contextmenu", function (e) {
          e.preventDefault(); e.stopPropagation();
          cancel();
          if (!linkMenu) { held = true; openLinkMenu(to); }
        });
        a.addEventListener("auxclick", function (e) { if (e.button === 1) { e.preventDefault(); follow(to, true); } });
      });
      Array.prototype.forEach.call(body.querySelectorAll("button"), function (b) {
        b.addEventListener("click", function () {
          var form = b.closest("[data-form]") || body;
          var filled = Array.prototype.filter.call(form.querySelectorAll("input, textarea"), function (i) { return i.value !== ""; })
            .map(function (i) { return i.getAttribute("name") || i.getAttribute("data-id") || ""; });
          ctx.emit("page.button", { url: url, id: b.getAttribute("data-id") || b.textContent.trim(), filled: filled });
        });
      });
    }
    function openLinkMenu(to) {
      linkMenu = to;
      menu = false;
      ctx.emit("link.menu", { url: to.split("#")[0] });
      draw();
      ctx.render();
    }
    function follow(to, inNew) {
      var here = tab().url || "";
      if (to.indexOf("#") >= 0 && to.split("#")[0] === here.split("#")[0]) { jump(to.split("#")[1]); return; }
      ctx.emit("link.tap", { url: to.split("#")[0], newTab: !!inNew });
      if (inNew) { newTab(to, "link", true); say(t("devices.browser.opened_in_tab")); }
      else go(to, "link");
      ctx.render();
    }
    function jump(id) {
      var target = page.querySelector("#" + (window.CSS && CSS.escape ? CSS.escape("w-" + id) : "w-" + id));
      if (target && target.scrollIntoView) target.scrollIntoView({ block: "start" });
    }
    function say(text) {
      toast = text;
      ctx.say(text);
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast = null; toastTimer = null; draw(); ctx.render(); }, 2500);
      draw();
    }

    // ------------------------------------------------------------ moving around

    function forward() { var tb = tab(); if (tb.index < tb.history.length - 1) { tb.index++; show(active, "forward"); } }
    function switchTo(i) {
      var was = active;
      active = i;
      view = "page";
      draw();
      if (i !== was) ctx.emit("tab.switch", { tab: i });
      ctx.render();
    }
    function closeTab(i) {
      tabs.splice(i, 1);
      if (i < active || active >= tabs.length) active = Math.max(0, active - 1);
      if (!tabs.length) { tabs.push({ history: [], index: -1, title: t("devices.browser.new_tab"), url: null, links: [], body: null }); active = 0; }
      ctx.emit("tab.close", { tab: i });
      draw();
      ctx.render();
    }
    function back() {
      if (linkMenu || menu) { linkMenu = null; menu = false; draw(); return true; }
      if (view === "tabs") { view = "page"; draw(); return true; }
      var tb = tab();
      if (tb.index > 0) { tb.index--; show(active, "back"); return true; }
      return false;
    }

    newTab(args && args.url || data.start || data.home || null, "setup");
    return {
      el: el,
      show: function (a) { if (a && a.url) { view = "page"; go(a.url, "setup"); } else draw(); },
      back: back,
      redraw: draw,
      state: function () {
        var tb = tab();
        return { tabs: tabs.map(function (x) { return { url: x.url, title: x.title }; }), active: active, url: tb.url, view: view,
                 menu: menu, linkMenu: linkMenu, canBack: tb.index > 0, canForward: tb.index < tb.history.length - 1,
                 links: (tb.links || []).slice(0, 60) };
      }
    };
  }
})();
