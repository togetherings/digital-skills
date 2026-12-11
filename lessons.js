/*
  The lessons: what each one teaches (Learn pages), practises (Try) and checks (Check).
  Every word is in lang/*.json; here are only their keys, and how each task knows it's done.

  A lesson: { id, group, next, device ("phone", or "desktop" for the computer), learn: [word keys],
              demo(t): the device while learning, try: [tasks], check: [tasks] }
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


  // ------------------------------------------------------------------ Computers (devices/desktop.js)
  // A hint can say how to use its target: { target, action: "double" | "right" | "drag" | "type", text, enter, by, to }.
  // "Show me" rings the target; the play steps do the action.

  function w(k) { return window.EduGame.t(k); }
  function win(s, app) { return s.windows.filter(function (x) { return x.app === app; })[0] || null; }
  function files(s) { return s.apps.files || null; }
  function computer(t, extra) {
    var f = {};
    f.Documents = {};
    f.Documents[t("ff.f_price")] = { type: "text", text: t("ff.price_text") };
    f.Documents[t("ff.f_old")] = { type: "text", text: "" };
    f.Documents[t("ff.f_notes")] = { type: "text", text: t("ff.notes_text") };
    f.Pictures = {};
    f.Pictures[t("ff.f_beach")] = { type: "image" };
    f.Downloads = {};
    f.Downloads["photo-0412"] = { type: "image" };
    f.Downloads[t("ff.f_poster")] = { type: "image" };
    f.Downloads[t("ff.f_exam")] = { type: "doc" };
    var s = { time: "10:30", icons: ["files", "notes", "settings", "bin"], files: f,
              bin: [{ name: t("ff.f_letter"), from: "Documents", item: { type: "text", text: t("ff.letter_text") } }] };
    Object.keys(extra || {}).forEach(function (k) { s[k] = extra[k]; });
    return s;
  }
  // Close whatever is in the way, one window at a time.
  function closeAll(s) {
    var open = s.windows[0];
    if (!open) return null;
    return open.min ? "task:" + open.app : "win:" + open.app + ":close";
  }

  var COMPUTER_FIRST_STEPS = {
    id: "computer-first-steps", group: "computers", device: "desktop", next: "files-and-folders",
    learn: ["cf.learn_1", "cf.learn_2", "cf.learn_3", "cf.learn_4", "cf.learn_5"],
    demo: computer,
    "try": [
      { say: "cf.try_open", scenario: computer, done: function (e) { return e.type === "app.open" && e.app === "files" && e.from === "desktop"; },
        hint: function () { return { target: "icon:files", action: "double" }; } },
      { say: "cf.try_max", done: function (e) { return e.type === "window.max" && e.app === "files"; }, hint: function () { return "win:files:max"; } },
      { say: "cf.try_restore", done: function (e) { return e.type === "window.restore" && e.app === "files"; }, hint: function () { return "win:files:restore"; } },
      { say: "cf.try_min", done: function (e) { return e.type === "window.focus" && e.app === "files" && e.from === "taskbar"; },
        hint: function (s) { var f = win(s, "files"); return f && f.min ? "task:files" : "win:files:min"; } },
      { say: "cf.try_close", done: function (e) { return e.type === "window.close" && e.app === "files"; }, hint: function () { return "win:files:close"; } }
    ],
    check: [
      { say: "cf.check_menu", scenario: computer, done: function (e) { return e.type === "app.open" && e.app === "notes" && e.from === "menu"; },
        hint: function (s) { return s.menu ? "menu-app:notes" : "menu-button"; } },
      { say: "cf.check_max", done: function (e) { return e.type === "window.max" && e.app === "notes"; }, hint: function () { return "win:notes:max"; } },
      { say: "cf.check_restore", done: function (e) { return e.type === "window.restore" && e.app === "notes"; }, hint: function () { return "win:notes:restore"; } },
      { say: "cf.check_move", done: function (e) { return e.type === "window.move" && e.app === "notes" && Math.abs(e.dx) + Math.abs(e.dy) >= 40; },
        hint: function () { return { target: "win:notes:title", action: "drag", by: [140, 70] }; } },
      { say: "cf.check_icon", done: function (e) { return e.type === "app.open" && e.app === "files" && e.from === "desktop"; },
        hint: function () { return { target: "icon:files", action: "double" }; } },
      { say: "cf.check_taskbar", done: function (e) { return e.type === "window.focus" && e.app === "notes" && e.from === "taskbar"; },
        hint: function () { return "task:notes"; } },
      { say: "cf.check_min", done: function (e) { return e.type === "window.min" && e.app === "notes"; },
        hint: function (s) { return s.focus === "notes" ? "win:notes:min" : "task:notes"; } },
      { say: "cf.check_background", done: function (e) { return e.type === "setting.change" && e.key === "background" && e.value === "green"; },
        hint: function (s) {
          var set = win(s, "settings");
          if (set && !set.min) return "bg:green";
          if (s.contextMenu === "desktop") return "ctx:background";
          return { target: "desktop", action: "right", at: "corner" };
        } },
      { say: "cf.check_close", done: function (e, s) { return e.type === "window.close" && !s.windows.length; }, hint: closeAll }
    ]
  };

  // Files and folders: the hints use the scenario's names, in the learner's language.
  function inFiles(t) { return computer(t, { open: [{ app: "files" }] }); }
  function go(place, then) {
    return function (s) {
      var f = files(s);
      if (!f) return { target: "icon:files", action: "double" };
      if (s.dialog) return "dialog:ok";
      if (win(s, "files").min || s.focus !== "files") return "task:files";
      if (f.place !== place) {
        if (f.place === "" && place !== "@bin") return { target: "item:" + place, action: "double" };
        return "place:" + (place || "Home");
      }
      return then(s, f);
    };
  }
  function itemMenu(name, choice) {
    return function (s) { return s.contextMenu === "item" || s.contextMenu === "bin-item" ? choice : { target: "item:" + name, action: "right" }; };
  }
  // Is there something at this path (names matched without capitals)?
  function pathIn(tree, path) {
    var n = tree, ps = path.split("/");
    for (var i = 0; i < ps.length; i++) {
      if (!n || n.type) return false;
      var k = Object.keys(n).filter(function (x) { return x.toLowerCase() === ps[i].toLowerCase(); })[0];
      if (k === undefined) return false;
      n = n[k];
    }
    return true;
  }

  var FILES = {
    id: "files-and-folders", group: "computers", device: "desktop",
    learn: ["ff.learn_1", "ff.learn_2", "ff.learn_3", "ff.learn_4", "ff.learn_5"],
    demo: inFiles,
    "try": [
      { say: "ff.try_documents", scenario: inFiles, done: function (e, s) { return files(s) && files(s).place === "Documents"; },
        hint: function () { return { target: "item:Documents", action: "double" }; } },
      { say: "ff.try_up", done: function (e, s) { return files(s) && files(s).place === ""; }, hint: function () { return "files-up"; } },
      { say: "ff.try_pictures", done: function (e, s) { return files(s) && files(s).place === "Pictures"; }, hint: function () { return "place:Pictures"; } },
      { say: "ff.try_open", done: function (e) { return e.type === "app.open" && e.app === "photos"; },
        hint: function () { return { target: "item:" + w("ff.f_beach"), action: "double" }; } },
      { say: "ff.try_close", done: function (e) { return e.type === "window.close" && e.app === "photos"; }, hint: function () { return "win:photos:close"; } }
    ],
    check: [
      { say: "ff.check_downloads", scenario: inFiles, done: function (e, s) { return e.type === "files.open" && files(s).place === "Downloads"; },
        hint: go("Downloads", function () { return null; }) },
      { say: "ff.check_rename", done: function (e, s) { return pathIn(s.files, "Downloads/" + w("ff.market")); },
        hint: go("Downloads", function (s, f) {
          if (f.renaming) return { target: "rename", action: "type", text: w("ff.market"), enter: true };
          return itemMenu("photo-0412", "ctx:rename")(s);
        }) },
      { say: "ff.check_move", done: function (e, s) { return pathIn(s.files, "Pictures/" + w("ff.f_poster")); },
        hint: function (s) {
          var f = files(s);
          if (f && f.clipboard === "cut") {
            if (f.place !== "Pictures") return "place:Pictures";
            return s.contextMenu === "folder" ? "ctx:paste" : { target: "files-main", action: "right", at: "corner" };
          }
          return go("Downloads", function (s2) { return itemMenu(w("ff.f_poster"), "ctx:cut")(s2); })(s);
        } },
      { say: "ff.check_folder", done: function (e, s) { return pathIn(s.files, "Documents/" + w("ff.shop")); },
        hint: go("Documents", function (s, f) {
          if (f.renaming) return { target: "rename", action: "type", text: w("ff.shop"), enter: true };
          return "files-new-folder";
        }) },
      { say: "ff.check_into", done: function (e, s) { return pathIn(s.files, "Documents/" + w("ff.shop") + "/" + w("ff.f_price")); },
        hint: go("Documents", function () { return { target: "item:" + w("ff.f_price"), action: "drag", to: "item:" + w("ff.shop") }; }) },
      { say: "ff.check_delete", done: function (e) { return e.type === "file.delete" && e.path.split("/").pop() === w("ff.f_old"); },
        hint: go("Documents", function (s) { return itemMenu(w("ff.f_old"), "ctx:to-bin")(s); }) },
      { say: "ff.check_restore", done: function (e) { return e.type === "file.restore" && e.path.split("/").pop() === w("ff.f_letter"); },
        hint: go("@bin", function (s) {
          return s.contextMenu === "bin-item" ? "ctx:restore" : { target: "bin-item:" + w("ff.f_letter"), action: "right" };
        }) },
      { say: "ff.check_note", done: function (e, s) { return e.type === "note.save" && pathIn(s.files, "Documents/" + w("ff.shopping")); },
        hint: function (s) {
          var n = win(s, "notes"), a = s.apps.notes;
          if (s.dialog && a && a.asking) return { target: "save-name", action: "type", text: w("ff.shopping"), enter: true };
          if (!n) return s.menu ? "menu-app:notes" : "menu-button";
          if (n.min || s.focus !== "notes") return "task:notes";
          if (!a.length) return { target: "note-text", action: "type", text: w("ff.shopping_text") };
          return "notes-save";
        } },
      { say: "ff.check_empty", done: function (e) { return e.type === "bin.empty"; },
        hint: function (s) {
          if (s.dialog) return "dialog:empty";
          var f = win(s, "files");
          if (f && (f.min || s.focus !== "files")) return "task:files";
          return go("@bin", function () { return "files-empty-bin"; })(s);
        } }
    ]
  };

  // ------------------------------------------------------------------ Using a browser (the computer's browser)
  // Addresses are words (lang/): the pages are in each language's own sites (Simple English Wikipedia, Vikidia).

  function addr(key) { return window.EdugameDevices.web.normal(w(key), null, ["box.lan"]); }
  function browserComputer(t) {
    return computer(t, {
      icons: ["files", "notes", "browser", "settings", "bin"],
      browser: { home: "http://box.lan/home", insecure: ["box.lan"],
                 shortcuts: [{ title: "Internet-in-a-Box", url: "http://box.lan/home" }, { title: t("ub.wiki_name"), url: t("ub.addr_main") }] }
    });
  }
  function browserOpen(then) {
    return function (s) {
      var b = win(s, "browser");
      if (!b) return { target: "icon:browser", action: "double" };
      if (s.contextMenu) return s.contextMenu === "link" ? "ctx:new-tab" : null;
      if (b.min || s.focus !== "browser") return "task:browser";
      return then(s, s.apps.browser);
    };
  }
  function host(url) { return String(url || "").split("/")[2]; }
  function aLink(b) {          // a link on the page to another page of the same site that's here
    var mine = (b.links || []).filter(function (l) { return host(l) === host(b.url) && l !== b.url; });
    return mine[0] || (b.links || [])[0];
  }

  var BROWSER = {
    id: "using-a-browser", group: "computers", device: "desktop",
    learn: ["ub.learn_1", "ub.learn_2", "ub.learn_3", "ub.learn_4", "ub.learn_5"],
    demo: browserComputer,
    "try": [
      { say: "ub.try_open", scenario: browserComputer, done: function (e) { return e.type === "app.open" && e.app === "browser"; },
        hint: function () { return { target: "icon:browser", action: "double" }; } },
      { say: "ub.try_wiki", done: function (e) { return e.type === "page.open" && e.url === addr("ub.addr_main"); },
        hint: browserOpen(function (s, b) { return b.url !== "http://box.lan/home" ? "browser-home" : "link:" + addr("ub.addr_main"); }) },
      { say: "ub.try_back", done: function (e) { return e.type === "page.open" && e.from === "back"; }, hint: browserOpen(function () { return "browser-back"; }) },
      { say: "ub.try_tab", done: function (e) { return e.type === "tab.new" && e.from === "button"; }, hint: browserOpen(function () { return "tab-new"; }) }
    ],
    check: [
      { say: "ub.check_open", scenario: browserComputer, done: function (e) { return e.type === "app.open" && e.app === "browser"; },
        hint: function (s) { return s.menu ? "menu-app:browser" : { target: "icon:browser", action: "double" }; } },
      { say: "ub.check_wiki", done: function (e) { return e.type === "page.open" && e.url === addr("ub.addr_main"); },
        hint: browserOpen(function (s, b) { return b.url !== "http://box.lan/home" ? "browser-home" : "link:" + addr("ub.addr_main"); }) },
      { say: "ub.check_back", done: function (e) { return e.type === "page.open" && e.from === "back" && e.url === "http://box.lan/home"; },
        hint: browserOpen(function (s, b) { return b.url === "http://box.lan/home" ? "browser-forward" : "browser-back"; }) },
      { say: "ub.check_address", done: function (e) { return e.type === "page.open" && e.from === "address" && e.url === addr("ub.addr_article"); },
        hint: browserOpen(function () { return { target: "address", action: "type", text: w("ub.addr_article"), enter: true }; }) },
      { say: "ub.check_link", done: function (e, s) { return e.type === "page.open" && e.from === "link" && e.found && host(e.url) === host(addr("ub.addr_article")); },
        hint: browserOpen(function (s, b) { return b.url !== addr("ub.addr_article") ? { target: "address", action: "type", text: w("ub.addr_article"), enter: true } : "link:" + aLink(b); }) },
      { say: "ub.check_back_article", done: function (e) { return e.type === "page.open" && e.from === "back" && e.url === addr("ub.addr_article"); },
        hint: browserOpen(function (s, b) { return b.url === addr("ub.addr_article") ? "browser-forward" : "browser-back"; }) },
      { say: "ub.check_new_tab", done: function (e) { return e.type === "link.tap" && e.newTab; },
        hint: browserOpen(function (s, b) { return { target: "link:" + aLink(b), action: "ctrl-click" }; }) },
      { say: "ub.check_switch", done: function (e, s) { return e.type === "tab.switch" && e.tab === s.apps.browser.tabs.length - 1; },
        hint: browserOpen(function (s, b) { return "tab:" + (b.tabs.length - 1); }) },
      { say: "ub.check_close", done: function (e) { return e.type === "tab.close"; },
        hint: browserOpen(function (s, b) { return "tab-close:" + b.active; }) }
    ]
  };

  window.DS_LESSONS = [FIRST_STEPS, SCAM, COMPUTER_FIRST_STEPS, FILES, BROWSER];
})();
