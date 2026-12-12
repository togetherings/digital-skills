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

  Touch practice is the same game with set: "touch" (PointerPractice.TOUCH_LEVELS, words under "tp."): tap, double
  tap, touch and hold, drag, scroll, swipe (left and right, through pictures), pinch (an extra: zoom in and out with
  two fingers, or Ctrl and the wheel or a touchpad's pinch), and mixed. A mouse works too: press and hold is touch
  and hold, and a right-click opens the menu as well.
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
  var TOUCH_LEVELS = [
    { id: "tap", kinds: ["click"], count: 10 },
    { id: "double-tap", kinds: ["double"], count: 6 },
    { id: "hold", kinds: ["right"], count: 5 },
    { id: "drag", kinds: ["drag"], count: 5 },
    { id: "scroll", count: 4 },
    { id: "swipe", count: 4 },
    { id: "pinch", count: 4, extra: true },
    { id: "mixed", kinds: ["click", "double", "right", "drag"], count: 12 }
  ];
  // Swipe: pictures in a row, and which to find (by place in the row).
  var CARDS = ["star", "balloon", "present", "fruit", "fish", "boat"], SWIPE_FIND = [3, 5, 1, 0];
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
    var touchSet = opts.set === "touch", levels = touchSet ? TOUCH_LEVELS : LEVELS;
    var level = levels.filter(function (l) { return l.id === opts.level; })[0] || levels[0];
    // Touch practice has its own words for what to do (tp.), and shares the rest (pp.).
    function w(key) { return t((touchSet ? "tp." : "pp.") + key); }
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
      if (level.id === "swipe") return done < SWIPE_FIND.length ? t("tp.find_swipe", { thing: t("pp.thing_" + CARDS[SWIPE_FIND[done]]) }) : "";
      if (level.id === "pinch") return w(done % 2 ? "task_pinch_out" : "task_pinch_in");
      if (level.id === "mixed" && target) return w("do_" + target.kind);
      return w("task_" + level.id.replace("-", "_"));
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
      if (level.id === "mixed") kids.push(h("span", { "class": "pp-word", text: w("do_" + kind) }));
      var node = h("button", { type: "button", "class": "pp-target pp-" + kind, "data-pp-target": kind,
        "aria-label": level.id === "mixed" ? label + ": " + w("do_" + kind) : label }, kids);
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
        // Touch and hold: on a touch screen, and in touch practice with a mouse too (press and hold).
        if ((e.pointerType === "touch" || touchSet) && e.button === 0 && kind !== "drag") {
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
            if (target === tg) { wiggle(n); miss(touchSet ? "tp.said_double" : "pp.said_double"); }
          }, DOUBLE_WAIT);
          return;
        }
        if (kind === "right") { miss(touchSet ? "tp.said_hold" : "pp.said_right"); return; }
        if (kind === "drag") { miss(touchSet ? "tp.said_drag_hold" : "pp.said_drag_hold"); return; }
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
      miss(level.id === "mixed" ? "pp.said_look" : touchSet ? "tp.said_no_hold" : "pp.said_left");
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
      report({ said: w("said_menu"), good: null });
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
      if (e.target === arena && (level.id === "click" || level.id === "tap") && !stopped && e.detail > 0) miss(touchSet ? "tp.said_tap" : "pp.said_click");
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
        miss(touchSet ? "tp.said_drag_miss" : "pp.said_drag_miss");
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

    // ------------------------------------------------------------- swiping through pictures

    var swipeAt = 0;
    function swipeLevel() {
      var strip = h("div", { "class": "pp-strip" });
      var box = h("div", { "class": "pp-swiper", tabindex: "0", role: "group", "aria-roledescription": t("tp.swiper") }, [strip]);
      var dots = h("div", { "class": "pp-dots", "aria-hidden": "true" });
      CARDS.forEach(function (c, i) {
        strip.appendChild(h("div", { "class": "pp-card", "data-pp-card": c, role: "img", "aria-label": t("pp.thing_" + c), html: picture(c) }));
        dots.appendChild(h("span"));
      });
      arena.appendChild(box);
      arena.appendChild(dots);
      function show() {
        strip.style.transform = "translateX(" + (-100 * swipeAt) + "%)";
        Array.prototype.forEach.call(dots.children, function (d, i) { d.className = i === swipeAt ? "pp-on" : ""; });
        box.setAttribute("aria-label", t("tp.card_of", { thing: t("pp.thing_" + CARDS[swipeAt]), n: swipeAt + 1, total: CARDS.length }));
      }
      function move(by) {
        var to = Math.max(0, Math.min(CARDS.length - 1, swipeAt + by));
        if (to === swipeAt) { wiggle(box); return; }
        swipeAt = to;
        show();
        if (!stopped && done < SWIPE_FIND.length && swipeAt === SWIPE_FIND[done]) {
          done++;
          if (done >= level.count) { finish(); return; }
          report({ said: t("pp.found"), good: true });
        }
      }
      box.addEventListener("pointerdown", function (e) {
        var x0 = e.clientX, y0 = e.clientY;
        function up(ev) {
          window.removeEventListener("pointerup", up, true);
          var dx = ev.clientX - x0, dy = ev.clientY - y0;
          if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
        }
        window.addEventListener("pointerup", up, true);
      });
      var wheelAt = 0;
      box.addEventListener("wheel", function (e) {      // a touchpad's sideways swipe, or Shift and the wheel
        var dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
        if (!dx) return;
        e.preventDefault();
        var now = Date.now();
        if (now - wheelAt < 400 || Math.abs(dx) < 15) return;
        wheelAt = now;
        move(dx > 0 ? 1 : -1);
      }, { passive: false });
      box.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
      });
      show();
      report();
    }

    // ------------------------------------------------------------- pinching to zoom

    var zoom = 1;
    function pinchLevel() {
      var pic = h("div", { "class": "pp-zoom-pic", html: picture("fish") });
      var box = h("div", { "class": "pp-zoomer", tabindex: "0", role: "img", "aria-label": t("tp.zoomer") }, [pic]);
      arena.appendChild(box);
      function set(z) {
        zoom = Math.max(0.6, Math.min(5, z));
        pic.style.transform = "scale(" + zoom + ")";
        if (stopped) return;
        var wantIn = done % 2 === 0;
        if ((wantIn && zoom >= 2.5) || (!wantIn && zoom <= 1.2)) {
          done++;
          if (done >= level.count) { finish(); return; }
          report({ said: t("pp.good"), good: true });
        }
      }
      var touches = {}, start = null;
      function spread() {
        var ps = Object.keys(touches).map(function (k) { return touches[k]; });
        if (ps.length < 2) return null;
        var dx = ps[0].x - ps[1].x, dy = ps[0].y - ps[1].y;
        return Math.sqrt(dx * dx + dy * dy);
      }
      box.addEventListener("pointerdown", function (e) {
        touches[e.pointerId] = { x: e.clientX, y: e.clientY };
        try { box.setPointerCapture(e.pointerId); } catch (err) { /* gone */ }
        var d = spread();
        if (d) start = { d: d, z: zoom };
      });
      box.addEventListener("pointermove", function (e) {
        if (!touches[e.pointerId]) return;
        touches[e.pointerId] = { x: e.clientX, y: e.clientY };
        var d = spread();
        if (d && start) set(start.z * d / start.d);
      });
      function lift(e) { delete touches[e.pointerId]; if (Object.keys(touches).length < 2) start = null; }
      box.addEventListener("pointerup", lift);
      box.addEventListener("pointercancel", lift);
      // Ctrl and the wheel, which is also what a touchpad's pinch sends in most browsers
      box.addEventListener("wheel", function (e) {
        if (!e.ctrlKey) return;
        e.preventDefault();
        set(zoom * Math.exp(-e.deltaY * 0.01));
      }, { passive: false });
      box.addEventListener("gesturestart", function (e) { e.preventDefault(); start = { d: 1, z: zoom }; });   // Safari
      box.addEventListener("gesturechange", function (e) { e.preventDefault(); if (start) set(start.z * e.scale); });
      box.addEventListener("keydown", function (e) {
        if (e.key === "+" || e.key === "=") { e.preventDefault(); set(zoom * 1.25); }
        if (e.key === "-") { e.preventDefault(); set(zoom / 1.25); }
      });
      report();
    }

    if (level.id === "scroll") scrollLevel();
    else if (level.id === "swipe") swipeLevel();
    else if (level.id === "pinch") pinchLevel();
    else next();

    return {
      el: arena,
      level: level.id,
      stop: function () { stopped = true; timers.forEach(clearTimeout); closeMenu(); },
      state: function () {
        return { done: done, total: level.count, misses: misses, kind: target && target.kind, level: level.id,
                 swipe: { at: swipeAt, find: SWIPE_FIND[done] }, zoom: zoom };
      }
    };
  }

  window.PointerPractice = { start: pointerPractice, LEVELS: LEVELS, TOUCH_LEVELS: TOUCH_LEVELS };
})();
