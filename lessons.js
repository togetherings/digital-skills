/*
  The lessons: what each one teaches and practises, a page at a time (steps), and what it checks (Check).
  Every word is in lang/*.json; here are only their keys, and how each task knows it's done.

  A lesson: { id, group, next, device: "phone", "desktop" (the computer), or "either" (the learner chooses),
              steps: [steps], check: [tasks] }
  A step:   { learn: word key, or { phone: key, desktop: key } for an "either" lesson,
              scenario(t, kind): the device as the page opens, tasks: [tasks] to try on it, right there }
  A task:   { say: word key (or { phone, desktop }), scenario(t, kind): a fresh device (leave out to carry on),
              done(event, state): true when it's done, fail(event, state): a word key when it went wrong,
              hint(state, kind): what "Show me" rings, ask: { right: "scam" or "safe", why: word key } for a question }
  kind is "phone" or "desktop". Events and state are the devices' (devices/README.md). Names, money and places are
  made up: Faya brands, our own games, and the kola (KL), a made-up currency.
*/
(function () {
  "use strict";

  // ------------------------------------------------------------------ Home screen and buttons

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

  function unlocked(extra) {
    return function (t) {
      var x = { locked: false };
      Object.keys(extra || {}).forEach(function (k) { x[k] = extra[k]; });
      return firstSteps(t, x);
    };
  }

  var FIRST_STEPS = {
    id: "home-screen-and-buttons", group: "phones", next: "kinds-of-computers",
    steps: [
      { learn: "fs.learn_1", scenario: firstSteps, tasks: [] },
      { learn: "fs.learn_2", scenario: firstSteps, tasks: [
        { say: "fs.try_unlock", done: function (e) { return e.type === "unlock"; }, hint: pinHint }] },
      { learn: "fs.learn_3", scenario: unlocked({ notifications: [] }), tasks: [
        { say: "fs.try_all_apps", done: function (e) { return e.type === "drawer.open"; },
          hint: function (s) { return s.view === "home" ? "all-apps" : "nav:home"; } },
        { say: "fs.try_browser", done: function (e) { return e.type === "app.open" && e.app === "browser"; },
          hint: function (s) { return s.view === "home" || s.view === "drawer" ? "app:browser" : "nav:home"; } }] },
      { learn: "fs.learn_4", scenario: unlocked({ notifications: [], recents: ["browser"], open: { app: "messages" } }), tasks: [
        { say: "fs.try_home", done: function (e, s) { return s.view === "home" && e.type === "nav.home"; }, hint: function () { return "nav:home"; } },
        { say: "fs.try_recent", done: function (e) { return e.type === "app.open" && e.app === "browser" && e.from === "recents"; },
          hint: function (s) { return s.view === "recents" ? "card:browser" : s.shade ? "nav:back" : "nav:recent"; } }] },
      { learn: "fs.learn_5", scenario: unlocked(), tasks: [
        { say: "fs.try_torch", done: function (e) { return e.type === "setting.change" && e.key === "torch" && e.value; },
          hint: function (s) { return s.shade ? "tile:torch" : "status-bar"; } }] }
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
  function ask(say, scenario, right, why) { return { say: say, scenario: scenario || undefined, ask: { right: right, why: why } }; }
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
    steps: [
      { learn: "sc.learn_1", scenario: inMessages(msg("prize", "088 555 0142", "sc.prize", "09:12")), tasks: [] },
      { learn: "sc.learn_2", scenario: inMessages(msg("prize", "088 555 0142", "sc.prize", "09:12")), tasks: [
        ask("sc.ask_message", null, "scam", "sc.why_prize"),
        ask("sc.ask_message", inMessages(msg("faya", "Faya Mobile", "sc.bundle", "08:30")), "safe", "sc.why_bundle")] },
      { learn: "sc.learn_3", scenario: inBrowser("faya-pay-account-check.xyz"), tasks: [
        ask("sc.ask_page", null, "scam", "sc.why_blocked")] },
      { learn: "sc.learn_4", scenario: inMessages(msg("bonus", "FayaBonus", "sc.bonus", "10:02", "faya-bonus.win/claim")), tasks: [
        { say: "sc.try_delete", done: function (e) { return e.type === "message.delete" && e.thread === "bonus"; }, fail: tappedLink,
          hint: deleteHint("bonus") }] }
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

  function withFiles(t) { return computer(t, { open: [{ app: "files" }] }); }

  var COMPUTER_FIRST_STEPS = {
    id: "desktop-and-windows", group: "computers", device: "desktop", next: "files-on-a-computer",
    steps: [
      { learn: "cf.learn_1", scenario: computer, tasks: [
        { say: "cf.try_select", done: function (e) { return e.type === "icon.select" && e.app === "notes"; }, hint: function () { return "icon:notes"; } }] },
      { learn: "cf.learn_2", scenario: computer, tasks: [
        { say: "cf.try_right", done: function (e) { return e.type === "menu.context" && e["for"] === "desktop"; },
          hint: function () { return { target: "desktop", action: "right", at: "corner" }; } }] },
      { learn: "cf.learn_3", scenario: computer, tasks: [
        { say: "cf.try_open", done: function (e) { return e.type === "app.open" && e.app === "files" && e.from === "desktop"; },
          hint: function () { return { target: "icon:files", action: "double" }; } },
        { say: "cf.try_menu", done: function (e) { return e.type === "app.open" && e.app === "notes" && e.from === "menu"; },
          hint: function (s) { return s.menu ? "menu-app:notes" : "menu-button"; } }] },
      { learn: "cf.learn_4", scenario: withFiles, tasks: [
        { say: "cf.try_max", done: function (e) { return e.type === "window.max" && e.app === "files"; }, hint: function () { return "win:files:max"; } },
        { say: "cf.try_restore", done: function (e) { return e.type === "window.restore" && e.app === "files"; }, hint: function () { return "win:files:restore"; } },
        { say: "cf.try_move", done: function (e) { return e.type === "window.move" && e.app === "files" && Math.abs(e.dx) + Math.abs(e.dy) >= 40; },
          hint: function () { return { target: "win:files:title", action: "drag", by: [120, 60] }; } }] },
      { learn: "cf.learn_5", scenario: withFiles, tasks: [
        { say: "cf.try_min", done: function (e) { return e.type === "window.focus" && e.app === "files" && e.from === "taskbar"; },
          hint: function (s) { var f = win(s, "files"); return f && f.min ? "task:files" : "win:files:min"; } },
        { say: "cf.try_close", done: function (e) { return e.type === "window.close" && e.app === "files"; }, hint: function () { return "win:files:close"; } }] }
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

  function moveHint(name, from, to) {
    return function (s) {
      var f = files(s);
      if (f && f.clipboard === "cut") {
        if (f.place !== to) return "place:" + to;
        return s.contextMenu === "folder" ? "ctx:paste" : { target: "files-main", action: "right", at: "corner" };
      }
      return go(from, function (s2) { return itemMenu(name, "ctx:cut")(s2); })(s);
    };
  }

  var FILES = {
    id: "files-on-a-computer", group: "computers", device: "desktop", next: "using-a-browser",
    steps: [
      { learn: "ff.learn_1", scenario: inFiles, tasks: [] },
      { learn: "ff.learn_2", scenario: inFiles, tasks: [
        { say: "ff.try_documents", done: function (e, s) { return files(s) && files(s).place === "Documents"; },
          hint: function () { return { target: "item:Documents", action: "double" }; } },
        { say: "ff.try_up", done: function (e, s) { return files(s) && files(s).place === ""; }, hint: function () { return "files-up"; } },
        { say: "ff.try_pictures", done: function (e, s) { return files(s) && files(s).place === "Pictures"; }, hint: function () { return "place:Pictures"; } },
        { say: "ff.try_open", done: function (e) { return e.type === "app.open" && e.app === "photos"; },
          hint: function () { return { target: "item:" + w("ff.f_beach"), action: "double" }; } }] },
      { learn: "ff.learn_3", scenario: inFiles, tasks: [
        { say: "ff.try_folder", done: function (e, s) { return pathIn(s.files, "Documents/" + w("ff.homework")); },
          hint: go("Documents", function (s, f) {
            if (f.renaming) return { target: "rename", action: "type", text: w("ff.homework"), enter: true };
            return "files-new-folder";
          }) }] },
      { learn: "ff.learn_4", scenario: inFiles, tasks: [
        { say: "ff.try_move", done: function (e, s) { return pathIn(s.files, "Documents/" + w("ff.f_exam")); },
          hint: moveHint(w("ff.f_exam"), "Downloads", "Documents") }] },
      { learn: "ff.learn_5", scenario: inFiles, tasks: [
        { say: "ff.try_delete", done: function (e) { return e.type === "file.delete" && e.path.split("/").pop() === "photo-0412"; },
          hint: go("Downloads", function (s) { return itemMenu("photo-0412", "ctx:to-bin")(s); }) },
        { say: "ff.try_restore", done: function (e) { return e.type === "file.restore" && e.path.split("/").pop() === "photo-0412"; },
          hint: go("@bin", function (s) {
            return s.contextMenu === "bin-item" ? "ctx:restore" : { target: "bin-item:photo-0412", action: "right" };
          }) }] }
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
        hint: moveHint(w("ff.f_poster"), "Downloads", "Pictures") },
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

  // ------------------------------------------------------------------ Using a browser (a phone's or a computer's)
  // Addresses are words (lang/): the pages are in each language's own sites (Simple English Wikipedia, Vikidia).
  // The learner chooses the device; each task has a hint for each.

  function addr(key) { return window.EdugameDevices.web.normal(w(key), null, ["box.lan"]); }
  var IIAB = "http://box.lan/home";
  function webData(t) {
    return { home: IIAB, insecure: ["box.lan"],
             shortcuts: [{ title: "Internet-in-a-Box", url: IIAB }, { title: t("ub.wiki_name"), url: t("ub.addr_main") }] };
  }
  // The device with a browser on it, and the browser open at an address when there's one.
  function browserDevice(at) {
    return function (t, kind) {
      var data = webData(t);
      if (at) data.start = at === "main" ? t("ub.addr_main") : at === "article" ? addr("ub.addr_article") : at;
      if (kind === "phone") {
        var p = { locked: false, date: t("fs.date"), notifications: [], messages: { threads: [] }, browser: data,
                  home: ["clock", "gallery", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"] };
        if (at) p.open = { app: "browser" };
        return p;
      }
      var c = computer(t, { icons: ["files", "notes", "browser", "settings", "bin"], browser: data });
      if (at) c.open = [{ app: "browser" }];
      return c;
    };
  }
  function host(url) { return String(url || "").split("/")[2]; }
  function aLink(b) {          // a link on the page to another page of the same site that's here
    var mine = (b.links || []).filter(function (l) { return host(l) === host(b.url) && l !== b.url; });
    return mine[0] || (b.links || [])[0];
  }
  function browserOf(s) { return s.apps ? s.apps.browser : s.app === "browser" ? s.appState : null; }

  // A hint for each device: the computer's, then the phone's (each has the browser open first).
  function both(pc, phone) {
    return function (s, kind) { return kind === "phone" ? phone(s) : pc(s); };
  }
  function pcBrowser(then) {
    return function (s) {
      var b = win(s, "browser");
      if (!b) return { target: "icon:browser", action: "double" };
      if (s.contextMenu) return s.contextMenu === "link" ? "ctx:new-tab" : null;
      if (b.min || s.focus !== "browser") return "task:browser";
      return then(s, s.apps.browser);
    };
  }
  // On the phone: open Browser, and close a menu or the tabs when the task doesn't need them (keep says which).
  function phoneBrowser(then, keep) {
    return function (s) {
      if (s.view !== "app" || s.app !== "browser") return s.view === "home" || s.view === "drawer" ? "app:browser" : "nav:home";
      var b = s.appState;
      keep = keep || "";
      if ((b.menu && keep !== "menu") || (b.linkMenu && keep !== "link") || (b.view === "tabs" && keep !== "tabs")) return "nav:back";
      return then(s, b);
    };
  }
  var openBrowser = both(function (s) { return s.menu ? "menu-app:browser" : { target: "icon:browser", action: "double" }; },
                         function (s) { return s.view === "home" || s.view === "drawer" ? "app:browser" : "nav:home"; });
  var toWiki = both(pcBrowser(function (s, b) { return b.url !== IIAB ? "browser-home" : "link:" + addr("ub.addr_main"); }),
                    phoneBrowser(function (s, b) { return b.url !== IIAB ? "browser-home" : "link:" + addr("ub.addr_main"); }));
  function typeAddress(key) {
    var h = function (s, b) { return { target: "address", action: "type", text: w(key), enter: true }; };
    return both(pcBrowser(h), phoneBrowser(h));
  }
  function goBack(to) {
    return both(pcBrowser(function (s, b) { return to && b.url === to() ? "browser-forward" : "browser-back"; }),
                phoneBrowser(function (s, b) {
                  if (to && b.url === to()) return b.menu ? "menu:forward" : "browser-menu";
                  return "nav:back";
                }, "menu"));
  }
  var linkInNewTab = both(pcBrowser(function (s, b) { return { target: "link:" + aLink(b), action: "ctrl-click" }; }),
                          phoneBrowser(function (s, b) { return b.linkMenu ? "ctx:new-tab" : { target: "link:" + aLink(b), action: "hold" }; }, "link"));
  var newTabButton = both(pcBrowser(function () { return "tab-new"; }),
                          phoneBrowser(function (s, b) { return b.view === "tabs" ? "tab-new" : "tabs-button"; }, "tabs"));
  function switchTab(which) {
    return both(pcBrowser(function (s, b) { return "tab:" + which(b); }),
                phoneBrowser(function (s, b) { return b.view === "tabs" ? "tab:" + which(b) : "tabs-button"; }, "tabs"));
  }
  var closeTab = both(pcBrowser(function (s, b) { return "tab-close:" + b.active; }),
                      phoneBrowser(function (s, b) { return b.view === "tabs" ? "tab-close:" + b.active : "tabs-button"; }, "tabs"));
  function lastTab(b) { return b.tabs.length - 1; }

  var BROWSER = {
    id: "using-a-browser", group: "internet", device: "either", next: "scam-or-not",
    steps: [
      { learn: "ub.learn_1", scenario: browserDevice(null), tasks: [
        { say: "ub.try_open", done: function (e) { return e.type === "app.open" && e.app === "browser"; }, hint: openBrowser }] },
      { learn: { desktop: "ub.learn_2", phone: "ub.learn_2_phone" }, scenario: browserDevice(IIAB), tasks: [
        { say: "ub.try_wiki", done: function (e) { return e.type === "page.open" && e.url === addr("ub.addr_main"); }, hint: toWiki },
        { say: "ub.try_back", done: function (e) { return e.type === "page.open" && e.from === "back"; }, hint: goBack() }] },
      { learn: { desktop: "ub.learn_3", phone: "ub.learn_3_phone" }, scenario: browserDevice(IIAB), tasks: [
        { say: "ub.try_address", done: function (e) { return e.type === "page.open" && e.from === "address" && e.url === addr("ub.addr_try"); },
          hint: typeAddress("ub.addr_try") }] },
      { learn: { desktop: "ub.learn_4", phone: "ub.learn_4_phone" }, scenario: browserDevice("article"), tasks: [
        { say: { desktop: "ub.try_tab", phone: "ub.try_tab_phone" }, done: function (e) { return e.type === "tab.new" && e.from !== "link" && e.from !== "setup"; }, hint: newTabButton },
        { say: "ub.try_first_tab", done: function (e) { return e.type === "tab.switch" && e.tab === 0; }, hint: switchTab(function () { return 0; }) },
        { say: { desktop: "ub.try_link_tab", phone: "ub.try_link_tab_phone" }, done: function (e) { return e.type === "link.tap" && e.newTab; }, hint: linkInNewTab }] },
      { learn: "ub.learn_5", scenario: browserDevice("main"), tasks: [] }
    ],
    check: [
      { say: "ub.check_open", scenario: browserDevice(null), done: function (e) { return e.type === "app.open" && e.app === "browser"; }, hint: openBrowser },
      { say: "ub.check_wiki", done: function (e) { return e.type === "page.open" && e.url === addr("ub.addr_main"); }, hint: toWiki },
      { say: "ub.check_back", done: function (e) { return e.type === "page.open" && e.from === "back" && e.url === IIAB; },
        hint: goBack(function () { return IIAB; }) },
      { say: "ub.check_address", done: function (e) { return e.type === "page.open" && e.from === "address" && e.url === addr("ub.addr_article"); },
        hint: typeAddress("ub.addr_article") },
      { say: "ub.check_link", done: function (e) { return e.type === "page.open" && e.from === "link" && e.found && host(e.url) === host(addr("ub.addr_article")); },
        hint: both(pcBrowser(function (s, b) { return b.url !== addr("ub.addr_article") ? { target: "address", action: "type", text: w("ub.addr_article"), enter: true } : "link:" + aLink(b); }),
                   phoneBrowser(function (s, b) { return b.url !== addr("ub.addr_article") ? { target: "address", action: "type", text: w("ub.addr_article"), enter: true } : "link:" + aLink(b); })) },
      { say: "ub.check_back_article", done: function (e) { return e.type === "page.open" && e.from === "back" && e.url === addr("ub.addr_article"); },
        hint: goBack(function () { return addr("ub.addr_article"); }) },
      { say: { desktop: "ub.check_new_tab", phone: "ub.check_new_tab_phone" }, done: function (e) { return e.type === "link.tap" && e.newTab; }, hint: linkInNewTab },
      { say: "ub.check_switch", done: function (e, s) { var b = browserOf(s); return e.type === "tab.switch" && b && e.tab === b.tabs.length - 1; },
        hint: switchTab(lastTab) },
      { say: "ub.check_close", done: function (e) { return e.type === "tab.close"; }, hint: closeTab }
    ]
  };

  // ------------------------------------------------------------------ Kinds of phones, and Kinds of computers
  // Questions with pictures (pictures.js) or words to choose from, and a look at the device's About page.

  function pick(say, pics, right, why) {
    return { say: say, ask: { choices: pics.map(function (p) { return { id: p, pic: p }; }), right: right, why: why } };
  }
  function choose(say, ids, right, why) {
    return { say: say, ask: { choices: ids.map(function (id) { return { id: id, label: "kind.a_" + id }; }), right: right, why: why } };
  }
  function homePhone(t) { return firstSteps(t, { locked: false, notifications: [] }); }
  var phoneAbout = {
    say: "kp.try_about", done: function (e) { return e.type === "settings.page" && e.page === "about"; },
    hint: function (s) {
      if (s.app !== "settings" || s.view !== "app") return s.view === "home" || s.view === "drawer" ? "app:settings" : "nav:home";
      if (s.appState && s.appState.page === "about") return null;
      return s.appState && s.appState.page ? "app-back" : "settings:about";
    }
  };

  var KINDS_OF_PHONES = {
    id: "kinds-of-phones", group: "phones", next: "touch-screens",
    steps: [
      { learn: "kp.learn_1", pictures: ["smartphone", "feature", "basic"], scenario: homePhone, tasks: [
        pick("kp.try_smartphone", ["feature", "smartphone", "basic"], "smartphone", "kp.why_smartphone")] },
      { learn: "kp.learn_2", scenario: homePhone, tasks: [
        choose("kp.try_codes", ["only_smartphones", "every_phone", "only_basic"], "every_phone", "kp.why_codes")] },
      { learn: "kp.learn_3", pictures: ["tablet", "smartphone"], scenario: homePhone, tasks: [
        pick("kp.try_tablet", ["smartphone", "feature", "tablet"], "tablet", "kp.why_tablet"),
        choose("kp.try_tablet_unit", ["yes_most", "no_none"], "yes_most", "kp.why_tablet_unit")] },
      { learn: "kp.learn_4", scenario: homePhone, tasks: [
        phoneAbout,
        choose("kp.try_system", ["android", "ios", "kaios"], "android", "kp.why_system")] }
    ],
    check: [
      pick("kp.check_basic", ["smartphone", "basic", "tablet"], "basic", "kp.why_basic"),
      pick("kp.check_feature", ["basic", "smartphone", "feature"], "feature", "kp.why_feature"),
      pick("kp.check_tablet", ["tablet", "feature", "smartphone"], "tablet", "kp.why_tablet"),
      choose("kp.check_sms", ["only_smartphones", "only_feature", "every_phone"], "every_phone", "kp.why_sms"),
      choose("kp.check_no_sim", ["calls_codes", "apps_wifi"], "apps_wifi", "kp.why_no_sim"),
      { say: "kp.check_about", scenario: homePhone, done: phoneAbout.done, hint: phoneAbout.hint },
      choose("kp.check_system", ["kaios", "android", "ios"], "android", "kp.why_system"),
      choose("kp.check_maker", ["android", "own_system"], "android", "kp.why_maker")
    ]
  };

  var pcAbout = {
    say: "kc.try_about", done: function (e) { return e.type === "settings.page" && e.page === "about"; },
    hint: function (s) {
      var set = win(s, "settings");
      if (!set) return s.menu ? "menu-app:settings" : { target: "icon:settings", action: "double" };
      if (set.min || s.focus !== "settings") return "task:settings";
      return "settings:about";
    }
  };

  var KINDS_OF_COMPUTERS = {
    id: "kinds-of-computers", group: "computers", device: "desktop", next: "mouse-and-touchpad",
    steps: [
      { learn: "kc.learn_1", pictures: ["desktop", "allinone"], scenario: computer, tasks: [
        pick("kc.try_desktop", ["laptop", "desktop", "server"], "desktop", "kc.why_desktop")] },
      { learn: "kc.learn_2", pictures: ["laptop"], scenario: computer, tasks: [
        pick("kc.try_laptop", ["allinone", "minipc", "laptop"], "laptop", "kc.why_laptop")] },
      { learn: "kc.learn_3", pictures: ["minipc", "server"], scenario: computer, tasks: [
        pick("kc.try_minipc", ["minipc", "desktop", "tablet"], "minipc", "kc.why_minipc"),
        choose("kc.try_server", ["laptop", "server", "tablet"], "server", "kc.why_server")] },
      { learn: "kc.learn_4", scenario: computer, tasks: [
        pcAbout,
        choose("kc.try_system", ["windows", "linux", "macos"], "linux", "kc.why_system")] }
    ],
    check: [
      pick("kc.check_laptop", ["laptop", "tablet", "desktop"], "laptop", "kc.why_laptop"),
      pick("kc.check_allinone", ["desktop", "allinone", "laptop"], "allinone", "kc.why_allinone"),
      pick("kc.check_minipc", ["server", "smartphone", "minipc"], "minipc", "kc.why_minipc"),
      pick("kc.check_server", ["desktop", "server", "minipc"], "server", "kc.why_server_pic"),
      choose("kc.check_battery", ["desktop", "laptop", "server"], "laptop", "kc.why_battery"),
      choose("kc.check_serves", ["minipc_only", "server", "laptop"], "server", "kc.why_server"),
      { say: "kc.check_about", scenario: computer, done: pcAbout.done, hint: pcAbout.hint },
      choose("kc.check_system", ["macos", "windows", "linux"], "linux", "kc.why_system"),
      choose("kc.check_pi", ["windows", "linux", "macos"], "linux", "kc.why_pi")
    ]
  };

  window.DS_LESSONS = [KINDS_OF_PHONES, FIRST_STEPS, KINDS_OF_COMPUTERS, COMPUTER_FIRST_STEPS, FILES, BROWSER, SCAM];
})();
