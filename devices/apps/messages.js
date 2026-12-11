/*
  Edugame Devices: Messages (text messages).
  scenario.messages = { threads: [{ id, name, unread, messages: [{ me, text, time, link: { label, url } }] }] }
  Events: message.open {thread}, message.send {thread, text}, message.delete {thread}, link.tap {url, thread}.
  Open it at a conversation with phone.open("messages", { thread: "id" }).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  D.registerApp({
    id: "messages", name: "devices.app.messages", icon: "messages", color: "#0b57d0",
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t;
      var threads = JSON.parse(JSON.stringify(ctx.data.threads || []));
      var open = null;
      var el = h("div", { "class": "egd-app egd-messages" });

      function find(id) { return threads.filter(function (x) { return x.id === id; })[0] || null; }
      function last(th) { return th.messages.length ? th.messages[th.messages.length - 1] : null; }
      function initial(name) { var c = String(name).trim().charAt(0); return !c || /[0-9+*#]/.test(c) ? "#" : c.toUpperCase(); }

      function draw() {
        el.innerHTML = "";
        if (open) drawThread(); else drawList();
      }

      function drawList() {
        el.appendChild(h("div", { "class": "egd-bar" }, [h("h2", { text: t("devices.app.messages"), tabindex: "-1", "data-focus": true })]));
        var list = h("div", { "class": "egd-list", role: "list" });
        if (!threads.length) list.appendChild(h("p", { "class": "egd-empty", text: t("devices.messages.none") }));
        threads.forEach(function (th) {
          var m = last(th);
          list.appendChild(h("div", { role: "listitem" }, [h("button", { "class": "egd-row" + (th.unread ? " egd-unread" : ""), type: "button",
            "data-target": "thread:" + th.id, onclick: function () { show({ thread: th.id }); ctx.render(); } }, [
            h("span", { "class": "egd-avatar", "aria-hidden": "true", text: initial(th.name) }),
            h("span", { "class": "egd-row-text" }, [
              h("strong", { text: th.name }),
              h("span", { text: m ? m.text : "" })
            ]),
            h("span", { "class": "egd-row-time" }, [m ? m.time || "" : "", th.unread ? h("span", { "class": "egd-sr", text: ", " + t("devices.messages.unread") }) : null])
          ])]));
        });
        el.appendChild(list);
      }

      function drawThread() {
        var th = find(open);
        el.appendChild(h("div", { "class": "egd-bar" }, [
          h("button", { "class": "egd-icon-btn", type: "button", "data-target": "app-back", "aria-label": t("devices.nav.back"),
            html: ctx.icon("arrow_back"), onclick: function () { back(); ctx.render(); } }),
          h("h2", { text: th.name, tabindex: "-1", "data-focus": true }),
          h("button", { "class": "egd-icon-btn", type: "button", "data-target": "thread-delete", "aria-label": t("devices.messages.delete"),
            html: ctx.icon("delete"), onclick: askDelete })
        ]));
        var list = h("div", { "class": "egd-bubbles", role: "list" });
        th.messages.forEach(function (m) {
          var kids = [h("span", { "class": "egd-sr", text: (m.me ? t("devices.messages.you") : th.name) + ": " }), h("span", { text: m.text })];
          if (m.link) {
            kids.push(h("button", { "class": "egd-link", type: "button", "data-target": "msg-link", text: m.link.label || m.link.url,
              onclick: function () {
                ctx.emit("link.tap", { url: m.link.url, thread: th.id });
                ctx.open("browser", { url: m.link.url });
              } }));
          }
          if (m.time) kids.push(h("span", { "class": "egd-bubble-time", text: m.time }));
          list.appendChild(h("div", { "class": "egd-bubble" + (m.me ? " egd-me" : ""), role: "listitem" }, kids));
        });
        el.appendChild(list);
        var input = h("input", { "class": "egd-reply-input", type: "text", "data-target": "reply", "aria-label": t("devices.messages.reply"),
          placeholder: t("devices.messages.reply"), autocomplete: "off" });
        function send() {
          var text = input.value.trim();
          if (!text) return;
          th.messages.push({ me: true, text: text, time: ctx.scenario.time });
          ctx.emit("message.send", { thread: th.id, text: text });
          draw();
          var again = el.querySelector(".egd-reply-input");
          if (again) again.focus();
        }
        input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); send(); } });
        el.appendChild(h("div", { "class": "egd-reply" }, [input,
          h("button", { "class": "egd-icon-btn egd-send", type: "button", "data-target": "send", "aria-label": t("devices.messages.send"),
            html: ctx.icon("send"), onclick: send })]));
        setTimeout(function () { list.scrollTop = list.scrollHeight; }, 0);
      }

      function askDelete() {
        var id = open;
        ctx.dialog(t("devices.messages.delete_ask"), [
          { label: t("devices.phone.cancel"), target: "dialog:cancel" },
          { label: t("devices.messages.delete_yes"), target: "dialog:delete", run: function () {
            threads = threads.filter(function (x) { return x.id !== id; });
            open = null;
            ctx.say(t("devices.messages.deleted"));
            ctx.emit("message.delete", { thread: id });
            draw(); ctx.render();
          } }
        ]);
      }

      function show(a) {
        if (a && a.thread && find(a.thread)) {
          open = a.thread;
          find(open).unread = false;
          ctx.emit("message.open", { thread: open });
        } else open = null;
        draw();
      }
      function back() {
        if (!open) return false;
        open = null;
        draw();
        return true;
      }

      show(args);
      return {
        el: el, show: show, back: back, redraw: draw,
        state: function () { return { thread: open, threads: threads.map(function (x) { return x.id; }) }; }
      };
    }
  });
})();
