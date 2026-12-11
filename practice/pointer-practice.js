/*
  Pointer practice: a game for learning a mouse or a touchpad. It needs nothing else (not edugame.js), so another
  game can use it too: give it its words through t (keys starting "pp.").

    var round = PointerPractice.start(element, {
      t: words, level: "double", device: "touchpad",
      onProgress: function (p) { ... },   // {done, total, misses, task, said, good}
      onDone: function (r) { ... }        // {done, misses, score}: score is the % done right first time
    });
    round.stop();

  Levels (PointerPractice.LEVELS): point, click, double, right, drag, scroll, middle (an extra:
  the wheel, a three-finger tap, or Ctrl+click), and mixed. The game counts what was done, never how: a tap on a
  touchpad is a click, a double-click is the browser's own (so it's as quick as the computer's setting asks), any
  right-click (button, two-finger tap, Ctrl+click on a Mac) opens the menu, and scrolling either way counts. On a
  touch screen, touch and hold is a right-click and a double tap is a double-click.
*/
(function () {
  "use strict";
  // Makes an element: h("button", {class: "x", onclick: fn}, [children or text]).
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "html") el.innerHTML = v;
      else if (k === "text") el.textContent = v;
      else el.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }

  var LEVELS = [
    { id: "point", kinds: ["point"], count: 8 },
    { id: "click", kinds: ["click"], count: 10 },
    { id: "double", kinds: ["double"], count: 6 },
    { id: "right", kinds: ["right"], count: 5 },
    { id: "drag", kinds: ["drag"], count: 5 },
    { id: "scroll", count: 4 },
    { id: "middle", kinds: ["middle"], count: 6, extra: true },
    { id: "mixed", kinds: ["click", "double", "right", "drag"], count: 12 }
  ];
  var LOOK = { point: "star", click: "balloon", double: "present", right: "box", drag: "fruit", middle: "link" };
  // The things to find while scrolling, and how far down the picture each one is.
  var FIND = [{ id: "fish", at: 0.52 }, { id: "crab", at: 0.93 }, { id: "boat", at: 0.3 }, { id: "bird", at: 0.03 }];
  var DOUBLE_WAIT = 700;    // a lone click on a double-click target counts as one click after this (ms)
  var HOLD = 550;           // touch and hold, on a touch screen (ms)

  // S: an outlined shape (its fill follows); L: an outline only.
  var S = 'stroke="#1b1c1f" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  var L = 'fill="none" ' + S;
  var PICTURES = {
    star: '<path ' + S + ' fill="#ffcc33" d="M32 6l7.6 16.4 17.9 2-13.3 12.2 3.7 17.7L32 45.4 16.1 54.3l3.7-17.7L6.5 24.4l17.9-2z"/>',
    balloon: '<ellipse ' + S + ' fill="#e2483d" cx="32" cy="26" rx="17" ry="21"/><path ' + L + ' d="M32 47l-3 5h6zM32 52c-4 4 4 6 0 10"/>',
    present: '<rect ' + S + ' fill="#2f7de1" x="10" y="26" width="44" height="30"/><rect ' + S + ' fill="#4f95ef" x="7" y="18" width="50" height="10"/>' +
      '<path ' + S + ' fill="#ffcc33" d="M28 18h8v38h-8zM32 18c-6-10-16-8-12-2 2 3 12 2 12 2zm0 0c6-10 16-8 12-2-2 3-12 2-12 2z"/>',
    box: '<path ' + S + ' fill="#c98a4b" d="M8 22l24-10 24 10v28L32 60 8 50z"/><path ' + L + ' d="M8 22l24 10 24-10M32 32v28"/>',
    fruit: '<circle ' + S + ' fill="#f39c12" cx="32" cy="36" r="20"/><path ' + S + ' fill="#2e9e4f" d="M32 16c2-8 10-10 14-8-2 6-8 9-14 8z"/><path ' + L + ' d="M32 16v-6"/>',
    link: '<rect ' + S + ' fill="#eef3ff" x="4" y="14" width="56" height="36" rx="8"/><path ' + L + ' stroke="#0b57d0" d="M27 37l10-10M24 31l-4 4a5 5 0 0 0 7 7l4-4M40 33l4-4a5 5 0 0 0-7-7l-4 4"/>',
    basket: '<path ' + S + ' fill="#b5793a" d="M6 28h52l-6 28H12z"/><path ' + L + ' d="M14 28c2-14 34-14 36 0M18 36l3 16M32 36v16M46 36l-3 16"/>',
    fish: '<path ' + S + ' fill="#2f7de1" d="M10 32c10-12 28-12 38 0-10 12-28 12-38 0zM48 32l10-8v16z"/><circle fill="#1b1c1f" cx="20" cy="30" r="2.5"/>',
    crab: '<ellipse ' + S + ' fill="#e2483d" cx="32" cy="38" rx="16" ry="10"/><path ' + L + ' d="M16 34l-8-8m0 0l-2 6m2-6l6-2M48 34l8-8m0 0l2 6m-2-6l-6-2M20 46l-6 6M44 46l6 6M26 48l-2 8M38 48l2 8"/>',
    boat: '<path ' + S + ' fill="#c98a4b" d="M6 40h52l-8 12H14z"/><path ' + S + ' fill="#f5f5f5" d="M32 8v30H14zM36 14v24h16z"/>',
    bird: '<path ' + S + ' fill="#ffcc33" d="M14 34c0-10 8-16 18-16 6 0 10 4 10 10 0 8-8 16-18 16-6 0-10-4-10-10z"/><path ' + S + ' fill="#f39c12" d="M42 26l10 3-10 3z"/><circle fill="#1b1c1f" cx="36" cy="25" r="2.5"/>'
  };
  function picture(name) { return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + PICTURES[name] + "</svg>"; }

  function pointerPractice(el, opts) {
    var t = opts.t || function (k) { return k; };
    var level = LEVELS.filter(function (l) { return l.id === opts.level; })[0] || LEVELS[0];
    var device = opts.device || "mouse";
    var done = 0, misses = 0, stopped = false, target = null, menu = null, timers = [], lastKind = null;
    var arena = h("div", { "class": "pp pp-" + level.id, role: "application", "aria-roledescription": t("pp.arena") });
    el.innerHTML = "";
    el.appendChild(arena);

    function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
    function report(extra) {
      var p = { done: done, total: level.count, misses: misses, task: taskText(), said: "", good: null };
      Object.keys(extra || {}).forEach(function (k) { p[k] = extra[k]; });
      if (opts.onProgress) opts.onProgress(p);
    }
    function taskText() {
      if (level.id === "scroll") return done < FIND.length ? t("pp.find_" + FIND[done].id) : "";
      if (level.id === "mixed" && target) return t("pp.do_" + target.kind);
      return t("pp.task_" + level.id);
    }
    function miss(said) {
      misses++;
      report({ said: t(said), good: false });
    }
    function hit() {
      done++;
      var old = target;
      target = null;
      closeMenu();
      if (old) {
        old.el.classList.add("pp-hit");
        later(function () { if (old.el.parentNode) old.el.parentNode.removeChild(old.el); }, 250);
      }
      if (done >= level.count) { finish(); return; }
      report({ said: t("pp.good"), good: true });
      later(next, 280);
    }
    function finish() {
      stopped = true;
      report({ said: t("pp.good"), good: true });
      var score = Math.round(done / (done + misses) * 100);
      if (opts.onDone) opts.onDone({ done: done, misses: misses, score: score });
    }

    // ------------------------------------------------------------- targets

    // Where a new target goes: anywhere it fits, away from the basket (and smaller as the level goes on).
    function place(node) {
      var w = arena.clientWidth, ht = arena.clientHeight;
      var size = node.offsetWidth || 64;
      var maxX = Math.max(0, w - size - (hasBasket() ? 110 : 0)), maxY = Math.max(0, ht - size);
      node.style.left = Math.round(Math.random() * maxX) + "px";
      node.style.top = Math.round(Math.random() * maxY) + "px";
    }
    function hasBasket() { return level.kinds && level.kinds.indexOf("drag") >= 0; }

    function next() {
      if (stopped) return;
      // In the mixed level, never the same kind twice running.
      var kinds = level.kinds.length > 1 ? level.kinds.filter(function (k) { return k !== lastKind; }) : level.kinds;
      var kind = kinds[Math.floor(Math.random() * kinds.length)];
      lastKind = kind;
      var look = LOOK[kind];
      var label = t("pp.thing_" + look);
      var kids = [h("span", { "class": "pp-pic", html: picture(look) })];
      if (level.id === "mixed") kids.push(h("span", { "class": "pp-word", text: t("pp.do_" + kind) }));
      var node = h("button", { type: "button", "class": "pp-target pp-" + kind, "data-pp-target": kind,
        "aria-label": level.id === "mixed" ? label + ": " + t("pp.do_" + kind) : label }, kids);
      // smaller as the learner gets going: from 5rem to 3.2rem
      var shrink = level.count > 1 ? done / (level.count - 1) : 0;
      node.style.fontSize = (5 - 1.8 * shrink) + "rem";
      arena.appendChild(node);
      place(node);
      target = { el: node, kind: kind };
      wire(target);
      report();
    }

    function wire(tg) {
      var n = tg.el, kind = tg.kind, single = null, holdTimer = null, lastTap = 0;
      n.addEventListener("pointerenter", function (e) {
        if (kind === "point" && e.pointerType !== "touch" && target === tg) hit();
      });
      n.addEventListener("pointerdown", function (e) {
        if (target !== tg || stopped) return;
        if (e.button === 1) { e.preventDefault(); return; }       // the wheel: no auto-scrolling
        if (e.pointerType === "touch") tg.touch = true;
        if (kind === "point" && e.pointerType === "touch") { hit(); return; }
        if (e.pointerType === "touch" && e.button === 0 && kind !== "drag") {
          holdTimer = later(function () { holdTimer = null; tg.held = true; rightClick(tg); }, HOLD);
        }
        if (kind === "drag" && e.button === 0 && !e.ctrlKey) startDrag(tg, e);
      });
      n.addEventListener("pointerup", function (e) {
        if (holdTimer !== null) { clearTimeout(holdTimer); holdTimer = null; }
        if (target !== tg || stopped) return;
        if (e.button === 1) { e.preventDefault(); if (kind === "middle") hit(); else wrong(kind); }
      });
      n.addEventListener("pointercancel", function () { if (holdTimer !== null) { clearTimeout(holdTimer); holdTimer = null; } });
      n.addEventListener("auxclick", function (e) { if (e.button === 1) e.preventDefault(); });
      n.addEventListener("click", function (e) {
        if (target !== tg || stopped || tg.dragged) return;
        if (tg.held) { tg.held = false; return; }
        if (kind === "middle") {
          if (e.ctrlKey || e.metaKey) hit(); else miss("pp.said_middle");
          return;
        }
        if (kind === "click") { hit(); return; }
        if (kind === "double") {
          // A touch screen's double tap: two taps close together.
          var now = Date.now();
          if (tg.touch) {
            if (now - lastTap < 450) { lastTap = 0; hit(); return; }
            lastTap = now;
          }
          if (single !== null) return;              // the second click of a double-click: dblclick comes next
          single = later(function () {
            single = null;
            if (target === tg) { wiggle(n); miss("pp.said_double"); }
          }, DOUBLE_WAIT);
          return;
        }
        if (kind === "right") { miss("pp.said_right"); return; }
        if (kind === "drag") { miss("pp.said_drag_hold"); return; }
      });
      n.addEventListener("dblclick", function (e) {
        e.preventDefault();
        if (target !== tg || stopped) return;
        if (single !== null) { clearTimeout(single); single = null; }
        if (kind === "double") hit();
      });
      n.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        if (target !== tg || stopped) return;
        if (kind === "middle" && e.ctrlKey) { hit(); return; }   // Ctrl+click on a Mac
        if (holdTimer !== null) { clearTimeout(holdTimer); holdTimer = null; }
        if (kind === "right") { if (!menu) rightClick(tg); return; }
        wrong(kind);
      });
      n.addEventListener("keydown", function (e) {
        if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) { e.preventDefault(); if (kind === "right") rightClick(tg); }
      });
    }

    // Another button than the one asked for.
    function wrong(kind) {
      if (kind === "point") return;
      miss(level.id === "mixed" ? "pp.said_look" : "pp.said_left");
    }
    function wiggle(n) {
      n.classList.remove("pp-wiggle");
      void n.offsetWidth;
      n.classList.add("pp-wiggle");
    }

    // The right-click menu: choose Open.
    function rightClick(tg) {
      if (tg.kind !== "right") { wrong(tg.kind); return; }
      closeMenu();
      var items = [["open", true], ["rename", false], ["delete", false]];
      menu = h("div", { "class": "pp-menu", role: "menu" }, items.map(function (it) {
        return h("button", { type: "button", role: "menuitem", "data-pp-menu": it[0], text: t("pp.menu_" + it[0]),
          onclick: function () { if (it[1]) hit(); else { closeMenu(); miss("pp.said_open"); } } });
      }));
      arena.appendChild(menu);
      var r = tg.el.getBoundingClientRect(), a = arena.getBoundingClientRect();
      var x = Math.min(r.right - a.left - r.width / 3, arena.clientWidth - menu.offsetWidth - 4);
      var y = Math.min(r.top - a.top + r.height / 2, arena.clientHeight - menu.offsetHeight - 4);
      menu.style.left = Math.max(4, x) + "px";
      menu.style.top = Math.max(4, y) + "px";
      report({ said: t("pp.said_menu"), good: null });
      var first = menu.querySelector("button");
      if (first && arena.contains(document.activeElement)) first.focus();
    }
    function closeMenu() { if (menu && menu.parentNode) menu.parentNode.removeChild(menu); menu = null; }
    arena.addEventListener("pointerdown", function (e) {
      if (menu && !menu.contains(e.target)) closeMenu();
    });
    arena.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    arena.addEventListener("click", function (e) {
      // A click on nothing: only a miss when it's the click level (the others are forgiving).
      if (e.target === arena && level.id === "click" && !stopped && e.detail > 0) miss("pp.said_click");
    });

    // ------------------------------------------------------------- dragging into the basket

    var basket = null;
    if (hasBasket()) {
      basket = h("div", { "class": "pp-basket", "aria-label": t("pp.thing_basket"), role: "img", html: picture("basket") });
      arena.appendChild(basket);
    }
    function startDrag(tg, e) {
      var n = tg.el, x0 = e.clientX, y0 = e.clientY, left = n.offsetLeft, top = n.offsetTop, moved = false;
      try { n.setPointerCapture(e.pointerId); } catch (err) { /* gone */ }
      n.classList.add("pp-dragging");
      function move(ev) {
        var dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
        moved = true;
        tg.dragged = true;
        n.style.left = left + dx + "px";
        n.style.top = top + dy + "px";
        basket.classList.toggle("pp-over", inBasket(n));
      }
      function up() {
        n.removeEventListener("pointermove", move);
        n.removeEventListener("pointerup", up);
        n.removeEventListener("pointercancel", up);
        n.classList.remove("pp-dragging");
        basket.classList.remove("pp-over");
        later(function () { tg.dragged = false; }, 0);
        if (!moved || target !== tg) return;
        if (inBasket(n)) { hit(); return; }
        n.style.left = left + "px";
        n.style.top = top + "px";
        miss("pp.said_drag_miss");
      }
      n.addEventListener("pointermove", move);
      n.addEventListener("pointerup", up);
      n.addEventListener("pointercancel", up);
    }
    function inBasket(n) {
      var a = n.getBoundingClientRect(), b = basket.getBoundingClientRect();
      var cx = a.left + a.width / 2, cy = a.top + a.height / 2;
      return cx > b.left && cx < b.right && cy > b.top && cy < b.bottom;
    }

    // ------------------------------------------------------------- scrolling to find things

    function scrollLevel() {
      var box = h("div", { "class": "pp-scroller", tabindex: "0", "aria-label": t("pp.scroller") });
      var picture_ = h("div", { "class": "pp-river" });
      box.appendChild(picture_);
      arena.appendChild(box);
      var things = FIND.map(function (f, i) {
        var n = h("span", { "class": "pp-thing", "data-pp-find": f.id, role: "img", "aria-label": t("pp.thing_" + f.id),
          html: picture(f.id) });
        n.style.top = (f.at * 100) + "%";
        n.style.left = (12 + (i * 23) % 64) + "%";
        picture_.appendChild(n);
        return n;
      });
      function look() {
        if (stopped || done >= FIND.length) return;
        var n = things[done], b = box.getBoundingClientRect(), r = n.getBoundingClientRect();
        if (r.top >= b.top - 2 && r.bottom <= b.bottom + 2) {
          n.classList.add("pp-found");
          done++;
          if (done >= level.count) { finish(); return; }
          report({ said: t("pp.found"), good: true });
        }
      }
      box.addEventListener("scroll", function () { later(look, 120); });
      report();
    }

    if (level.id === "scroll") scrollLevel(); else next();

    return {
      el: arena,
      level: level.id,
      stop: function () { stopped = true; timers.forEach(clearTimeout); closeMenu(); },
      state: function () { return { done: done, total: level.count, misses: misses, kind: target && target.kind }; }
    };
  }

  window.PointerPractice = { start: pointerPractice, LEVELS: LEVELS };
})();
