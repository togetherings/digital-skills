/*
  Faya Digital Skills: runs one lesson (each lesson is a package: EduGame.config.package.config.lesson names it).
  Learn: short pages, each with its own tasks to try right there, on a phone or a computer beside it, with
  "Show me" (not scored). Then the Check: scored; 80% passes. A task is right when it's done without "Show me",
  without skipping, and without a mistake the task watches for (like tapping a scam link). The phone and the computer
  are Edugame Devices (devices/): a lesson says which with device: "desktop" (the phone is the default), or
  "either", for a lesson that works the same on both: the learner chooses, and the choice is kept in this lesson's
  save (Kolibri keeps each lesson's save apart, so each "either" lesson guesses, and shows the choice to change).
*/
(function () {
  "use strict";
  var t = EduGame.t, PASS = 80, LESSONS = window.DS_LESSONS;
  function $(id) { return document.getElementById(id); }

  var lesson = null, page = 0, phase = "learn", kind = "phone", chosen = null;
  var tIndex = 0, items = [], index = 0, item = null;
  var points = 0, marks = [], hinted = false, over = false, results = {}, last = null, resetting = false, retry = false;

  // The web the devices' browsers see: the pages in web/<language>/ (content files: real pages fetched by
  // tools/web-pages, and our own). An Internet-in-a-Box server's Kiwix keeps copies of Wikipedia and Wiktionary at
  // its own addresses: they show the same pages (MIRRORS, local address -> real one).
  var MIRRORS = [
    ["http://box.lan/kiwix/content/wikipedia_en_simple_all/A/", "https://simple.wikipedia.org/wiki/"],
    ["http://box.lan/kiwix/content/wiktionary_en_simple_all/A/", "https://simple.wiktionary.org/wiki/"],
    ["http://box.lan/kiwix/content/vikidia_fr_all/A/", "https://fr.vikidia.org/wiki/"],
    ["http://box.lan/kiwix/content/wiktionary_fr_all/A/", "https://fr.wiktionary.org/wiki/"]
  ];
  var web = {
    files: function () { return (EduGame.config && EduGame.config.content) || []; },
    folder: function () { var l = EduGame.language(); return l && l.indexOf("fr") === 0 ? "web/fr/" : "web/en/"; },
    real: function (url) {
      for (var i = 0; i < MIRRORS.length; i++) if (url.indexOf(MIRRORS[i][0]) === 0) return MIRRORS[i][1] + url.slice(MIRRORS[i][0].length);
      return url;
    },
    file: function (url) { return web.folder() + EdugameDevices.web.fileFor(web.real(url).split("#")[0]) + ".html"; },
    has: function (url) { return web.files().indexOf(web.file(url)) >= 0; },
    load: function (url) { return EduGame.load(web.file(url)); },
    asset: function (url) { return encodeURI(web.folder() + EdugameDevices.web.fileFor(url)); },
    // Links on a page seen through a mirror stay on the mirror, as Kiwix's do.
    rebase: function (url) {
      for (var i = 0; i < MIRRORS.length; i++) if (url.indexOf(MIRRORS[i][0]) === 0) return [MIRRORS[i][1], MIRRORS[i][0]];
      return null;
    }
  };

  // The phone and the computer, made when a lesson first needs one. Their words are under "devices." in lang/.
  var devices = {}, device = null;
  function use(k) {
    if (!devices[k]) {
      devices[k] = k === "desktop" ? EdugameDevices.desktop($("pc"), { t: t, web: web }) : EdugameDevices.phone($("phone"), { t: t, web: web });
      devices[k].on(onDevice);
    }
    device = devices[k];
    document.body.setAttribute("data-device", k);
    // Shown before it's set up, so its windows fit the room they have.
    $("phone-box").hidden = k !== "phone";
    $("pc-box").hidden = k !== "desktop";
    return device;
  }
  // A fresh device: what it does while it's set up isn't the learner's doing.
  function resetDevice(scenario) {
    resetting = true;
    try { device.highlight(null); device.reset(scenario(t, kind)); } finally { resetting = false; }
  }

  EduGame.addHelpOption();           // Options: Help - Until I know it / Always / Never

  var touchOnly = !(window.matchMedia && window.matchMedia("(any-pointer: fine)").matches);
  function find(id) { return LESSONS.filter(function (l) { return l.id === id; })[0] || null; }
  function kindFor(l) { return l.device === "desktop" ? "desktop" : l.device === "either" ? chosen || (touchOnly ? "phone" : "desktop") : "phone"; }
  // A word key, or one for each device ({ phone, desktop }).
  function say(key) { return t(key && typeof key === "object" ? key[kind] : key); }

  function show(id) {
    ["learn", "work", "done"].forEach(function (s) { $(s).hidden = s !== id; });
    $("phone-box").hidden = id === "done" || kind !== "phone";
    $("pc-box").hidden = id === "done" || kind !== "desktop";
    document.body.setAttribute("data-screen", id);
  }
  // Focus moves only after a tap or a key (Kolibri's frame, and screen readers, expect that).
  var acted = false;
  document.addEventListener("pointerdown", function () { acted = true; }, true);
  document.addEventListener("keydown", function () { acted = true; }, true);
  function focus(el) { if (acted && el) el.focus(); }

  // Learn pages: paragraphs split by blank lines, **bold**, and buttons drawn as the devices draw them: the phone's
  // [back] [home] [recent], and the computer's [apps] [minimise] [maximise] [restore] [close].
  var DRAWN = { back: "devices.nav.back", home: "devices.nav.home", recent: "devices.nav.recent", apps: "devices.pc.app_menu",
    minimise: "devices.pc.minimise", maximise: "devices.pc.maximise", restore: "devices.pc.restore", close: "devices.pc.close" };
  function rich(el, text) {
    el.innerHTML = "";
    String(text).split("\n\n").forEach(function (para) {
      var p = document.createElement("p");
      para.split(/(\*\*[^*]+\*\*|\[[a-z]+\])/).forEach(function (bit) {
        if (!bit) return;
        var m = bit.match(/^\[([a-z]+)\]$/);
        if (m && !DRAWN[m[1]]) m = null;
        if (m) {
          var s = document.createElement("span");
          s.className = "nav-icon";
          s.setAttribute("role", "img");
          s.setAttribute("aria-label", t(DRAWN[m[1]]));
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

  // Questions: answers to choose from, each a word, a picture, or both. A question without its own choices is
  // Scam or safe. Each answer's button is "<prefix><id>" (#answer-scam, #try-safe ...).
  var SCAM_OR_SAFE = [{ id: "scam", label: "answer.scam" }, { id: "safe", label: "answer.safe" }];
  function choices(box, prefix, ask) {
    box.innerHTML = "";
    var list = ask.choices || SCAM_OR_SAFE;
    box.className = "answers" + (list.some(function (c) { return c.pic; }) ? " pic-answers" : "");
    list.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.id = prefix + c.id;
      if (c.pic) {
        b.className = "pic-choice";
        b.innerHTML = window.DS_PICTURES.svg(c.pic);
        // Without a word on it, a screen reader says what the picture looks like, not what it's called.
        if (!c.label) b.setAttribute("aria-label", t("pic." + c.pic + ".looks"));
      }
      if (c.label) {
        var span = document.createElement("span");
        span.textContent = t(c.label);
        b.appendChild(span);
      }
      b.addEventListener("click", function () { answer(c.id); });
      box.appendChild(b);
    });
  }
  // A Learn page's pictures, each with its name under it.
  function pictures(names) {
    var box = $("learn-pictures");
    box.innerHTML = "";
    box.hidden = !(names && names.length);
    (names || []).forEach(function (n) {
      var f = document.createElement("figure");
      f.className = "pic-card";
      f.innerHTML = window.DS_PICTURES.svg(n);
      var cap = document.createElement("figcaption");
      cap.textContent = t("pic." + n);
      f.appendChild(cap);
      box.appendChild(f);
    });
  }

  // ---------------------------------------------------------------------- Learn: a page, and its tasks

  function open(l, fresh) {
    lesson = l;
    page = 0;
    showStep();
    if (fresh) focus($("learn-text"));
  }

  function bestText() {
    var r = results[lesson.id];
    if (!r || r.score === undefined || r.score === null) return "";
    return t(r.score >= PASS ? "best_passed" : "best_short", { score: r.score });
  }
  function step() { return lesson.steps[page]; }

  function showStep() {
    phase = "learn";
    kind = kindFor(lesson);
    show("learn");
    use(kind);
    resetDevice(step().scenario);
    labelStep();
    tIndex = 0;
    startTask();
  }

  function labelStep() {
    var pc = kind === "desktop", st = step();
    $("learn-title").textContent = t("lesson." + lesson.id);
    $("learn-best").textContent = bestText();
    $("device-choice").hidden = lesson.device !== "either";
    ["phone", "desktop"].forEach(function (k) {
      var b = $("use-" + k);
      b.setAttribute("aria-pressed", k === kind ? "true" : "false");
      b.className = "choice" + (k === kind ? " on" : "");
    });
    $("learn-reset").textContent = t(pc ? "reset_pc" : "reset_phone");
    $("learn-note").textContent = t(pc ? "learn_pc_note" : "learn_phone_note") + (pc && touchOnly ? " " + t("learn_pc_touch") : "");
    $("learn-progress").textContent = t("page_of", { n: page + 1, total: lesson.steps.length });
    rich($("learn-text"), say(st.learn));
    pictures(st.pictures);
    $("learn-back").disabled = page === 0;
    $("learn-next").textContent = page < lesson.steps.length - 1 ? t("next_page") : t("start_check");
    labelTask();
  }

  function startTask() {
    item = step().tasks[tIndex] || null;
    over = false; hinted = false; retry = false;
    device.highlight(null);
    if (item && item.scenario) resetDevice(item.scenario);
    labelTask();
    // The ring shows the way until the learner knows the lesson (Options: Help).
    if (item && !item.ask && EduGame.helpOn(!!(results[lesson.id] && results[lesson.id].score >= PASS))) hint();
  }

  function labelTask() {
    var tasks = step().tasks;
    $("try-box").hidden = !tasks.length;
    if (!tasks.length || phase !== "learn") return;
    $("try-progress").textContent = tasks.length > 1 ? t("item_of", { n: Math.min(tIndex + 1, tasks.length), total: tasks.length }) : "";
    $("try-task").textContent = item ? say(item.say) : "";
    if (item && item.ask && !over) choices($("try-answers"), "try-", item.ask);
    $("try-answers").hidden = !item || !item.ask || over;
    $("try-show").hidden = !item || !!item.ask || over;
    if (!over) {
      $("try-feedback").textContent = "";
      $("try-feedback").className = "feedback";
      $("try-why").textContent = "";
      $("try-next").hidden = true;
    }
  }

  function endLearn(right, wrongWhy, why) {
    over = true;
    device.highlight(null);
    var fb = $("try-feedback"), more = tIndex < step().tasks.length - 1;
    fb.className = "feedback " + (right ? "good" : "bad");
    fb.textContent = right ? t(item.ask ? "right_answer" : "done_well") : t(item.ask ? "wrong_answer" : "not_quite");
    $("try-why").textContent = why ? t(why) : wrongWhy ? t(wrongWhy) : right && !more ? t("try_all_done") : "";
    $("try-answers").hidden = true;
    $("try-show").hidden = true;
    // A wrong answer is explained, and the learner goes on; a task done wrong can be tried again.
    var again = retry = !right && !item.ask;
    $("try-next").hidden = !(again || more);
    $("try-next").textContent = t(again ? "try_again" : "try_next");
    focus(again || more ? $("try-next") : $("learn-next"));
  }

  $("try-next").addEventListener("click", function () {
    if (!over) return;
    if (retry) {
      if (!item.scenario && tIndex === 0) resetDevice(step().scenario);
      startTask();
    } else { tIndex++; startTask(); }
    focus($("try-task"));
  });
  $("try-show").addEventListener("click", hint);

  $("learn-next").addEventListener("click", function () {
    if (page < lesson.steps.length - 1) { page++; showStep(); focus($("learn-text")); }
    else startCheck();
  });
  $("learn-back").addEventListener("click", function () { if (page > 0) { page--; showStep(); focus($("learn-text")); } });
  $("learn-skip").addEventListener("click", startCheck);
  $("learn-reset").addEventListener("click", function () { showStep(); });
  ["phone", "desktop"].forEach(function (k) {
    $("use-" + k).addEventListener("click", function () {
      if (kind === k) return;
      chosen = k;
      EduGame.save({ device: k });
      showStep();
    });
  });

  // ---------------------------------------------------------------------- Check

  function startCheck() {
    phase = "check";
    kind = kindFor(lesson);
    EduGame.start({ board: lesson.id }).then(function () { begin(lesson.check); });
  }
  function begin(list) {
    items = list; index = 0; points = 0; marks = [];
    show("work");
    use(kind);
    labelWork();
    $("marks").textContent = "";
    showItem();
  }
  function labelWork() {
    $("phase").textContent = t("phase.check");
    $("phase-about").textContent = t("check_about", { pass: PASS });
    $("lesson-title").textContent = t("lesson." + lesson.id);
    $("work-device").textContent = lesson.device === "either" ? t("check_on_" + kind) : "";
  }

  function showItem() {
    item = items[index];
    over = false; hinted = false;
    $("progress").textContent = t("item_of", { n: index + 1, total: items.length });
    $("task").textContent = say(item.say);
    $("feedback").textContent = "";
    $("feedback").className = "feedback";
    $("why").textContent = "";
    $("after").hidden = true;
    if (item.ask) choices($("answers"), "answer-", item.ask);
    $("answers").hidden = !item.ask;
    $("show-me").hidden = !!item.ask;
    $("skip").hidden = !!item.ask;
    device.highlight(null);
    if (item.scenario) resetDevice(item.scenario);
    focus($("task"));
  }

  function hint() {
    if (!item || !item.hint || over) return;
    hinted = true;
    device.highlight(function (s) { return item && !over ? item.hint(s, kind) : null; });
  }
  $("show-me").addEventListener("click", function () {
    hint();
    $("feedback").textContent = t("hint_costs");
  });
  $("skip").addEventListener("click", function () { if (!over) end(false, "skipped"); });

  function onDevice(e, s) {
    if (resetting || e.from === "setup" || !item || over || item.ask) return;
    var why = item.fail ? item.fail(e, s) : null;
    if (why) { end(false, why); return; }
    if (item.done && item.done(e, s)) end(true);
  }

  function answer(choice) {
    if (!item || over || !item.ask) return;
    Array.prototype.forEach.call(document.querySelectorAll("#answers button, #try-answers button"), function (b) { b.disabled = true; });
    end(choice === item.ask.right, null, item.ask.why);
  }

  function end(right, wrongWhy, why) {
    if (phase === "learn") { endLearn(right, wrongWhy, why); return; }
    over = true;
    device.highlight(null);
    var counts = right && !hinted;
    if (counts) points++;
    marks.push(right ? "✓" : "✗");
    $("marks").textContent = marks.join(" ");
    var fb = $("feedback");
    fb.className = "feedback " + (right ? "good" : "bad");
    if (right) fb.textContent = hinted ? t("right_with_help") : t(item.ask ? "right_answer" : "done_well");
    else fb.textContent = wrongWhy === "skipped" ? t("skipped") : t(item.ask ? "wrong_answer" : "not_quite");
    $("why").textContent = why ? t(why) : wrongWhy && wrongWhy !== "skipped" ? t(wrongWhy) : "";
    EduGame.say(fb.textContent + " " + $("why").textContent);
    $("after").hidden = false;
    $("go-on").textContent = index < items.length - 1 ? t("next") : t("see_result");
    focus($("go-on"));
  }

  $("go-on").addEventListener("click", function () {
    if (index < items.length - 1) { index++; showItem(); return; }
    finish();
  });
  $("quit").addEventListener("click", function () {
    EduGame.abandon();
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
    var site = EduGame.site();
    // On the website, a button to the next lesson; in Kolibri, where a lesson can't open another, its name (lesson.next
    // is the next package's id, a lesson here or not).
    $("next-lesson").hidden = !(site && site.next);
    $("next-name").textContent = lesson.next && !(site && site.next) ? t("next_named", { name: t("lesson." + lesson.next) }) : "";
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
    if (practice) {                    // Mouse and touchpad, and Touch screens: practice.js runs them
      $("lessons").hidden = true;
      $("practice").hidden = false;
      window.DSPractice.start(info, practice);
      return;
    }
    var saved = info.save && info.save.device;
    if (saved === "phone" || saved === "desktop") chosen = saved;
    var id = pkg && pkg.config && pkg.config.lesson;
    open(find(id) || LESSONS[0]);
  });
  EduGame.on("languagechange", function () {
    if (practice) { window.DSPractice.relabel(); return; }
    if (!lesson) return;
    if (!$("learn").hidden) { labelStep(); device.refresh(); }
    else if (!$("work").hidden) {
      labelWork();
      $("progress").textContent = t("item_of", { n: index + 1, total: items.length });
      $("task").textContent = say(item.say);
      device.refresh();
    } else showDone();
  });

  window.dsWeb = web;
  window.dsGame = {
    device: function () { return device; }, kind: function () { return kind; }, lesson: function () { return lesson; },
    item: function () { return item; }, over: function () { return over; }, phase: function () { return phase; },
    page: function () { return page; }
  };
})();
