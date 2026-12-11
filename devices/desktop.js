/*
  Edugame Devices: a pretend computer (a desktop or a laptop) for lessons.

    var pc = EdugameDevices.desktop(element, { t: words, scenario: {...}, web: {...} });   // web: devices/web.js
    pc.on(function (event, state) { ... });       // everything that happens
    pc.highlight(function (state) { return "menu-button"; });     // "Show me": a ring round what to use
    pc.reset(scenario);

  It looks like computers in general, not one maker's: desktop icons, a taskbar along the bottom with the app menu
  at its left, and windows with minimise, maximise, and close at the top right. It works with a mouse, a touchpad
  (any way of clicking), a keyboard, and touch (double tap opens, touch and hold is a right-click). Files and
  folders are pretend ones, kept in the scenario. Apps plug in with EdugameDevices.registerDesktopApp (see
  apps/desktop-*.js). Plain JavaScript for old computers: no libraries. Words come from opts.t, keys "devices.*".
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var h = D.h;
  var APPS = D.desktopApps = D.desktopApps || {};
  D.registerDesktopApp = function (app) { APPS[app.id] = app; };

  function copy(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }
  var HOLD = 550;

  var DEFAULTS = {
    time: "10:30",
    icons: ["files", "notes", "settings", "bin"],
    settings: { background: "blue", dark: false },
    files: { Documents: {}, Pictures: {}, Downloads: {} },
    bin: []
  };
  var BACKGROUNDS = { blue: "#1d4e74", green: "#1f5b3a", sunset: "#7a3b1d" };

  /**
    Taps, double-clicks, and right-clicks on one thing, whatever does them: a mouse, a touchpad, a keyboard (Enter
    opens, the menu key or Shift+F10 is a right-click), or a finger (double tap opens, touch and hold is a
    right-click). Shared with the apps: EdugameDevices.bindItem(el, { select, open, menu }).
  */
  function bindItem(el, on) {
    var hold = null, held = false, lastTap = 0;
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "touch" || !on.menu) return;
      held = false;
      hold = setTimeout(function () { hold = null; held = true; on.menu(e.clientX, e.clientY, e); }, HOLD);
    });
    function cancel() { if (hold !== null) { clearTimeout(hold); hold = null; } }
    el.addEventListener("pointerup", cancel);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") cancel(); });
    el.addEventListener("click", function (e) {
      e.stopPropagation();
      if (held) { held = false; return; }
      if (on.select) on.select(e);
      if (e.pointerType === "touch" || el.getAttribute("data-touched")) {
        var now = Date.now();
        if (now - lastTap < 450 && on.open) { lastTap = 0; on.open(e); return; }
        lastTap = now;
      }
    });
    el.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") el.setAttribute("data-touched", "1"); });
    el.addEventListener("dblclick", function (e) { e.stopPropagation(); e.preventDefault(); if (on.open && !el.getAttribute("data-touched")) on.open(e); });
    el.addEventListener("contextmenu", function (e) {
      e.preventDefault(); e.stopPropagation();
      cancel();
      if (held) return;            // a touch screen sends this after touch and hold too
      if (on.menu) on.menu(e.clientX, e.clientY, e);
    });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && on.open) { e.preventDefault(); on.open(e); }
      else if ((e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) && on.menu) {
        e.preventDefault();
        var r = el.getBoundingClientRect();
        on.menu(r.left + r.width / 2, r.top + r.height / 2);
      }
    });
  }
  D.bindItem = bindItem;

  // ------------------------------------------------------------------ the pretend files

  /** Files and folders: { "Documents": { "Price list": { type: "text", text: "..." }, "Shop": {} } }. */
  function FileSystem(tree, bin, emit) {
    var fs = this;
    function isFolder(n) { return n && !n.type; }
    function parts(path) { return String(path || "").split("/").filter(function (p) { return p !== ""; }); }
    function node(path) {
      var n = tree;
      var ps = parts(path);
      for (var i = 0; i < ps.length; i++) {
        if (!isFolder(n) || !Object.prototype.hasOwnProperty.call(n, ps[i])) return null;
        n = n[ps[i]];
      }
      return n;
    }
    function parent(path) { var ps = parts(path); ps.pop(); return ps.join("/"); }
    function base(path) { var ps = parts(path); return ps[ps.length - 1] || ""; }
    function join(folder, name) { return folder ? folder + "/" + name : name; }
    function clash(folder, name, except) {
      var f = node(folder);
      return Object.keys(f).some(function (k) { return k.toLowerCase() === name.toLowerCase() && k !== except; });
    }
    function free(folder, name) {
      if (!clash(folder, name)) return name;
      for (var i = 2; ; i++) if (!clash(folder, name + " " + i)) return name + " " + i;
    }
    fs.get = node;
    fs.isFolder = function (path) { return isFolder(node(path)); };
    fs.exists = function (path) { return node(path) !== null; };
    fs.parent = parent;
    fs.base = base;
    fs.join = join;
    fs.find = function (folder, name) {          // the real name of an item, matched without capitals
      var f = node(folder);
      if (!isFolder(f)) return null;
      var k = Object.keys(f).filter(function (x) { return x.toLowerCase() === String(name).toLowerCase(); })[0];
      return k === undefined ? null : join(folder, k);
    };
    /** What's in a folder: [{ name, path, type }] (type "folder", "text", "image" or "doc"), folders first. */
    fs.list = function (path) {
      var f = node(path);
      if (!isFolder(f)) return [];
      return Object.keys(f).map(function (k) { return { name: k, path: join(path, k), type: f[k].type || "folder" }; })
        .sort(function (a, b) {
          if ((a.type === "folder") !== (b.type === "folder")) return a.type === "folder" ? -1 : 1;
          return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;
        });
    };
    /** A good name, or the word key saying what's wrong with it. */
    fs.badName = function (folder, name, except) {
      name = String(name).trim();
      if (!name) return "devices.files.name_empty";
      if (/[\/\\:*?"<>|]/.test(name)) return "devices.files.name_chars";
      if (clash(folder, name, except)) return "devices.files.name_taken";
      return null;
    };
    fs.newFolder = function (folder, name) {
      var n = free(folder, name);
      node(folder)[n] = {};
      emit("folder.create", { path: join(folder, n) });
      return join(folder, n);
    };
    fs.write = function (folder, name, text) {
      var f = node(folder), existing = fs.find(folder, name);
      var n = existing ? base(existing) : name.trim();
      f[n] = { type: "text", text: text };
      emit("file.save", { path: join(folder, n), created: !existing });
      return join(folder, n);
    };
    fs.rename = function (path, name) {
      name = String(name).trim();
      var folder = parent(path), old = base(path);
      if (name === old) return null;
      var bad = fs.badName(folder, name, old);
      if (bad) return bad;
      var f = node(folder);
      var keep = {};
      Object.keys(f).forEach(function (k) { keep[k === old ? name : k] = f[k]; delete f[k]; });
      Object.keys(keep).forEach(function (k) { f[k] = keep[k]; });
      emit("file.rename", { from: path, to: join(folder, name), name: name });
      return null;
    };
    fs.move = function (path, to) {
      var name = base(path);
      if (parent(path) === to) return null;
      if (to === path || to.indexOf(path + "/") === 0) return "devices.files.into_itself";
      if (!isFolder(node(to))) return "devices.files.not_folder";
      if (clash(to, name)) return "devices.files.name_taken";
      node(to)[name] = node(path);
      delete node(parent(path))[name];
      emit("file.move", { from: path, to: join(to, name) });
      return null;
    };
    fs.copy = function (path, to) {
      var name = free(to, fs.base(path));
      if (to === path || to.indexOf(path + "/") === 0) return "devices.files.into_itself";
      node(to)[name] = copy(node(path));
      emit("file.copy", { from: path, to: join(to, name) });
      return null;
    };
    fs.remove = function (path) {
      var n = node(path);
      bin.push({ name: base(path), from: parent(path), item: n });
      delete node(parent(path))[base(path)];
      emit("file.delete", { path: path });
    };
    fs.bin = function () { return bin.map(function (b, i) { return { name: b.name, from: b.from, index: i, type: b.item.type || "folder" }; }); };
    fs.restore = function (index) {
      var b = bin[index];
      if (!b) return null;
      if (!node(b.from)) fs.makePath(b.from);
      var name = free(b.from, b.name);
      node(b.from)[name] = b.item;
      bin.splice(index, 1);
      emit("file.restore", { path: join(b.from, name) });
      return null;
    };
    fs.forget = function (index) { var b = bin.splice(index, 1)[0]; if (b) emit("bin.delete", { name: b.name }); };
    fs.emptyBin = function () { var n = bin.length; bin.splice(0, bin.length); emit("bin.empty", { count: n }); };
    fs.makePath = function (path) {
      var n = tree;
      parts(path).forEach(function (p) { if (!isFolder(n[p])) n[p] = {}; n = n[p]; });
    };
    fs.tree = function () { return copy(tree); };
  }

  // ------------------------------------------------------------------ the desktop

  D.desktop = function (container, opts) {
    opts = opts || {};
    var t = opts.t || function (k) { return k; };
    var listeners = [], hint = null;
    var sc, st, fs, wins, menuEl, dialogEl;

    var root = h("div", { "class": "egd-pc", role: "group" });
    var area = h("div", { "class": "egd-pc-area", "data-target": "desktop" });
    var icons = h("div", { "class": "egd-pc-icons", role: "list" });
    var layer = h("div", { "class": "egd-pc-windows" });
    var bar = h("div", { "class": "egd-pc-taskbar", role: "toolbar" });
    var live = h("div", { "class": "egd-sr", "aria-live": "polite" });
    area.appendChild(icons);
    area.appendChild(layer);
    root.appendChild(area);
    root.appendChild(bar);
    root.appendChild(live);
    container.appendChild(root);

    function emit(type, detail) {
      var e = detail || {};
      e.type = type;
      var s = state();
      listeners.slice().forEach(function (fn) { fn(e, s); });
      glow();
    }
    function say(text) { live.textContent = ""; setTimeout(function () { live.textContent = text; }, 30); }

    function focused() { return wins.filter(function (w) { return w.id === st.focus && !w.min; })[0] || null; }
    function win(id) { return wins.filter(function (w) { return w.id === id; })[0] || null; }

    function state() {
      var f = focused();
      return {
        menu: !!st.menu, contextMenu: menuEl ? menuEl.getAttribute("data-for") : null, dialog: !!dialogEl,
        selected: st.selected, focus: f ? f.id : null, settings: copy(st.settings),
        windows: wins.map(function (w) { return { app: w.id, min: w.min, max: w.max, x: w.x, y: w.y }; }),
        apps: wins.reduce(function (o, w) { o[w.id] = w.inst.state ? w.inst.state() : {}; return o; }, {}),
        files: fs.tree(), bin: fs.bin()
      };
    }

    // ---------------------------------------------------------------- drawing

    function appName(id) { return APPS[id] ? t(APPS[id].name) : id; }

    function render() {
      root.setAttribute("aria-label", t("devices.pc.name"));
      if (st.settings.dark) root.setAttribute("data-dark", ""); else root.removeAttribute("data-dark");
      area.style.backgroundColor = BACKGROUNDS[st.settings.background] || BACKGROUNDS.blue;
      renderIcons();
      renderWindows();
      renderBar();
      glow();
    }

    function renderIcons() {
      icons.innerHTML = "";
      icons.setAttribute("aria-label", t("devices.pc.desktop"));
      sc.icons.forEach(function (id) {
        if (!APPS[id]) return;
        var b = h("button", { type: "button", "class": "egd-pc-icon" + (st.selected === id ? " egd-selected" : ""), role: "listitem",
          "data-target": "icon:" + id, "aria-pressed": st.selected === id ? "true" : "false" },
          [h("span", { "class": "egd-pc-icon-img", style: "background:" + APPS[id].color, html: D.icon(APPS[id].icon) }),
           h("span", { "class": "egd-pc-icon-name", text: appName(id) })]);
        bindItem(b, {
          select: function () { st.selected = id; markIcons(); emit("icon.select", { app: id }); },
          open: function () { openApp(id, null, "desktop"); },
          menu: function (x, y) {
            st.selected = id; markIcons();
            showMenu(x, y, "icon:" + id, [{ label: t("devices.pc.open"), target: "ctx:open", run: function () { openApp(id, null, "desktop"); } }]);
          }
        });
        icons.appendChild(b);
      });
    }

    // Selection changes in place: a double-click's second click must land on the same button.
    function markIcons() {
      Array.prototype.forEach.call(icons.children, function (b) {
        var on = b.getAttribute("data-target") === "icon:" + st.selected;
        b.classList.toggle("egd-selected", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    function renderWindows() {
      var aw = area.clientWidth, ah = area.clientHeight;
      wins.forEach(function (w) {
        if (!w.el) makeWindow(w);
        if (w.unsized && aw > 0) { fit(w, aw, ah); w.unsized = false; }
        var el = w.el;
        el.hidden = w.min;
        el.className = "egd-pc-win" + (w.max ? " egd-max" : "") + (w.id === st.focus ? " egd-focused" : "");
        el.style.zIndex = String(w.z);
        if (!w.max) {
          el.style.left = w.x + "px"; el.style.top = w.y + "px";
          el.style.width = w.w + "px"; el.style.height = w.h + "px";
        }
        el.querySelector(".egd-pc-title-text").textContent = w.inst.title ? w.inst.title() : appName(w.id);
        var mx = el.querySelector("[data-role=max]");
        mx.innerHTML = D.icon(w.max ? "restore" : "maximise");
        mx.setAttribute("aria-label", t(w.max ? "devices.pc.restore" : "devices.pc.maximise"));
        mx.setAttribute("data-target", "win:" + w.id + ":" + (w.max ? "restore" : "max"));
        el.querySelector("[data-role=min]").setAttribute("aria-label", t("devices.pc.minimise"));
        el.querySelector("[data-role=close]").setAttribute("aria-label", t("devices.pc.close"));
        el.setAttribute("aria-label", appName(w.id));
      });
    }

    function makeWindow(w) {
      var title = h("div", { "class": "egd-pc-title", "data-target": "win:" + w.id + ":title" }, [
        h("span", { "class": "egd-pc-title-icon", style: "color:" + APPS[w.id].color, html: D.icon(APPS[w.id].icon) }),
        h("span", { "class": "egd-pc-title-text" }),
        h("button", { type: "button", "class": "egd-pc-wbtn", "data-role": "min", "data-target": "win:" + w.id + ":min", html: D.icon("minimise"),
          onclick: function (e) { e.stopPropagation(); minimise(w.id, "button"); } }),
        h("button", { type: "button", "class": "egd-pc-wbtn", "data-role": "max", html: D.icon("maximise"),
          onclick: function (e) { e.stopPropagation(); toggleMax(w.id, "button"); } }),
        h("button", { type: "button", "class": "egd-pc-wbtn egd-pc-close", "data-role": "close", "data-target": "win:" + w.id + ":close", html: D.icon("close"),
          onclick: function (e) { e.stopPropagation(); closeApp(w.id); } })
      ]);
      var body = h("div", { "class": "egd-pc-body" }, [w.inst.el]);
      w.el = h("section", { "class": "egd-pc-win", role: "dialog", "data-win": w.id }, [title, body]);
      w.el.addEventListener("pointerdown", function () { if (st.focus !== w.id) focus(w.id, "click"); }, true);
      title.addEventListener("dblclick", function (e) { if (!e.target.closest("button")) toggleMax(w.id, "title"); });
      dragTitle(w, title);
      layer.appendChild(w.el);
    }

    // Moving a window by its title bar. The title bar always stays on the desktop, so it can be found again.
    function dragTitle(w, title) {
      title.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 || e.target.closest("button") || w.max) return;
        var x0 = e.clientX, y0 = e.clientY, left = w.x, top = w.y, moved = false;
        try { title.setPointerCapture(e.pointerId); } catch (err) { /* gone */ }
        function move(ev) {
          var dx = ev.clientX - x0, dy = ev.clientY - y0;
          if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
          moved = true;
          var a = area.getBoundingClientRect();
          w.x = Math.round(Math.min(Math.max(left + dx, 80 - w.w), a.width - 80));
          w.y = Math.round(Math.min(Math.max(top + dy, 0), a.height - 32));
          w.el.style.left = w.x + "px";
          w.el.style.top = w.y + "px";
        }
        function up() {
          title.removeEventListener("pointermove", move);
          title.removeEventListener("pointerup", up);
          title.removeEventListener("pointercancel", up);
          if (moved) emit("window.move", { app: w.id, dx: w.x - left, dy: w.y - top });
        }
        title.addEventListener("pointermove", move);
        title.addEventListener("pointerup", up);
        title.addEventListener("pointercancel", up);
      });
    }

    function renderBar() {
      bar.innerHTML = "";
      bar.setAttribute("aria-label", t("devices.pc.taskbar"));
      var start = h("button", { type: "button", "class": "egd-pc-start" + (st.menu ? " egd-on" : ""), "data-target": "menu-button",
        "aria-label": t("devices.pc.app_menu"), "aria-expanded": st.menu ? "true" : "false", html: D.icon("apps"),
        onclick: function (e) { e.stopPropagation(); if (st.menu) closeAppMenu(); else openAppMenu(); } });
      bar.appendChild(start);
      var tasks = h("div", { "class": "egd-pc-tasks" });
      wins.forEach(function (w) {
        var on = w.id === st.focus && !w.min;
        tasks.appendChild(h("button", { type: "button", "class": "egd-pc-task" + (on ? " egd-on" : "") + (w.min ? " egd-min" : ""),
          "data-target": "task:" + w.id, "aria-pressed": on ? "true" : "false", onclick: function (e) { e.stopPropagation(); taskClick(w.id); } },
          [h("span", { "class": "egd-pc-task-icon", style: "color:" + APPS[w.id].color, html: D.icon(APPS[w.id].icon) }),
           h("span", { "class": "egd-pc-task-name", text: appName(w.id) })]));
      });
      bar.appendChild(tasks);
      bar.appendChild(h("span", { "class": "egd-pc-clock", text: sc.time }));
      if (st.menu) {
        var list = appMenu();
        bar.appendChild(list);
        if (root.contains(document.activeElement) || document.activeElement === document.body) { var f = list.querySelector("button"); if (f) f.focus(); }
      }
    }

    function appMenu() {
      var ids = Object.keys(APPS).filter(function (id) { return APPS[id].menu !== false && (!sc.only || sc.only.indexOf(id) >= 0); });
      ids.sort(function (a, b) { return appName(a).localeCompare(appName(b)); });
      var list = h("div", { "class": "egd-pc-menu", role: "menu", "aria-label": t("devices.pc.app_menu") },
        [h("p", { "class": "egd-pc-menu-title", text: t("devices.pc.all_apps") })]);
      ids.forEach(function (id) {
        list.appendChild(h("button", { type: "button", role: "menuitem", "class": "egd-pc-menu-app", "data-target": "menu-app:" + id,
          onclick: function (e) { e.stopPropagation(); closeAppMenu(true); openApp(id, null, "menu"); } },
          [h("span", { "class": "egd-pc-menu-icon", style: "background:" + APPS[id].color, html: D.icon(APPS[id].icon) }),
           h("span", { text: appName(id) })]));
      });
      list.addEventListener("click", function (e) { e.stopPropagation(); });
      list.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeAppMenu(); bar.querySelector(".egd-pc-start").focus(); } });
      return list;
    }

    // ---------------------------------------------------------------- windows and apps

    function context(id) {
      return {
        t: t, h: h, icon: D.icon, bindItem: bindItem, fs: fs, web: opts.web || null,
        data: sc[id] || {},
        settings: function () { return copy(st.settings); },
        set: set,
        emit: function (type, detail) { detail = detail || {}; detail.app = id; emit(type, detail); },
        render: function () { renderWindows(); renderBar(); glow(); },
        open: openApp,
        menu: showMenu,
        dialog: showDialog,
        say: say,
        scenario: sc,
        closeMe: function () { closeApp(id); }
      };
    }

    function openApp(id, args, from) {
      if (!APPS[id]) return;
      if (APPS[id].opens) { openApp(APPS[id].opens.app, APPS[id].opens.args, from); return; }   // the Bin opens Files
      closeMenus();
      var w = win(id);
      if (w) {
        w.min = false;
        if (args && w.inst.show) w.inst.show(args);
      } else {
        w = { id: id, min: false, max: false, z: 0, el: null, n: wins.length };
        if (area.clientWidth > 0) fit(w, area.clientWidth, area.clientHeight); else w.unsized = true;
        w.inst = APPS[id].open(context(id), args);
        wins.push(w);
      }
      w.z = ++st.z;
      st.focus = id;
      st.selected = null;
      render();
      emit("app.open", { app: id, from: from || "setup" });
    }
    // A new window's size and place: as big as the app likes, if there's room, a little below and right of the last.
    function fit(w, aw, ah) {
      w.w = Math.min(APPS[w.id].width || 560, Math.max(260, aw - 40));
      w.h = Math.min(APPS[w.id].height || 360, Math.max(200, ah - 30));
      w.x = Math.max(0, Math.min(40 + w.n * 36 + (sc.icons.length ? 90 : 0), aw - w.w));
      w.y = Math.max(0, Math.min(20 + w.n * 30, ah - w.h));
    }

    function focus(id, from) {
      var w = win(id);
      if (!w) return;
      w.min = false;
      w.z = ++st.z;
      st.focus = id;
      renderWindows(); renderBar(); glow();
      emit("window.focus", { app: id, from: from });
    }
    function topWindow() {
      var open = wins.filter(function (w) { return !w.min; }).sort(function (a, b) { return b.z - a.z; });
      return open[0] ? open[0].id : null;
    }
    function minimise(id, from) {
      var w = win(id);
      if (!w) return;
      w.min = true;
      if (st.focus === id) st.focus = topWindow();
      renderWindows(); renderBar();
      emit("window.min", { app: id, from: from });
    }
    function toggleMax(id, from) {
      var w = win(id);
      if (!w) return;
      w.max = !w.max;
      focus(id, "max");
      emit(w.max ? "window.max" : "window.restore", { app: id, from: from });
    }
    function closeApp(id) {
      var w = win(id);
      if (!w) return;
      if (w.inst.close && w.inst.close() === false) return;      // the app asked first (unsaved work)
      if (w.el && w.el.parentNode) w.el.parentNode.removeChild(w.el);
      wins = wins.filter(function (x) { return x !== w; });
      if (st.focus === id) st.focus = topWindow();
      renderWindows(); renderBar();
      emit("window.close", { app: id });
    }
    function taskClick(id) {
      var w = win(id);
      if (!w) return;
      if (!w.min && st.focus === id) minimise(id, "taskbar");
      else focus(id, "taskbar");
    }

    function openAppMenu() { closeMenus(); st.menu = true; renderBar(); glow(); emit("menu.open"); }
    function closeAppMenu(quiet) { if (!st.menu) return; st.menu = false; renderBar(); glow(); if (!quiet) emit("menu.close"); }

    /** Settings: set("background", "green"), set("dark", true). */
    function set(key, value) {
      if (st.settings[key] === value) return;
      st.settings[key] = value;
      wins.forEach(function (w) { if (w.inst.redraw) w.inst.redraw(); });
      render();
      emit("setting.change", { key: key, value: value });
    }

    // ---------------------------------------------------------------- right-click menus and dialogs

    /** A right-click menu at (x, y): items [{ label, target, run, disabled }]. "for" says what it's for. */
    function showMenu(x, y, forWhat, items) {
      closeMenus(true);
      menuEl = h("div", { "class": "egd-pc-ctx", role: "menu", "data-for": forWhat });
      items.forEach(function (it) {
        if (it === "-") { menuEl.appendChild(h("hr")); return; }
        menuEl.appendChild(h("button", { type: "button", role: "menuitem", "data-target": it.target, disabled: !!it.disabled, text: it.label,
          onclick: function (e) { e.stopPropagation(); closeMenus(true); it.run(); } }));
      });
      menuEl.addEventListener("keydown", function (e) {
        var bs = Array.prototype.slice.call(menuEl.querySelectorAll("button:not([disabled])")), i = bs.indexOf(document.activeElement);
        if (e.key === "ArrowDown") { e.preventDefault(); bs[(i + 1) % bs.length].focus(); }
        if (e.key === "ArrowUp") { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
        if (e.key === "Escape") { e.preventDefault(); closeMenus(); }
      });
      menuEl.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      menuEl.addEventListener("click", function (e) { e.stopPropagation(); });
      root.appendChild(menuEl);
      var r = root.getBoundingClientRect();
      var left = Math.min(x - r.left, r.width - menuEl.offsetWidth - 4), top = Math.min(y - r.top, r.height - menuEl.offsetHeight - 4);
      menuEl.style.left = Math.max(2, left) + "px";
      menuEl.style.top = Math.max(2, top) + "px";
      emit("menu.context", { for: forWhat });
      var first = menuEl.querySelector("button:not([disabled])");
      if (first && root.contains(document.activeElement)) first.focus();
    }
    function closeMenus(quiet) {
      var had = !!menuEl;
      if (menuEl && menuEl.parentNode) menuEl.parentNode.removeChild(menuEl);
      menuEl = null;
      if (st && st.menu) closeAppMenu(true);
      if (had && !quiet) glow();
    }

    /**
      A dialog over the desktop: { text, field: { label, value, target }, buttons: [{ label, target, run(value), main }] }.
      Enter presses the main button; Escape the first.
    */
    function showDialog(d) {
      closeDialog();
      var input = null;
      var kids = [h("p", { "class": "egd-pc-dialog-text", text: d.text, tabindex: "-1" })];
      if (d.field) {
        input = h("input", { type: "text", "class": "egd-pc-input", "data-target": d.field.target, value: d.field.value || "",
          "aria-label": d.field.label, autocomplete: "off", spellcheck: "false" });
        kids.push(h("label", { "class": "egd-pc-field" }, [h("span", { text: d.field.label }), input]));
        if (d.field.error) kids.push(h("p", { "class": "egd-pc-error", text: d.field.error }));
      }
      var row = h("div", { "class": "egd-pc-dialog-buttons" });
      d.buttons.forEach(function (b) {
        row.appendChild(h("button", { type: "button", "class": b.main ? "egd-main" : "", "data-target": b.target, text: b.label,
          onclick: function () { var v = input ? input.value : null; closeDialog(); if (b.run) b.run(v); } }));
      });
      kids.push(row);
      dialogEl = h("div", { "class": "egd-pc-dialog-wrap" }, [h("div", { "class": "egd-pc-dialog", role: "dialog", "aria-label": d.text }, kids)]);
      dialogEl.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { var m = dialogEl.querySelector(".egd-main"); if (m) { e.preventDefault(); m.click(); } }
        if (e.key === "Escape") { var c = dialogEl.querySelector(".egd-pc-dialog-buttons button"); if (c) { e.preventDefault(); c.click(); } }
      });
      root.appendChild(dialogEl);
      glow();
      emit("dialog.open");
      var f = input || dialogEl.querySelector(".egd-main");        // a dialog comes after a tap or a key
      if (f) { f.focus(); if (input) input.select(); }
    }
    function closeDialog() { if (dialogEl && dialogEl.parentNode) dialogEl.parentNode.removeChild(dialogEl); dialogEl = null; }

    // A click on the desktop itself: nothing chosen, menus closed. A right-click: the desktop's own menu.
    area.addEventListener("click", function (e) {
      if (e.target === area || e.target === icons || e.target === layer) {
        closeMenus();
        if (st.selected) { st.selected = null; markIcons(); }
      }
    });
    bindItem(area, {
      menu: function (x, y, e) {
        if (e && e.target && e.target.closest && e.target.closest(".egd-pc-win, .egd-pc-taskbar, .egd-pc-icon")) return;
        showMenu(x, y, "desktop", [
          { label: t("devices.pc.change_background"), target: "ctx:background", run: function () { openApp("settings", { page: "background" }, "desktop-menu"); } },
          { label: t("devices.pc.open_files"), target: "ctx:files", run: function () { openApp("files", null, "desktop-menu"); } }
        ]);
      }
    });
    root.addEventListener("pointerdown", function (e) {
      if (menuEl && !menuEl.contains(e.target)) closeMenus();
      if (st.menu && !e.target.closest(".egd-pc-menu") && !e.target.closest(".egd-pc-start")) closeAppMenu();
    });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && (menuEl || st.menu)) { closeMenus(); }
    });

    // ---------------------------------------------------------------- "Show me"

    function glow() {
      Array.prototype.forEach.call(root.querySelectorAll(".egd-glow"), function (el) { el.classList.remove("egd-glow"); });
      if (!hint) return;
      var target = typeof hint === "function" ? hint(state()) : hint;
      if (target && typeof target === "object") target = target.target;
      if (!target) return;
      var el = root.querySelector('[data-target="' + String(target).replace(/"/g, '\\"') + '"]');
      if (el) {
        el.classList.add("egd-glow");
        if (el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
      }
    }

    // ---------------------------------------------------------------- the API

    function reset(scenario) {
      if (wins) wins.forEach(function (w) { if (w.el && w.el.parentNode) w.el.parentNode.removeChild(w.el); });
      closeMenus(true);
      closeDialog();
      sc = copy(scenario || {});
      Object.keys(DEFAULTS).forEach(function (k) { if (sc[k] === undefined) sc[k] = copy(DEFAULTS[k]); });
      st = { focus: null, z: 0, menu: false, selected: null, settings: copy(sc.settings) };
      Object.keys(DEFAULTS.settings).forEach(function (k) { if (st.settings[k] === undefined) st.settings[k] = DEFAULTS.settings[k]; });
      wins = [];
      // After any change to the files, every app shows them again, then the change is told.
      fs = new FileSystem(copy(sc.files), copy(sc.bin), function (type, detail) {
        wins.forEach(function (w) { if (w.inst.redraw) w.inst.redraw(); });
        renderWindows();
        emit(type, detail);
      });
      render();
      (sc.open || []).forEach(function (o) {
        openApp(o.app, o.args, "setup");
        if (o.min) minimise(o.app, "setup");
        if (o.max) { win(o.app).max = true; render(); }
      });
      return api;
    }

    var api = {
      el: root,
      on: function (fn) { listeners.push(fn); return api; },
      off: function (fn) { listeners = listeners.filter(function (f) { return f !== fn; }); return api; },
      state: state,
      reset: reset,
      highlight: function (target) { hint = target || null; glow(); return api; },
      refresh: function () { wins.forEach(function (w) { if (w.inst.redraw) w.inst.redraw(); }); render(); return api; },
      open: function (id, args) { openApp(id, args, "setup"); return api; },
      set: set,
      fs: function () { return fs; },
      destroy: function () { listeners = []; if (root.parentNode) root.parentNode.removeChild(root); }
    };
    reset(opts.scenario);
    return api;
  };
})();
