/*
  Edugame Devices: Faya Pay, a made-up mobile money app. It shows the balance and the latest payments, so a lesson
  can teach checking money in the app itself instead of trusting a message.
  scenario.pay = { balance: "KL 412", items: [{ text, amount, time }] } (the lesson writes the amounts).
  Events: pay.open.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  D.registerApp({
    id: "pay", name: "devices.app.pay", icon: "wallet", color: "#b45309",
    open: function (ctx) {
      var h = ctx.h, t = ctx.t, data = ctx.data;
      var list = h("div", { "class": "egd-list", role: "list" });
      (data.items || []).forEach(function (it) {
        list.appendChild(h("div", { "class": "egd-row egd-info", role: "listitem" }, [
          h("span", { "class": "egd-row-text" }, [h("strong", { text: it.text }), h("span", { text: it.time || "" })]),
          h("span", { "class": "egd-amount", text: it.amount })
        ]));
      });
      if (!(data.items || []).length) list.appendChild(h("p", { "class": "egd-empty", text: t("devices.pay.none") }));
      var el = h("div", { "class": "egd-app egd-pay" }, [
        h("div", { "class": "egd-bar" }, [h("h2", { text: t("devices.app.pay"), tabindex: "-1", "data-focus": true })]),
        h("div", { "class": "egd-balance" }, [h("span", { text: t("devices.pay.balance") }), h("strong", { "data-target": "balance", text: data.balance || "" })]),
        h("h3", { "class": "egd-list-title", text: t("devices.pay.latest") }),
        list
      ]);
      ctx.emit("pay.open");
      return { el: el, back: function () { return false; }, state: function () { return {}; } };
    }
  });
})();
