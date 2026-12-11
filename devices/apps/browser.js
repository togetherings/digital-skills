/*
  Edugame Devices: Browser, with made-up pages (it never goes on the internet).
  scenario.browser = { bookmarks: [url], pages: { url: { title, secure, blocks: [...] } } }
  A page's blocks: { h }, { p }, { note }, { warn }, { link, to }, { button, id, to }, { field, id, secret }.
  Events: page.open {url}, link.tap {url}, page.button {url, id, filled: [field ids]}, page.type {url, id}.
  Open it at a page with phone.open("browser", { url: "pay.faya/help" }).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  D.registerApp({
    id: "browser", name: "devices.app.browser", icon: "browser", color: "#1e7a46",
    open: function (ctx, args) {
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
})();
