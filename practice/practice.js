/*
  Faya Digital Skills: the Mouse and touchpad lesson (the package whose config says practice: "pointer"), and the
  Touch screens lesson (practice: "touch"). The game itself is PointerPractice (practice/pointer-practice.js), which other games
  can use too; this page lists the levels with their best, explains each level, and keeps the scores: each level is
  a scoreboard ("pointer-click", "touch-tap" ...). Finishing the last level, All together, completes it in Kolibri.
  Mouse and touchpad asks what the learner points with, and keeps the answer (mouse, touchpad, or both) in
  the save, so the tips are for that; it's easy to change, above the levels.
*/
(function () {
  "use strict";
  var t = EduGame.t;
  var LEVELS = PointerPractice.LEVELS, set = "pointer";
  function $(id) { return document.getElementById(id); }

  var device = null, results = {}, level = null, round = null, last = null;
  var touchOnly = !(window.matchMedia && window.matchMedia("(any-pointer: fine)").matches);

  var acted = false;
  document.addEventListener("pointerdown", function () { acted = true; }, true);
  document.addEventListener("keydown", function () { acted = true; }, true);
  function focus(el) { if (acted && el) el.focus(); }

  function show(id) {
    ["pp-ask", "pp-levels", "pp-play", "pp-done"].forEach(function (s) { $(s).hidden = s !== id; });
    document.body.setAttribute("data-screen", id);
  }
  function board(id) { return set + "-" + id; }
  function best(id) { var r = results[board(id)]; return r && r.score !== undefined && r.score !== null ? r.score : null; }

  // ------------------------------------------------------------------ what do you point with?

  function ask() {
    show("pp-ask");
    focus($("pp-ask-title"));
  }
  ["mouse", "touchpad", "both"].forEach(function (d) {
    $("pp-use-" + d).addEventListener("click", function () {
      device = d;
      EduGame.save({ pointer: d });
      showLevels();
      focus($("pp-levels-title"));
    });
  });

  // ------------------------------------------------------------------ the levels

  function showLevels() {
    stop();
    show("pp-levels");
    $("pp-levels-title").textContent = t(set === "touch" ? "tp.levels_title" : "pp.levels_title");
    $("pp-you-use").textContent = set === "touch" ? t(touchOnly ? "tp.about" : "tp.about_mouse") : touchOnly ? t("pp.touch_only") : t("pp.for_" + device);
    $("pp-change").hidden = touchOnly || set === "touch";
    var list = $("pp-list");
    list.innerHTML = "";
    LEVELS.forEach(function (l, i) {
      var b = best(l.id);
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pp-level";
      btn.setAttribute("data-level", l.id);
      var name = document.createElement("strong");
      name.textContent = (i + 1) + ". " + levelName(l.id);
      var sub = document.createElement("span");
      sub.textContent = (l.extra ? t("pp.extra") + " " : "") + (b !== null ? t("pp.best", { score: b }) : t("pp.not_yet"));
      btn.appendChild(name);
      btn.appendChild(sub);
      btn.addEventListener("click", function () { play(l); });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }
  $("pp-change").addEventListener("click", ask);

  // ------------------------------------------------------------------ a level

  function levelName(id) { return t((set === "touch" ? "tp.level_" : "pp.level_") + id.replace("-", "_")); }
  function howText(id) {
    if (set === "touch") return t("tp.how_" + id.replace("-", "_"));
    var mouse = t("pp.how_" + id + "_mouse"), pad = t("pp.how_" + id + "_touchpad");
    if (device === "both") return mouse === pad ? mouse : mouse + "\n\n" + pad;
    return t("pp.how_" + id + "_" + device);
  }
  function paragraphs(el, text) {
    el.innerHTML = "";
    String(text).split("\n\n").forEach(function (p) {
      var n = document.createElement("p");
      n.textContent = p;
      el.appendChild(n);
    });
  }

  function play(l) {
    stop();
    level = l;
    show("pp-play");
    $("pp-level-name").textContent = levelName(l.id);
    paragraphs($("pp-how"), howText(l.id));
    $("pp-said").textContent = "";
    $("pp-said").className = "pp-said";
    EduGame.start({ board: board(l.id) }).then(function () {
      round = PointerPractice.start($("pp-arena"), {
        t: t, level: l.id, device: device, set: set === "touch" ? "touch" : "pointer",
        onProgress: progress,
        onDone: finish
      });
    });
    focus($("pp-level-name"));
  }

  function progress(p) {
    $("pp-task").textContent = p.task;
    $("pp-count").textContent = t("pp.count", { n: p.done, total: p.total });
    $("pp-misses").textContent = p.misses ? t("pp.misses", { n: p.misses }) : "";
    if (p.said) {
      $("pp-said").textContent = (p.good === false ? "✗ " : p.good ? "✓ " : "") + p.said;
      $("pp-said").className = "pp-said" + (p.good === false ? " bad" : p.good ? " good" : "");
    }
  }

  function finish(r) {
    var id = level.id, hadOne = best(id) !== null;
    // Finishing a level always passes it: the score says how much went right the first time.
    EduGame.finish({ score: r.score }, { passed: true }).then(function (out) {
      if (out && out.kept) results[board(id)] = out.kept;
      if (id === "mixed") EduGame.complete();
      last = { level: id, score: r.score, done: r.done, misses: r.misses, seconds: out ? out.seconds : 0,
               newBest: hadOne && !!(out && out.newBest) };
      showDone();
      show("pp-done");
      focus($(nextLevel() ? "pp-next" : "pp-all"));
    });
  }

  function nextLevel() {
    var i = LEVELS.map(function (l) { return l.id; }).indexOf(last.level);
    return LEVELS[i + 1] || null;
  }
  function showDone() {
    if (!last) return;
    var s = Math.round(last.seconds), time = Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2);
    $("pp-result").textContent = t("pp.result", { level: levelName(last.level) });
    $("pp-result-detail").textContent = t("pp.result_detail", { score: last.score, time: time, n: last.misses });
    $("pp-new-best").hidden = !last.newBest;
    var nxt = nextLevel();
    $("pp-next").hidden = !nxt;
    if (nxt) $("pp-next").textContent = t("pp.next_level", { level: levelName(nxt.id) });
  }
  $("pp-next").addEventListener("click", function () { var n = nextLevel(); if (n) play(n); });
  $("pp-again").addEventListener("click", function () { play(LEVELS.filter(function (l) { return l.id === last.level; })[0]); });
  $("pp-all").addEventListener("click", function () { showLevels(); focus($("pp-levels-title")); });
  $("pp-stop").addEventListener("click", function () { EduGame.abandon(); showLevels(); focus($("pp-levels-title")); });

  function stop() { if (round) { round.stop(); round = null; } }

  // ------------------------------------------------------------------ start, and a new language

  window.DSPractice = {
    start: function (info, which) {
      results = info.results || {};
      if (which === "touch") {
        set = "touch";
        LEVELS = PointerPractice.TOUCH_LEVELS;
        device = "touch";
        showLevels();
        return;
      }
      var saved = info.save && info.save.pointer;
      device = touchOnly ? "touch" : saved || null;
      if (device) showLevels(); else ask();
    },
    relabel: function () {
      if (!$("pp-levels").hidden) showLevels();
      else if (!$("pp-done").hidden) showDone();
      else if (!$("pp-play").hidden && level) play(level);
    },
    round: function () { return round; }
  };
})();
