/*
  Edugame Devices: Files, the computer's file manager, and the Bin.
  Places on the left (Home, Documents, Pictures, Downloads, Bin); Back and Up; folders open with a double-click.
  Right-click menus, keys (F2, Delete, Ctrl+X, Ctrl+C, Ctrl+V), and dragging onto a folder or the Bin.
  Open it somewhere with pc.open("files", { place: "Documents" }) ("" is Home, "@bin" the Bin).
  Events (from the pretend files): folder.create, file.rename, file.move, file.copy, file.delete, file.restore,
  bin.delete, bin.empty; and files.open {place}, files.select {path}, files.cut / files.copy {path}.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var BIN = "@bin";
  var PLACES = [["", "home_folder", "devices.files.home"], ["Documents", "file", "devices.files.documents"],
    ["Pictures", "image", "devices.files.pictures"], ["Downloads", "download", "devices.files.downloads"], [BIN, "bin", "devices.app.bin"]];
  var TYPE_ICON = { folder: "folder", text: "file", image: "image", doc: "file" };

  D.registerDesktopApp({ id: "bin", name: "devices.app.bin", icon: "bin", color: "#5f6368", menu: false, opens: { app: "files", args: { place: BIN } } });

  D.registerDesktopApp({
    id: "files", name: "devices.app.files", icon: "folder", color: "#c98a2b", width: 600, height: 380,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, fs = ctx.fs;
      var place = "", history = [], selected = null, renaming = null, clip = null;
      var el = h("div", { "class": "egd-files", tabindex: "-1" });
      var side = h("nav", { "class": "egd-files-side" });
      var tools = h("div", { "class": "egd-files-tools" });
      var main = h("div", { "class": "egd-files-main", role: "list", "data-drop": "", "data-target": "files-main" });
      el.appendChild(tools);
      el.appendChild(h("div", { "class": "egd-files-split" }, [side, main]));

      function placeName(p) {
        for (var i = 0; i < PLACES.length; i++) if (PLACES[i][0] === p) return t(PLACES[i][2]);
        return fs.base(p);
      }
      function pathText() {
        if (place === BIN) return t("devices.app.bin");
        var out = [t("devices.files.home")], acc = "";
        String(place).split("/").filter(Boolean).forEach(function (p) { acc = acc ? acc + "/" + p : p; out.push(placeName(acc)); });
        return out.join(" › ");
      }

      function go(p, quiet) {
        if (p === place) return;
        if (p !== BIN && !fs.isFolder(p) && p !== "") return;
        history.push(place);
        place = p; selected = null; renaming = null;
        draw();
        if (!quiet) ctx.emit("files.open", { place: p });
        ctx.render();
      }
      function back() {
        if (!history.length) return;
        place = history.pop(); selected = null; renaming = null;
        if (place !== BIN && place !== "" && !fs.isFolder(place)) place = "";
        draw(); ctx.render();
        ctx.emit("files.open", { place: place, from: "back" });
      }
      function up() { if (place !== "" && place !== BIN) go(fs.parent(place)); }

      function problem(key, name) {
        ctx.dialog({ text: t(key, { name: name }), buttons: [{ label: t("devices.pc.ok"), target: "dialog:ok", main: true }] });
      }

      // ------------------------------------------------------------ drawing

      function draw() {
        var had = el.contains(document.activeElement);       // keys keep working in Files after it redraws
        tools.innerHTML = "";
        tools.appendChild(h("button", { type: "button", "class": "egd-tool", "data-target": "files-back", "aria-label": t("devices.files.back"),
          disabled: !history.length, html: ctx.icon("arrow_back"), onclick: back }));
        tools.appendChild(h("button", { type: "button", "class": "egd-tool", "data-target": "files-up", "aria-label": t("devices.files.up"),
          disabled: place === "" || place === BIN, html: ctx.icon("up"), onclick: up }));
        tools.appendChild(h("span", { "class": "egd-files-path", "data-target": "files-path", text: pathText() }));
        if (place === BIN) {
          tools.appendChild(h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "files-empty-bin",
            disabled: !fs.bin().length, text: t("devices.files.empty_bin"), onclick: askEmpty }));
        } else {
          tools.appendChild(h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "files-new-folder",
            text: t("devices.files.new_folder_button"), onclick: newFolder }));
        }

        side.innerHTML = "";
        side.setAttribute("aria-label", t("devices.files.places"));
        PLACES.forEach(function (p) {
          side.appendChild(h("button", { type: "button", "class": "egd-place" + (place === p[0] ? " egd-on" : ""), "data-target": "place:" + (p[0] || "Home"),
            "data-drop": p[0], "aria-current": place === p[0] ? "true" : null, onclick: function () { go(p[0]); } },
            [h("span", { html: ctx.icon(p[1]) }), h("span", { text: t(p[2]) })]));
        });

        main.innerHTML = "";
        main.setAttribute("aria-label", pathText());
        main.setAttribute("data-drop", place === BIN ? BIN : place);
        var items = place === BIN ? fs.bin().map(function (b) { return { name: b.name, type: b.type, bin: b.index, from: b.from }; }) : fs.list(place);
        if (!items.length) main.appendChild(h("p", { "class": "egd-files-empty", text: t(place === BIN ? "devices.files.bin_empty" : "devices.files.folder_empty") }));
        items.forEach(function (it) { main.appendChild(item(it)); });
        var input = main.querySelector(".egd-files-rename");
        if (input && el.isConnected) { input.focus(); input.select(); }       // renaming comes after a tap or a key
        else if (had && !el.contains(document.activeElement)) {
          var same = selected !== null && main.querySelector('[data-key="' + String(selected).replace(/"/g, '\\"') + '"]');
          (same || el).focus();
        }
      }

      function item(it) {
        var key = it.bin !== undefined ? "bin:" + it.bin : it.path;
        var kids = [h("span", { "class": "egd-files-icon egd-type-" + it.type, html: ctx.icon(TYPE_ICON[it.type] || "file") })];
        if (renaming === key) {
          var input = h("input", { type: "text", "class": "egd-files-rename", "data-target": "rename", value: it.name,
            "aria-label": t("devices.files.rename_label"), autocomplete: "off", spellcheck: "false" });
          var done = false;
          var finish = function (keep) {
            if (done) return;
            done = true;
            renaming = null;
            if (keep) {
              var bad = fs.rename(it.path, input.value);
              if (bad) { draw(); ctx.render(); problem(bad, input.value.trim()); return; }   // the old name stays
              if (input.value.trim() === it.name) { draw(); ctx.render(); }
            } else { draw(); ctx.render(); }
            focusItem(fs.join(place, input.value.trim()));
          };
          input.addEventListener("keydown", function (e) {
            e.stopPropagation();
            if (e.key === "Enter") { e.preventDefault(); finish(true); }
            if (e.key === "Escape") { e.preventDefault(); finish(false); }
          });
          input.addEventListener("blur", function () { setTimeout(function () { finish(true); }, 0); });
          input.addEventListener("click", function (e) { e.stopPropagation(); });
          input.addEventListener("dblclick", function (e) { e.stopPropagation(); });
          kids.push(input);
          return h("div", { "class": "egd-files-item egd-selected", role: "listitem" }, kids);
        }
        // Home's own folders show their names in the learner's language.
        kids.push(h("span", { "class": "egd-files-name", text: place === "" && it.bin === undefined ? placeName(it.path) : it.name }));
        if (it.bin !== undefined) kids.push(h("span", { "class": "egd-files-from", text: t("devices.files.was_in", { place: placeName(it.from) }) }));
        var b = h("button", { type: "button", "class": "egd-files-item" + (selected === key ? " egd-selected" : "") + (clip && clip.mode === "cut" && clip.path === it.path ? " egd-cut" : ""),
          role: "listitem", "data-target": (it.bin !== undefined ? "bin-item:" : "item:") + it.name, "data-key": key,
          "data-drop": it.type === "folder" && it.bin === undefined ? it.path : null, "aria-pressed": selected === key ? "true" : "false" }, kids);
        ctx.bindItem(b, {
          select: function () { select(key); },
          open: function () { if (it.bin === undefined) openItem(it); },
          menu: function (x, y) { select(key); itemMenu(it, x, y); }
        });
        if (it.bin === undefined) drag(b, it);
        return b;
      }

      function select(key) {
        selected = key;
        Array.prototype.forEach.call(main.querySelectorAll("[data-key]"), function (b) {
          var on = b.getAttribute("data-key") === key;
          b.classList.toggle("egd-selected", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        ctx.emit("files.select", { path: key });
      }
      function focusItem(path) {
        setTimeout(function () {
          var b = main.querySelector('[data-key="' + String(path).replace(/"/g, '\\"') + '"]');
          if (b) { selected = path; b.classList.add("egd-selected"); b.focus(); }
        }, 0);
      }

      // ------------------------------------------------------------ what you can do

      function openItem(it) {
        if (it.type === "folder") { go(it.path); return; }
        if (it.type === "text") { ctx.open("notes", { path: it.path }, "files"); return; }
        if (it.type === "image") { ctx.open("photos", { path: it.path }, "files"); return; }
        problem("devices.files.no_program", it.name);
      }
      function newFolder() {
        if (place === BIN) return;
        var path = fs.newFolder(place, t("devices.files.new_folder"));
        renaming = path; selected = path;
        draw(); ctx.render();
      }
      function rename(it) { renaming = it.path; selected = it.path; draw(); ctx.render(); }
      function toBin(it) { fs.remove(it.path); selected = null; ctx.say(t("devices.files.moved_to_bin", { name: it.name })); }
      function cut(it, mode) {
        clip = { mode: mode, path: it.path };
        ctx.emit(mode === "cut" ? "files.cut" : "files.copy", { path: it.path });
        draw(); ctx.render();
      }
      function paste() {
        if (!clip || place === BIN) return;
        if (!fs.exists(clip.path)) { clip = null; return; }
        var bad = clip.mode === "cut" ? fs.move(clip.path, place) : fs.copy(clip.path, place);
        if (bad) { problem(bad, fs.base(clip.path)); return; }
        if (clip.mode === "cut") clip = null;
        draw(); ctx.render();
      }
      function askEmpty() {
        ctx.dialog({ text: t("devices.files.empty_ask"), buttons: [
          { label: t("devices.pc.cancel"), target: "dialog:cancel" },
          { label: t("devices.files.empty_bin"), target: "dialog:empty", main: true, run: function () { fs.emptyBin(); } }] });
      }

      function itemMenu(it, x, y) {
        if (it.bin !== undefined) {
          ctx.menu(x, y, "bin-item", [
            { label: t("devices.files.restore"), target: "ctx:restore", run: function () { fs.restore(it.bin); } },
            { label: t("devices.files.delete_forever"), target: "ctx:delete-forever", run: function () {
              ctx.dialog({ text: t("devices.files.forever_ask", { name: it.name }), buttons: [
                { label: t("devices.pc.cancel"), target: "dialog:cancel" },
                { label: t("devices.files.delete_forever"), target: "dialog:delete", main: true, run: function () { fs.forget(it.bin); } }] });
            } }]);
          return;
        }
        ctx.menu(x, y, "item", [
          { label: t("devices.pc.open"), target: "ctx:open", run: function () { openItem(it); } },
          "-",
          { label: t("devices.files.cut"), target: "ctx:cut", run: function () { cut(it, "cut"); } },
          { label: t("devices.files.copy"), target: "ctx:copy", run: function () { cut(it, "copy"); } },
          { label: t("devices.files.rename"), target: "ctx:rename", run: function () { rename(it); } },
          "-",
          { label: t("devices.files.to_bin"), target: "ctx:to-bin", run: function () { toBin(it); } }
        ]);
      }
      ctx.bindItem(main, {
        menu: function (x, y, e) {
          if (e && e.target && e.target.closest && e.target.closest(".egd-files-item")) return;
          if (place === BIN) return;
          ctx.menu(x, y, "folder", [
            { label: t("devices.files.new_folder_button"), target: "ctx:new-folder", run: newFolder },
            { label: t("devices.files.paste"), target: "ctx:paste", disabled: !clip, run: paste }
          ]);
        }
      });
      main.addEventListener("click", function (e) { if (e.target === main && selected !== null) select(null); });

      // Keys, as on most computers.
      el.addEventListener("keydown", function (e) {
        if (e.target.tagName === "INPUT") return;
        var it = currentItem();
        var ctrl = e.ctrlKey || e.metaKey, k = (e.key || "").toLowerCase();
        if (e.key === "F2" && it && it.bin === undefined) { e.preventDefault(); rename(it); }
        else if (e.key === "Delete" && it && it.bin === undefined) { e.preventDefault(); toBin(it); }
        else if (ctrl && k === "x" && it && it.bin === undefined) { e.preventDefault(); cut(it, "cut"); }
        else if (ctrl && k === "c" && it && it.bin === undefined) { e.preventDefault(); cut(it, "copy"); }
        else if (ctrl && k === "v") { e.preventDefault(); paste(); }
        else if (e.key === "Backspace" || (e.altKey && e.key === "ArrowLeft")) { e.preventDefault(); back(); }
        else if (e.altKey && e.key === "ArrowUp") { e.preventDefault(); up(); }
      });
      function currentItem() {
        if (selected === null) return null;
        if (String(selected).indexOf("bin:") === 0) { var i = +String(selected).slice(4); return { bin: i }; }
        if (!fs.exists(selected)) return null;
        var n = fs.get(selected);
        return { name: fs.base(selected), path: selected, type: n.type || "folder" };
      }

      // ------------------------------------------------------------ dragging onto a folder, or the Bin

      // The pointer may leave the item before it moves far enough to start, so the window follows it.
      function drag(b, it) {
        b.addEventListener("pointerdown", function (e) {
          if (e.button !== 0 || e.pointerType === "touch") return;
          var x0 = e.clientX, y0 = e.clientY, ghost = null, over = null;
          function move(ev) {
            if (!ghost) {
              if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 8) return;
              ghost = h("div", { "class": "egd-files-ghost" }, [h("span", { html: ctx.icon(TYPE_ICON[it.type] || "file") }), h("span", { text: it.name })]);
              document.body.appendChild(ghost);
            }
            ev.preventDefault();
            ghost.style.left = ev.clientX + 8 + "px";
            ghost.style.top = ev.clientY + 8 + "px";
            var under = document.elementFromPoint(ev.clientX, ev.clientY);
            var drop = under && under.closest ? under.closest("[data-drop]") : null;
            if (drop && (!el.contains(drop) || drop.getAttribute("data-drop") === it.path)) drop = null;
            if (over && over !== drop) over.classList.remove("egd-drop-over");
            over = drop;
            if (over) over.classList.add("egd-drop-over");
          }
          function up(ev) {
            window.removeEventListener("pointermove", move, true);
            window.removeEventListener("pointerup", up, true);
            window.removeEventListener("pointercancel", up, true);
            if (!ghost) return;
            ghost.parentNode.removeChild(ghost);
            if (over) over.classList.remove("egd-drop-over");
            var stop = function (e2) { e2.stopPropagation(); e2.preventDefault(); };
            window.addEventListener("click", stop, true);          // the drop isn't a click
            setTimeout(function () { window.removeEventListener("click", stop, true); }, 0);
            if (!over || ev.type === "pointercancel") return;
            var to = over.getAttribute("data-drop");
            if (to === BIN) { toBin(it); return; }
            if (to === fs.parent(it.path)) return;
            var bad = fs.move(it.path, to);
            if (bad) problem(bad, it.name);
          }
          window.addEventListener("pointermove", move, true);
          window.addEventListener("pointerup", up, true);
          window.addEventListener("pointercancel", up, true);
        });
      }

      function show(a) { if (a && a.place !== undefined) go(a.place, false); }
      if (args && args.place !== undefined) place = args.place;
      draw();
      return {
        el: el, show: show, redraw: draw,
        title: function () { return place === BIN ? t("devices.app.bin") : placeName(place) || t("devices.files.home"); },
        state: function () {
          return { place: place, selected: selected, renaming: renaming, clipboard: clip ? clip.mode : null,
                   items: place === BIN ? fs.bin().map(function (b) { return b.name; }) : fs.list(place).map(function (i) { return i.name; }) };
        }
      };
    }
  });
})();
