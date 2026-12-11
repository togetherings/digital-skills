/*
  Edugame Devices: the computer's web browser. Tabs, Back, Forward, Reload, Home, and the address bar; pages come
  from the game (opts.web, see devices/web.js), and links open in the same tab, or in a new one with a middle click,
  Ctrl+click, or the link's right-click menu. A page the computer doesn't have says so.
  scenario.browser = { home: "http://box.lan/home", insecure: ["box.lan"], start: url }
  Events: page.open {url, tab, found, from: "link" | "address" | "back" | "forward" | "reload" | "home" | "new-tab" |
  "setup"}, link.tap {url, newTab}, tab.new {tab, from}, tab.switch {tab}, tab.close {tab}, page.button {url, id, filled}.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var W = D.web;

  D.registerDesktopApp({
    id: "browser", name: "devices.app.browser", icon: "browser", color: "#1e7a46", width: 780, height: 470,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, web = ctx.web || {};
      var data = ctx.data || {}, insecure = data.insecure || [];
      var tabs = [], active = 0, shownPage = null, hover = null;

      var strip = h("div", { "class": "egd-tabs", role: "tablist" });
      var bar = h("div", { "class": "egd-browser-bar" });
      var view = h("div", { "class": "egd-web", tabindex: "-1" });
      var status = h("div", { "class": "egd-web-status", "aria-hidden": "true" });
      var el = h("div", { "class": "egd-pc-browser" }, [strip, bar, view, status]);

      function tab() { return tabs[active]; }
      function newTab(url, from, background) {
        tabs.push({ history: [], index: -1, title: t("devices.browser.new_tab"), url: null });
        var n = tabs.length - 1;
        ctx.emit("tab.new", { tab: n, from: from });
        if (!background) active = n;
        if (url) go(url, from, n); else draw();
        return n;
      }

      /** Opens an address in a tab: from says how ("link", "address", ...). */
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
        var found = !!(web.has && web.has(url));
        tb.title = W.shown(url);
        draw();
        var page = url;
        if (!found) {
          if (n === active) drawMissing(url);
          ctx.emit("page.open", { url: url, tab: n, found: false, from: from });
          return;
        }
        web.load(url).then(function (html) {
          var p = W.render(html, url, { asset: web.asset, insecure: insecure, rebase: web.rebase ? web.rebase(url) : null });
          tb.title = p.title;
          tb.links = p.links.filter(function (l) { return web.has(l); });     // the links that lead to a page here
          if (n === active && tb.url === page) { shownPage = p; drawPage(p, url); }
          drawStrip();
          ctx.render();
          ctx.emit("page.open", { url: url, tab: n, found: true, from: from, title: p.title });
        });
      }

      // ------------------------------------------------------------ drawing

      function draw() { drawStrip(); drawBar(); if (!tab().url) drawNewTab(); }

      function drawStrip() {
        strip.innerHTML = "";
        strip.setAttribute("aria-label", t("devices.browser.tabs"));
        tabs.forEach(function (tb, i) {
          var on = i === active;
          var b = h("div", { "class": "egd-tab" + (on ? " egd-on" : ""), role: "presentation" }, [
            h("button", { type: "button", role: "tab", "aria-selected": on ? "true" : "false", "class": "egd-tab-title", "data-target": "tab:" + i,
              title: tb.title, text: tb.title, onclick: function () { switchTo(i); } }),
            h("button", { type: "button", "class": "egd-tab-close", "data-target": "tab-close:" + i, "aria-label": t("devices.browser.close_tab", { title: tb.title }),
              html: ctx.icon("close"), onclick: function () { closeTab(i); } })
          ]);
          b.addEventListener("auxclick", function (e) { if (e.button === 1) { e.preventDefault(); closeTab(i); } });
          b.addEventListener("mousedown", function (e) { if (e.button === 1) e.preventDefault(); });
          strip.appendChild(b);
        });
        strip.appendChild(h("button", { type: "button", "class": "egd-tab-new", "data-target": "tab-new", "aria-label": t("devices.browser.new_tab"),
          text: "+", onclick: function () { newTab(null, "button"); } }));
      }

      function drawBar() {
        var tb = tab();
        bar.innerHTML = "";
        function tool(target, icon, label, enabled, fn) {
          return h("button", { type: "button", "class": "egd-tool", "data-target": target, "aria-label": t(label), title: t(label),
            disabled: !enabled, html: ctx.icon(icon), onclick: fn });
        }
        bar.appendChild(tool("browser-back", "arrow_back", "devices.browser.back", tb.index > 0, back));
        bar.appendChild(tool("browser-forward", "arrow_forward", "devices.browser.forward", tb.index < tb.history.length - 1, forward));
        bar.appendChild(tool("browser-reload", "reload", "devices.browser.reload", !!tb.url, function () { if (tb.url) show(active, "reload"); }));
        bar.appendChild(tool("browser-home", "home_folder", "devices.browser.home", !!data.home, function () { if (data.home) go(data.home, "home"); }));
        var secure = tb.url && /^https:/.test(tb.url);
        var sign = tb.url ? h("span", { "class": "egd-addr-sign" + (secure ? "" : " egd-warn"), title: t(secure ? "devices.browser.secure" : "devices.browser.not_secure"),
          html: ctx.icon(secure ? "lock" : "warning") }) : null;
        var label = tb.url && !secure ? h("span", { "class": "egd-addr-label", text: t("devices.browser.not_secure") }) : null;
        var input = h("input", { type: "text", "class": "egd-addr-field", "data-target": "address", value: tb.url ? W.shown(tb.url) : "",
          placeholder: t("devices.browser.search"), "aria-label": t("devices.browser.address"), autocomplete: "off", spellcheck: "false" });
        input.addEventListener("focus", function () { input.select(); });
        input.addEventListener("keydown", function (e) {
          if (e.key === "Enter") { e.preventDefault(); if (input.value.trim()) go(input.value, "address"); }
          if (e.key === "Escape") { input.value = tb.url ? W.shown(tb.url) : ""; input.blur(); }
        });
        bar.appendChild(h("div", { "class": "egd-addr-box" }, [sign, label, input]));
      }

      function drawPage(p, url) {
        view.innerHTML = "";
        view.appendChild(p.body);
        wire(p.body, url);
        view.scrollTop = 0;
        var frag = url.split("#")[1];
        if (frag) scrollTo(frag);
      }
      function drawMissing(url) {
        view.innerHTML = "";
        view.appendChild(h("div", { "class": "egd-web-missing" }, [
          h("span", { "class": "egd-web-missing-icon", html: ctx.icon("wifi_off") }),
          h("h1", { text: t("devices.browser.missing_title") }),
          h("p", { text: t("devices.browser.missing", { url: W.shown(url) }) }),
          h("p", { text: t("devices.browser.missing_why") })
        ]));
        shownPage = null;
      }
      function drawNewTab() {
        view.innerHTML = "";
        var kids = [h("h1", { "class": "egd-web-newtab-title", text: t("devices.browser.new_tab") })];
        (data.shortcuts || []).forEach(function (s) {
          kids.push(h("button", { type: "button", "class": "egd-web-shortcut", "data-target": "shortcut:" + s.url, onclick: function () { go(s.url, "shortcut"); } },
            [h("strong", { text: s.title }), h("span", { text: W.shown(W.normal(s.url, null, insecure)) })]));
        });
        view.appendChild(h("div", { "class": "egd-web-newtab" }, kids));
      }

      // Links follow the browser's rules: a click opens here, a middle click or Ctrl+click opens a new tab, and the
      // right-click menu offers both. The address shows at the bottom while the pointer is on a link.
      function wire(body, url) {
        Array.prototype.forEach.call(body.querySelectorAll("[data-href]"), function (a) {
          var to = a.getAttribute("data-href");
          function open(e, inNew) {
            if (to.split("#")[0] === url.split("#")[0] && to.indexOf("#") >= 0) { scrollTo(to.split("#")[1]); return; }
            ctx.emit("link.tap", { url: to.split("#")[0], newTab: !!inNew });
            if (inNew) { newTab(to, "link", true); ctx.say(t("devices.browser.opened_in_tab")); }
            else go(to, "link");
          }
          a.addEventListener("click", function (e) { e.preventDefault(); open(e, e.ctrlKey || e.metaKey); });
          a.addEventListener("mousedown", function (e) { if (e.button === 1) e.preventDefault(); });
          a.addEventListener("auxclick", function (e) { if (e.button === 1) { e.preventDefault(); open(e, true); } });
          a.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); open(e, e.ctrlKey || e.metaKey); } });
          a.addEventListener("contextmenu", function (e) {
            e.preventDefault(); e.stopPropagation();
            if (e.ctrlKey) { open(e, true); return; }            // Ctrl+click on a Mac
            ctx.menu(e.clientX, e.clientY, "link", [
              { label: t("devices.browser.open_link"), target: "ctx:open-link", run: function () { open(e, false); } },
              { label: t("devices.browser.open_link_tab"), target: "ctx:new-tab", run: function () { open(e, true); } }
            ]);
          });
          a.addEventListener("pointerenter", function () { hover = to; status.textContent = W.shown(to); status.hidden = false; });
          a.addEventListener("pointerleave", function () { if (hover === to) { status.hidden = true; } });
          a.addEventListener("focus", function () { status.textContent = W.shown(to); status.hidden = false; });
          a.addEventListener("blur", function () { status.hidden = true; });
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
      status.hidden = true;

      function scrollTo(id) {
        var target = view.querySelector("#" + (window.CSS && CSS.escape ? CSS.escape("w-" + id) : "w-" + id));
        if (target && target.scrollIntoView) target.scrollIntoView({ block: "start" });
      }

      // ------------------------------------------------------------ moving around

      function back() { var tb = tab(); if (tb.index > 0) { tb.index--; show(active, "back"); } }
      function forward() { var tb = tab(); if (tb.index < tb.history.length - 1) { tb.index++; show(active, "forward"); } }
      function switchTo(i) {
        if (i === active) return;
        active = i;
        var tb = tab();
        draw();
        if (tb.url) show(active, "switch");
        ctx.emit("tab.switch", { tab: i });
        ctx.render();
      }
      function closeTab(i) {
        tabs.splice(i, 1);
        if (!tabs.length) { tabs.push({ history: [], index: -1, title: "", url: null }); ctx.emit("tab.close", { tab: i }); ctx.closeMe(); return; }
        if (active >= tabs.length || i < active) active = Math.max(0, active - 1);
        ctx.emit("tab.close", { tab: i });                    // the last tab closes the window, as browsers do
        draw();
        if (tab().url) show(active, "switch");
        ctx.render();
      }

      el.addEventListener("keydown", function (e) {
        if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); back(); }
        if (e.altKey && e.key === "ArrowRight") { e.preventDefault(); forward(); }
      });

      newTab(args && args.url || data.start || data.home || null, "setup");
      return {
        el: el,
        show: function (a) { if (a && a.url) go(a.url, "setup"); },
        title: function () { return tab().title + " – " + t("devices.app.browser"); },
        redraw: function () { draw(); if (tab().url) show(active, "switch"); },
        state: function () {
          var tb = tab();
          return { tabs: tabs.map(function (x) { return { url: x.url, title: x.title }; }), active: active, url: tb.url,
                   canBack: tb.index > 0, canForward: tb.index < tb.history.length - 1, links: (tb.links || []).slice(0, 60) };
        }
      };
    }
  });
})();
