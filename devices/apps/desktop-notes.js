/*
  Edugame Devices: the computer's small apps. Notes (write and save text files), Photos (look at a picture),
  Settings (background and dark theme), and games that are only there to find and open.
  Notes: pc.open("notes", { path: "Documents/Price list" }); a new note is saved in Documents. Ctrl+S saves.
  Events: note.save {path}, note.type, and setting.change (from the computer).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  D.registerDesktopApp({
    id: "notes", name: "devices.app.notes", icon: "notes", color: "#3949ab", width: 480, height: 320,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, fs = ctx.fs;
      var path = null, saved = "", typed = false, asking = false;
      var area = h("textarea", { "class": "egd-notes-text", "data-target": "note-text", "aria-label": t("devices.notes.text"), spellcheck: "false" });
      var el = h("div", { "class": "egd-notes-app" }, [
        h("div", { "class": "egd-files-tools" }, [
          h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "notes-new", text: t("devices.notes.new"), onclick: function () { load(null); } }),
          h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "notes-save", text: t("devices.notes.save"), onclick: function () { save(); } })
        ]),
        area
      ]);
      area.addEventListener("input", function () {
        if (!typed) { typed = true; ctx.emit("note.type"); }
        ctx.render();
      });
      area.addEventListener("keydown", function (e) {
        if ((e.ctrlKey || e.metaKey) && (e.key || "").toLowerCase() === "s") { e.preventDefault(); save(); }
      });

      function dirty() { return area.value !== saved; }
      function name() { return path ? fs.base(path) : t("devices.notes.untitled"); }

      function load(p) {
        var n = p ? fs.get(p) : null;
        path = n && n.type === "text" ? p : null;
        saved = path ? n.text || "" : "";
        area.value = saved;
        typed = false;
        ctx.render();
      }

      /** Saves; a new note asks for a name, and goes in Documents. then() runs once it's saved. */
      function save(then) {
        if (path && fs.exists(path)) {
          fs.write(fs.parent(path), fs.base(path), area.value);
          saved = area.value;
          ctx.emit("note.save", { path: path });
          ctx.render();
          if (then) then();
          return;
        }
        ask("", null, then);
      }
      function ask(value, error, then) {
        asking = true;
        ctx.dialog({
          text: t("devices.notes.save_where"),
          field: { label: t("devices.notes.name"), value: value, target: "save-name", error: error ? t(error) : null },
          buttons: [
            { label: t("devices.pc.cancel"), target: "dialog:cancel", run: function () { asking = false; ctx.render(); } },
            { label: t("devices.notes.save"), target: "dialog:save", main: true, run: function (v) {
              asking = false;
              v = String(v || "").trim();
              var bad = fs.badName("Documents", v);
              var existing = fs.find("Documents", v);
              if (bad && !(bad === "devices.files.name_taken" && existing && fs.get(existing).type === "text")) { ask(v, bad, then); return; }
              if (!fs.exists("Documents")) fs.makePath("Documents");
              path = fs.write("Documents", v, area.value);
              saved = area.value;
              ctx.emit("note.save", { path: path });
              ctx.render();
              if (then) then();
            } }
          ]
        });
      }

      load(args && args.path);
      return {
        el: el,
        show: function (a) { if (a && a.path && a.path !== path) load(a.path); },
        title: function () { return (dirty() ? "• " : "") + name() + " – " + t("devices.app.notes"); },
        redraw: function () { if (path && !fs.exists(path)) path = null; },
        // Closing with changes not saved asks first.
        close: function () {
          if (!dirty()) return true;
          ctx.dialog({ text: t("devices.notes.unsaved", { name: name() }), buttons: [
            { label: t("devices.pc.cancel"), target: "dialog:cancel" },
            { label: t("devices.notes.dont_save"), target: "dialog:dont-save", run: function () { saved = area.value; ctx.closeMe(); } },
            { label: t("devices.notes.save"), target: "dialog:save", main: true, run: function () { save(function () { ctx.closeMe(); }); } }] });
          return false;
        },
        state: function () { return { path: path, length: area.value.length, text: area.value, dirty: dirty(), asking: asking }; }
      };
    }
  });

  // A made-up picture for each image file: sky, sun, hills, and a river, in colours from its name.
  function scene(name) {
    var n = 0;
    for (var i = 0; i < name.length; i++) n = (n * 31 + name.charCodeAt(i)) % 997;
    var skies = ["#8fd0ff", "#ffb36b", "#b9e6c9", "#d7c4ff"], hills = ["#2e8b57", "#6b8e23", "#3c7a4f", "#8a6d3b"];
    return '<svg viewBox="0 0 160 100" role="img" aria-hidden="true"><rect width="160" height="100" fill="' + skies[n % 4] + '"/>' +
      '<circle cx="' + (30 + n % 100) + '" cy="25" r="12" fill="#ffd23f"/>' +
      '<path d="M0 70 Q40 ' + (35 + n % 20) + ' 80 65 T160 60 V100 H0z" fill="' + hills[n % 4] + '"/>' +
      '<path d="M0 88 Q60 78 160 90 V100 H0z" fill="#2f86c9"/></svg>';
  }
  D.registerDesktopApp({
    id: "photos", name: "devices.app.photos", icon: "image", color: "#a1421f", width: 420, height: 320,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, path = null;
      var el = h("div", { "class": "egd-photos" });
      function draw() {
        el.innerHTML = "";
        if (!path || !ctx.fs.exists(path)) { el.appendChild(h("p", { "class": "egd-files-empty", text: t("devices.photos.none") })); return; }
        el.appendChild(h("div", { "class": "egd-photo", html: scene(ctx.fs.base(path)) }));
      }
      function show(a) { path = a && a.path ? a.path : path; draw(); }
      show(args);
      return { el: el, show: show, redraw: draw,
        title: function () { return (path ? ctx.fs.base(path) + " – " : "") + t("devices.app.photos"); },
        state: function () { return { path: path }; } };
    }
  });

  var BACKGROUNDS = [["blue", "#1d4e74"], ["green", "#1f5b3a"], ["sunset", "#7a3b1d"]];
  D.registerDesktopApp({
    id: "settings", name: "devices.app.settings", icon: "settings", color: "#4a5568", width: 420, height: 400,
    open: function (ctx) {
      var h = ctx.h, t = ctx.t;
      var el = h("div", { "class": "egd-pc-settings" });
      function draw() {
        var s = ctx.settings();
        el.innerHTML = "";
        el.appendChild(h("h3", { text: t("devices.pc.background") }));
        var row = h("div", { "class": "egd-swatches", role: "radiogroup", "aria-label": t("devices.pc.background") });
        BACKGROUNDS.forEach(function (b) {
          var on = s.background === b[0];
          row.appendChild(h("button", { type: "button", role: "radio", "aria-checked": on ? "true" : "false", "class": "egd-swatch" + (on ? " egd-on" : ""),
            "data-target": "bg:" + b[0], onclick: function () { ctx.set("background", b[0]); } },
            [h("span", { "class": "egd-swatch-colour", style: "background:" + b[1] }), h("span", { text: t("devices.pc.bg_" + b[0]) })]));
        });
        el.appendChild(row);
        el.appendChild(h("h3", { text: t("devices.settings.display") }));
        el.appendChild(h("button", { type: "button", "class": "egd-pc-toggle", role: "switch", "aria-checked": s.dark ? "true" : "false",
          "data-target": "toggle:dark", onclick: function () { ctx.set("dark", !ctx.settings().dark); } },
          [h("span", { text: t("devices.tile.dark") }), h("span", { "class": "egd-switch" + (s.dark ? " egd-on" : ""), "aria-hidden": "true" })]));
        // About this computer: its name, its system, and its memory and storage (scenario.about overrides them).
        el.appendChild(h("button", { type: "button", "class": "egd-pc-toggle egd-pc-about-btn", "aria-expanded": about ? "true" : "false",
          "data-target": "settings:about", onclick: function () { about = !about; if (about) ctx.emit("settings.page", { page: "about" }); draw(); } },
          [h("span", { text: t("devices.pc.about") }), h("span", { "aria-hidden": "true", text: about ? "▴" : "▾" })]));
        if (about) {
          var a = (ctx.scenario && ctx.scenario.about) || {};
          var rows = h("dl", { "class": "egd-pc-about" });
          [["devices.pc.computer_name", a.name || "Faya Desk"], ["devices.settings.system", a.system || "Faya OS 1 (Linux)"],
           ["devices.pc.memory", a.memory || "4 GB"], ["devices.pc.storage", a.storage || "256 GB"]].forEach(function (r) {
            rows.appendChild(h("dt", { text: t(r[0]) }));
            rows.appendChild(h("dd", { text: r[1] }));
          });
          el.appendChild(rows);
        }
      }
      var about = false;
      draw();
      return { el: el, redraw: draw, show: function () { draw(); }, state: function () { return {}; } };
    }
  });

  // Games, there to find in the app menu and open.
  function game(id, icon, color) {
    D.registerDesktopApp({
      id: id, name: "devices.app." + id, icon: icon, color: color, width: 380, height: 240,
      open: function (ctx) {
        var el = ctx.h("div", { "class": "egd-simple-body" }, [
          ctx.h("span", { "class": "egd-simple-icon", style: "color:" + color, html: ctx.icon(icon) }),
          ctx.h("p", { text: ctx.t("devices.phone.app_for_show") })]);
        return { el: el, state: function () { return {}; } };
      }
    });
  }
  game("plenty-heaps", "sprout", "#2e7d32");
  game("bobo-na-mi", "smile", "#b0306a");
})();
