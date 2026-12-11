/*
  The lessons: what each one teaches (Learn pages), practises (Try) and checks (Check).
  Every word is in lang/*.json; here are only their keys, and how each task knows it's done.

  A lesson: { id, group, next, learn: [word keys], demo(t): the phone while learning, try: [tasks], check: [tasks] }
  A task:   { say: word key, scenario(t): a fresh phone (leave out to carry on from the task before),
              done(event, state): true when it's done, fail(event, state): a word key when it went wrong,
              hint(state): what "Show me" rings, ask: { right: "scam" or "safe", why: word key } for a question }
  Events and state are the phone's (devices/README.md). Names, money and places are made up: Faya brands, our
  own games, and the kola (KL), a made-up currency.
*/
(function () {
  "use strict";

  // ------------------------------------------------------------------ Phone first steps

  function firstSteps(t, extra) {
    var s = {
      pin: "2580", locked: true, date: t("fs.date"),
      home: ["clock", "gallery", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"],
      notifications: [{ id: "aminata", app: "messages", title: "Aminata", text: t("fs.aminata_new"), open: { thread: "aminata" } }],
      messages: { threads: [
        { id: "aminata", name: "Aminata", unread: true, messages: [
          { text: t("fs.aminata_1"), time: "08:15" }, { me: true, text: t("fs.me_1"), time: "08:20" },
          { text: t("fs.aminata_new"), time: "09:40" }] },
        { id: "faya", name: "Faya Mobile", messages: [{ text: t("fs.faya_1"), time: t("day.yesterday") }] }
      ] },
      browser: { bookmarks: ["news.faya"], pages: {
        "news.faya": { title: t("fs.news_title"), secure: true, blocks: [
          { h: t("fs.news_title") }, { p: t("fs.news_1") }, { p: t("fs.news_2") }] }
      } }
    };
    Object.keys(extra || {}).forEach(function (k) { s[k] = extra[k]; });
    return s;
  }
  function pinHint(s) { return s.pinPad ? "pin:" + "2580".charAt(s.pinEntered) : "lock"; }
  function homeFirst(target) { return function (s) { return s.view === "home" ? target : "nav:home"; }; }
  function settingsHint(page, key) {
    return function (s) {
      if (s.view === "home") return "all-apps";
      if (s.view === "drawer") return "app:settings";
      if (s.app !== "settings") return "nav:home";
      return s.appState && s.appState.page === page ? "toggle:" + key : s.appState && s.appState.page ? "app-back" : "settings:" + page;
    };
  }

  var FIRST_STEPS = {
    id: "phone-first-steps", group: "phones", next: "scam-or-not",
    learn: ["fs.learn_1", "fs.learn_2", "fs.learn_3", "fs.learn_4", "fs.learn_5"],
    demo: firstSteps,
    "try": [
      { say: "fs.try_unlock", scenario: firstSteps, done: function (e) { return e.type === "unlock"; }, hint: pinHint },
      { say: "fs.try_browser", done: function (e) { return e.type === "app.open" && e.app === "browser"; }, hint: homeFirst("app:browser") },
      { say: "fs.try_home", done: function (e, s) { return s.view === "home" && e.type === "nav.home"; }, hint: function () { return "nav:home"; } },
      { say: "fs.try_torch", done: function (e) { return e.type === "setting.change" && e.key === "torch" && e.value; },
        hint: function (s) { return s.shade ? "tile:torch" : "status-bar"; } },
      { say: "fs.try_recent", done: function (e) { return e.type === "app.open" && e.app === "browser" && e.from === "recents"; },
        hint: function (s) { return s.view === "recents" ? "card:browser" : s.shade ? "nav:back" : "nav:recent"; } }
    ],
    check: [
      { say: "fs.check_unlock", scenario: firstSteps, done: function (e) { return e.type === "unlock"; }, hint: pinHint },
      { say: "fs.check_messages", done: function (e) { return e.type === "app.open" && e.app === "messages"; }, hint: homeFirst("app:messages") },
      { say: "fs.check_home", done: function (e, s) { return s.view === "home" && !s.shade && (e.type === "nav.home" || e.type === "nav.back"); },
        hint: function () { return "nav:home"; } },
      { say: "fs.check_wifi", done: function (e) { return e.type === "setting.change" && e.key === "wifi" && e.value; },
        hint: function (s) { return s.shade ? "tile:wifi" : "status-bar"; } },
      { say: "fs.check_note", done: function (e) { return e.type === "app.open" && e.from === "notification"; },
        hint: function (s) { return s.shade ? "note:aminata" : "status-bar"; } },
      { say: "fs.check_back", done: function (e, s) { return s.view === "app" && s.app === "messages" && s.appState && !s.appState.thread; },
        hint: function (s) { return s.app === "messages" && s.appState && s.appState.thread ? "nav:back" : "nav:recent"; } },
      { say: "fs.check_recent", scenario: function (t) { return firstSteps(t, { locked: false, notifications: [], recents: ["browser"], open: { app: "messages" } }); },
        done: function (e) { return e.type === "app.open" && e.app === "browser" && e.from === "recents"; },
        hint: function (s) { return s.view === "recents" ? "card:browser" : "nav:recent"; } },
      { say: "fs.check_close", done: function (e) { return e.type === "app.close" && e.app === "browser"; },
        hint: function (s) { return s.view === "recents" ? "close:browser" : "nav:recent"; } },
      { say: "fs.check_dark", scenario: function (t) { return firstSteps(t, { locked: false, notifications: [], home: ["clock", "gallery", "store", "pay", "plenty-heaps", "bobo-na-mi"] }); },
        done: function (e) { return e.type === "setting.change" && e.key === "dark" && e.value && e.from !== "tile"; },
        hint: settingsHint("display", "dark") }
    ]
  };

  // ------------------------------------------------------------------ Scam or not?

  // A phone open at one conversation, among a few ordinary ones.
  function inMessages(thread) {
    return function (t) {
      var others = [
        { id: "mum", name: t("sc.mum"), messages: [{ text: t("sc.mum_1"), time: t("day.yesterday") }] },
        { id: "faya", name: "Faya Mobile", messages: [{ text: t("sc.faya_old"), time: t("day.monday") }] }
      ];
      var th = thread(t);
      return { locked: false, date: t("fs.date"), messages: { threads: [th].concat(others.filter(function (o) { return o.id !== th.id; })) },
               open: { app: "messages", args: { thread: th.id } }, browser: { pages: PAGES(t) }, pay: PAY(t) };
    };
  }
  function inBrowser(url) {
    return function (t) {
      return { locked: false, date: t("fs.date"), messages: { threads: [] }, browser: { pages: PAGES(t) },
               open: { app: "browser", args: { url: url } }, pay: PAY(t) };
    };
  }
  function msg(id, name, key, time, link) {
    return function (t) {
      var m = { text: t(key), time: time };
      if (link) m.link = { label: link, url: link };
      return { id: id, name: name, unread: false, messages: [m] };
    };
  }
  function PAY(t) {
    return { balance: t("sc.pay_balance"), items: [
      { text: t("sc.pay_item_1"), amount: t("sc.pay_amount_1"), time: t("day.yesterday") },
      { text: t("sc.pay_item_2"), amount: t("sc.pay_amount_2"), time: t("day.monday") }] };
  }
  function PAGES(t) {
    return {
      "faya-pay-account-check.xyz": { title: t("sc.blocked_title"), secure: false, blocks: [
        { h: t("sc.blocked_title") }, { warn: t("sc.blocked_warn") }, { p: t("sc.blocked_p") },
        { field: t("sc.field_number"), id: "number" }, { field: t("sc.field_pin"), id: "pin", secret: true },
        { button: t("sc.blocked_button"), id: "unlock" }] },
      "pay.faya/help": { title: t("sc.help_title"), secure: true, blocks: [
        { h: t("sc.help_title") }, { p: t("sc.help_1") }, { p: t("sc.help_2") }, { p: t("sc.help_3") }] },
      "faya-bonus.win/claim": { title: t("sc.bonus_title"), secure: false, blocks: [
        { h: t("sc.bonus_title") }, { p: t("sc.bonus_p") }, { field: t("sc.field_pin"), id: "pin", secret: true },
        { button: t("sc.bonus_button"), id: "claim" }] },
      "parcel-faya.top/pay": { title: t("sc.parcel_title"), secure: false, blocks: [
        { h: t("sc.parcel_title") }, { p: t("sc.parcel_p") }, { field: t("sc.field_pin"), id: "pin", secret: true },
        { button: t("sc.parcel_button"), id: "pay" }] }
    };
  }
  function ask(say, scenario, right, why) { return { say: say, scenario: scenario, ask: { right: right, why: why } }; }
  function deleteHint(id) {
    return function (s) {
      if (s.dialog) return "dialog:delete";
      if (s.app !== "messages") return s.view === "home" ? "app:messages" : "nav:home";
      return s.appState && s.appState.thread === id ? "thread-delete" : "thread:" + id;
    };
  }
  var tappedLink = function (e) { return e.type === "link.tap" || (e.type === "page.button" && e.filled.length) ? "sc.why_tapped" : null; };

  var SCAM = {
    id: "scam-or-not", group: "safety",
    learn: ["sc.learn_1", "sc.learn_2", "sc.learn_3", "sc.learn_4"],
    demo: inMessages(msg("prize", "088 555 0142", "sc.prize", "09:12")),
    "try": [
      ask("sc.ask_message", inMessages(msg("prize", "088 555 0142", "sc.prize", "09:12")), "scam", "sc.why_prize"),
      ask("sc.ask_message", inMessages(msg("faya", "Faya Mobile", "sc.bundle", "08:30")), "safe", "sc.why_bundle"),
      ask("sc.ask_page", inBrowser("faya-pay-account-check.xyz"), "scam", "sc.why_blocked"),
      { say: "sc.try_delete", scenario: inMessages(msg("bonus", "FayaBonus", "sc.bonus", "10:02", "faya-bonus.win/claim")),
        done: function (e) { return e.type === "message.delete" && e.thread === "bonus"; }, fail: tappedLink,
        hint: deleteHint("bonus") }
    ],
    check: [
      ask("sc.ask_message", inMessages(msg("prize", "088 555 0142", "sc.prize", "09:12")), "scam", "sc.why_prize"),
      ask("sc.ask_message", inMessages(msg("faya", "Faya Mobile", "sc.bundle", "08:30")), "safe", "sc.why_bundle"),
      ask("sc.ask_message", inMessages(msg("friend", "077 555 0199", "sc.mum_scam", "11:47")), "scam", "sc.why_mum"),
      ask("sc.ask_page", inBrowser("faya-pay-account-check.xyz"), "scam", "sc.why_blocked"),
      ask("sc.ask_message", inMessages(msg("aminata", "Aminata", "sc.football", "13:05")), "safe", "sc.why_football"),
      ask("sc.ask_message", inMessages(msg("bonus", "FayaBonus", "sc.bonus", "10:02", "faya-bonus.win/claim")), "scam", "sc.why_bonus"),
      ask("sc.ask_page", inBrowser("pay.faya/help"), "safe", "sc.why_help"),
      { say: "sc.check_delete", scenario: inMessages(msg("parcel", "088 555 0177", "sc.parcel", "15:20", "parcel-faya.top/pay")),
        done: function (e) { return e.type === "message.delete" && e.thread === "parcel"; },
        fail: function (e) { return tappedLink(e) || (e.type === "message.delete" && e.thread !== "parcel" ? "sc.why_wrong_delete" : null); },
        hint: deleteHint("parcel") },
      { say: "sc.check_pay", scenario: inMessages(msg("mistake", "076 555 0123", "sc.mistake", "16:40")),
        done: function (e) { return e.type === "app.open" && e.app === "pay"; },
        fail: function (e) { return e.type === "message.send" ? "sc.why_replied" : null; },
        hint: function (s) { return s.view === "home" ? "app:pay" : "nav:home"; } },
      { say: "sc.ask_mistake", ask: { right: "scam", why: "sc.why_mistake" } }
    ]
  };

  window.DS_LESSONS = [FIRST_STEPS, SCAM];
})();
