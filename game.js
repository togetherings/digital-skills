/*
  Faya Digital Skills: runs one lesson (each lesson is a package: EduGame.config.package.config.lesson names it).
  Learn: short pages, with a phone to try things on. Try: tasks with "Show me" (not scored).
  Check: scored; 80% passes. A task is right when it's done without "Show me", without skipping, and without a
  mistake the task watches for (like tapping a scam link). The phone is Edugame Devices (devices/).
*/
(function () {
  "use strict";
  var t = EduGame.t, PASS = 80, LESSONS = window.DS_LESSONS;
  function $(id) { return document.getElementById(id); }

  var lesson = null, page = 0, phase = "learn", items = [], index = 0, item = null;
  var points = 0, marks = [], hinted = false, over = false, results = {}, last = null;

  // The phone. Its words are under "devices." in lang/.
  var phone = EdugameDevices.phone($("phone"), { t: t });
  phone.on(onPhone);

  EduGame.addHelpOption();           // Options: Help - Until I know it / Always / Never

  function find(id) { return LESSONS.filter(function (l) { return l.id === id; })[0] || null; }
  function show(id) {
    ["learn", "work", "done"].forEach(function (s) { $(s).hidden = s !== id; });
    $("phone-box").hidden = id === "done";
    document.body.setAttribute("data-screen", id);
  }
  // Focus moves only after a tap or a key (Kolibri's frame, and screen readers, expect that).
  var acted = false;
  document.addEventListener("pointerdown", function () { acted = true; }, true);
  document.addEventListener("keydown", function () { acted = true; }, true);
  function focus(el) { if (acted && el) el.focus(); }

  // Learn pages: paragraphs split by blank lines, **bold**, and [back] [home] [recent] drawn as the phone's buttons.
  function rich(el, text) {
    el.innerHTML = "";
    String(text).split("\n\n").forEach(function (para) {
      var p = document.createElement("p");
      para.split(/(\*\*[^*]+\*\*|\[(?:back|home|recent)\])/).forEach(function (bit) {
        if (!bit) return;
        var m = bit.match(/^\[(back|home|recent)\]$/);
        if (m) {
          var s = document.createElement("span");
          s.className = "nav-icon";
          s.setAttribute("role", "img");
          s.setAttribute("aria-label", t("devices.nav." + m[1]));
          s.innerHTML = EdugameDevices.icon(m[1]);
          p.appendChild(s);
        } else if (/^\*\*/.test(bit)) {
          var b = document.createElement("strong");
          b.textContent = bit.slice(2, -2);
          p.appendChild(b);
        } else p.appendChild(document.createTextNode(bit));
      });
      el.appendChild(p);
    });
  }

  // ---------------------------------------------------------------------- Learn

  function open(l, fresh) {
    lesson = l;
    page = 0;
    phase = "learn";
    phone.highlight(null);
    phone.reset(lesson.demo(t));
    showLearn();
    if (fresh) focus($("learn-text"));
  }

  function bestText() {
    var r = results[lesson.id];
    if (!r || r.score === undefined || r.score === null) return "";
    return t(r.score >= PASS ? "best_passed" : "best_short", { score: r.score });
  }

  function showLearn() {
    show("learn");
    $("learn-title").textContent = t("lesson." + lesson.id);
    $("learn-best").textContent = bestText();
    $("learn-progress").textContent = t("page_of", { n: page + 1, total: lesson.learn.length });
    rich($("learn-text"), t(lesson.learn[page]));
    $("learn-back").disabled = page === 0;
    $("learn-next").textContent = page < lesson.learn.length - 1 ? t("next_page") : t("start_try");
  }

  $("learn-next").addEventListener("click", function () {
    if (page < lesson.learn.length - 1) { page++; showLearn(); focus($("learn-text")); }
    else startTry();
  });
  $("learn-back").addEventListener("click", function () { if (page > 0) { page--; showLearn(); focus($("learn-text")); } });
  $("learn-skip").addEventListener("click", startCheck);
  $("learn-reset").addEventListener("click", function () { phone.reset(lesson.demo(t)); });

  // ---------------------------------------------------------------------- Try and Check

  function startTry() { phase = "try"; begin(lesson["try"]); }
  function startCheck() {
    phase = "check";
    EduGame.start({ board: lesson.id }).then(function () { begin(lesson.check); });
  }
  function begin(list) {
    items = list; index = 0; points = 0; marks = [];
    show("work");
    $("phase").textContent = t(phase === "check" ? "phase.check" : "phase.try");
    $("phase-about").textContent = t(phase === "check" ? "check_about" : "try_about", { pass: PASS });
    $("lesson-title").textContent = t("lesson." + lesson.id);
    $("marks").textContent = "";
    showItem();
  }

  function showItem() {
    item = items[index];
    over = false; hinted = false;
    $("progress").textContent = t("item_of", { n: index + 1, total: items.length });
    $("task").textContent = t(item.say);
    $("feedback").textContent = "";
    $("feedback").className = "feedback";
    $("why").textContent = "";
    $("after").hidden = true;
    $("answers").hidden = !item.ask;
    Array.prototype.forEach.call($("answers").querySelectorAll("button"), function (b) { b.disabled = false; });
    $("show-me").hidden = !!item.ask;
    $("skip").hidden = !!item.ask || phase !== "check";
    phone.highlight(null);
    if (item.scenario) phone.reset(item.scenario(t));
    // In Try, the ring shows the way until the learner knows the lesson (Options: Help).
    if (phase === "try" && !item.ask && EduGame.helpOn(!!(results[lesson.id] && results[lesson.id].score >= PASS))) hint();
    focus($("task"));
  }

  function hint() {
    if (!item || !item.hint || over) return;
    hinted = true;
    phone.highlight(item.hint);
  }
  $("show-me").addEventListener("click", function () {
    hint();
    if (phase === "check") $("feedback").textContent = t("hint_costs");
  });
  $("skip").addEventListener("click", function () { if (!over) end(false, "skipped"); });

  function onPhone(e, s) {
    if (!item || over || item.ask) return;
    var why = item.fail ? item.fail(e, s) : null;
    if (why) { end(false, why); return; }
    if (item.done && item.done(e, s)) end(true);
  }

  function answer(choice) {
    if (!item || over || !item.ask) return;
    Array.prototype.forEach.call($("answers").querySelectorAll("button"), function (b) { b.disabled = true; });
    end(choice === item.ask.right, null, item.ask.why);
  }
  $("answer-scam").addEventListener("click", function () { answer("scam"); });
  $("answer-safe").addEventListener("click", function () { answer("safe"); });

  function end(right, wrongWhy, why) {
    over = true;
    phone.highlight(null);
    var counts = right && !(phase === "check" && hinted);
    if (counts) points++;
    marks.push(right ? (counts ? "✓" : "✓?") : "✗");
    $("marks").textContent = marks.map(function (m) { return m === "✓?" ? "✓" : m; }).join(" ");
    var fb = $("feedback");
    fb.className = "feedback " + (right ? "good" : "bad");
    if (right) fb.textContent = phase === "check" && hinted ? t("right_with_help") : t(item.ask ? "right_answer" : "done_well");
    else fb.textContent = wrongWhy === "skipped" ? t("skipped") : t(item.ask ? "wrong_answer" : "not_quite");
    $("why").textContent = why ? t(why) : wrongWhy && wrongWhy !== "skipped" ? t(wrongWhy) : "";
    if (phase === "check") EduGame.say(fb.textContent + " " + $("why").textContent);
    $("after").hidden = false;
    $("go-on").textContent = index < items.length - 1 ? t("next") : phase === "check" ? t("see_result") : t("start_check");
    focus($("go-on"));
  }

  $("go-on").addEventListener("click", function () {
    if (index < items.length - 1) { index++; showItem(); return; }
    if (phase === "try") startCheck(); else finish();
  });
  $("quit").addEventListener("click", function () {
    if (phase === "check") EduGame.abandon();
    open(lesson, true);
  });

  // ---------------------------------------------------------------------- The result

  function finish() {
    var id = lesson.id, hadOne = !!results[id];
    var score = Math.round(points / items.length * 100), pass = score >= PASS;
    // passed: false keeps a round below the pass mark off the scoreboard, and the platform's status as it was.
    EduGame.finish({ score: score }, { passed: pass }).then(function (r) {
      if (r && r.kept) results[id] = r.kept;
      if (pass) EduGame.complete();
      last = { score: score, passed: pass, newBest: hadOne && !!(r && r.newBest) };
      showDone();
      show("done");
      focus($(pass ? "again" : "relearn"));
    });
  }

  function showDone() {
    if (!last) return;
    $("result").textContent = t("score", { score: last.score });
    $("pass-text").textContent = last.passed ? t("passed") : t("not_passed", { pass: PASS });
    $("new-best").hidden = !last.newBest;
    var nxt = lesson.next && find(lesson.next), site = EduGame.site();
    // On the website, a button to the next lesson; in Kolibri, where a lesson can't open another, its name.
    $("next-lesson").hidden = !(site && site.next);
    $("next-name").textContent = nxt && !(site && site.next) ? t("next_named", { name: t("lesson." + nxt.id) }) : "";
  }

  $("again").addEventListener("click", startCheck);
  $("relearn").addEventListener("click", function () { open(lesson, true); });
  $("next-lesson").addEventListener("click", function () {
    var site = EduGame.site();
    if (site && site.next) EduGame.goTo(site.next);
  });

  // ---------------------------------------------------------------------- Start, and a new language

  var pkg = EduGame.config.package, practice = pkg && pkg.config && pkg.config.practice;
  EduGame.ready().then(function (info) {
    results = info.results || {};
    if (practice) {                    // Mouse and touchpad practice: practice.js runs it
      $("lessons").hidden = true;
      $("practice").hidden = false;
      window.DSPractice.start(info);
      return;
    }
    var id = pkg && pkg.config && pkg.config.lesson;
    open(find(id) || LESSONS[0]);
  });
  EduGame.on("languagechange", function () {
    if (practice) { window.DSPractice.relabel(); return; }
    if (!lesson) return;
    if (!$("learn").hidden) { phone.reset(lesson.demo(t)); showLearn(); }
    else if (!$("work").hidden) {
      $("phase").textContent = t(phase === "check" ? "phase.check" : "phase.try");
      $("phase-about").textContent = t(phase === "check" ? "check_about" : "try_about", { pass: PASS });
      $("lesson-title").textContent = t("lesson." + lesson.id);
      $("progress").textContent = t("item_of", { n: index + 1, total: items.length });
      $("task").textContent = t(item.say);
      phone.refresh();
    } else showDone();
  });

  window.dsGame = { phone: phone, lesson: function () { return lesson; }, item: function () { return item; } };
})();
