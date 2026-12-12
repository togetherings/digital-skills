/*
  Edugame Devices: Settings, and the apps that are only there to be found and opened.
  Settings pages: Network and internet (Wi-Fi, mobile data, airplane mode), Display (dark theme), About phone (the
  device's name, its Android version, and the maker's look: scenario.deviceName, android, makerLook).
  Events: settings.page {page}, setting.change {key, value} (from the phone).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  var PAGES = {
    network: { word: "devices.settings.network", icon: "wifi", toggles: [["wifi", "devices.tile.wifi"], ["data", "devices.tile.data"], ["airplane", "devices.tile.airplane"]] },
    display: { word: "devices.settings.display", icon: "moon", toggles: [["dark", "devices.tile.dark"]] },
    about: { word: "devices.settings.about", icon: "phone" }
  };

  D.registerApp({
    id: "settings", name: "devices.app.settings", icon: "settings", color: "#4a5568",
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, page = null;
      var el = h("div", { "class": "egd-app egd-settings" });

      function bar(title, withBack) {
        return h("div", { "class": "egd-bar" }, [
          withBack ? h("button", { "class": "egd-icon-btn", type: "button", "data-target": "app-back", "aria-label": t("devices.nav.back"),
            html: ctx.icon("arrow_back"), onclick: function () { back(); ctx.render(); } }) : null,
          h("h2", { text: title, tabindex: "-1", "data-focus": true })
        ]);
      }

      function draw() {
        el.innerHTML = "";
        var s = ctx.settings();
        if (!page) {
          el.appendChild(bar(t("devices.app.settings"), false));
          var list = h("div", { "class": "egd-list", role: "list" });
          Object.keys(PAGES).forEach(function (id) {
            list.appendChild(h("div", { role: "listitem" }, [h("button", { "class": "egd-row", type: "button", "data-target": "settings:" + id,
              onclick: function () { show({ page: id }); ctx.render(); } }, [
              h("span", { "class": "egd-row-icon", html: ctx.icon(PAGES[id].icon) }),
              h("span", { "class": "egd-row-text" }, [h("strong", { text: t(PAGES[id].word) }), h("span", { text: t(PAGES[id].word + "_about") })]),
              h("span", { "class": "egd-row-go", html: ctx.icon("chevron") })
            ])]));
          });
          el.appendChild(list);
          return;
        }
        var p = PAGES[page];
        el.appendChild(bar(t(p.word), true));
        var rows = h("div", { "class": "egd-list" });
        (p.toggles || []).forEach(function (tg) {
          var key = tg[0], on = !!s[key];
          var sub = key === "wifi" && on ? t("devices.settings.connected", { name: ctx.scenario.wifiName }) :
                    key === "data" && on ? ctx.scenario.network : t(on ? "phone.on" : "phone.off");
          rows.appendChild(h("button", { "class": "egd-row egd-toggle-row", type: "button", role: "switch", "aria-checked": on ? "true" : "false",
            "data-target": "toggle:" + key, onclick: function () { ctx.set(key, !ctx.settings()[key]); } }, [
            h("span", { "class": "egd-row-text" }, [h("strong", { text: t(tg[1]) }), h("span", { text: sub })]),
            h("span", { "class": "egd-switch" + (on ? " egd-on" : ""), "aria-hidden": "true" })
          ]));
        });
        if (page === "about") {
          // Like most phones: Android underneath, with the phone maker's own look on top (Faya UI here).
          [["devices.settings.device_name", ctx.scenario.deviceName || "Faya A1"], ["devices.settings.android", ctx.scenario.android || "14"],
           ["devices.settings.maker_look", ctx.scenario.makerLook || "Faya UI 2"],
           ["devices.settings.network_name", ctx.scenario.network]].forEach(function (r) {
            rows.appendChild(h("div", { "class": "egd-row egd-info" }, [h("span", { "class": "egd-row-text" }, [h("strong", { text: t(r[0]) }), h("span", { text: r[1] })])]));
          });
        }
        el.appendChild(rows);
      }

      function show(a) {
        page = a && PAGES[a.page] ? a.page : null;
        if (page) ctx.emit("settings.page", { page: page });
        draw();
      }
      function back() { if (!page) return false; page = null; draw(); return true; }

      show(args);
      return { el: el, show: show, back: back, redraw: draw, state: function () { return { page: page }; } };
    }
  });

  // Apps that open to a plain page: they're there to find, open, switch to, and close.
  function simple(id, icon, color) {
    D.registerApp({
      id: id, name: "devices.app." + id, icon: icon, color: color,
      open: function (ctx) {
        var h = ctx.h, t = ctx.t;
        var el = h("div", { "class": "egd-app egd-simple" }, [
          h("div", { "class": "egd-bar" }, [h("h2", { text: t("devices.app." + id), tabindex: "-1", "data-focus": true })]),
          h("div", { "class": "egd-simple-body" }, [
            h("span", { "class": "egd-simple-icon", style: "color:" + color, html: ctx.icon(icon) }),
            h("p", { text: t("devices.phone.app_for_show") })
          ])
        ]);
        return { el: el, back: function () { return false; }, state: function () { return {}; } };
      }
    });
  }
  simple("phone", "phone", "#1e7a46");
  simple("camera", "camera", "#3c4043");
  simple("gallery", "gallery", "#a1421f");
  simple("clock", "clock", "#3949ab");
  simple("store", "store", "#8a4b14");
  simple("plenty-heaps", "sprout", "#2e7d32");
  simple("bobo-na-mi", "smile", "#b0306a");
})();
