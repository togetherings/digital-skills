# Notes for working on this repository

- Faya Digital Skills is a **Scored Game** made with Edugame Kit (github.com/togetherings/edugame-kit). Read the kit's
  docs/MAKING_GAMES.md, docs/HELPER.md (saving) and docs/SCORING.md (scores) before changing saving or scoring.
- The game's files are at the top of the repository; `exclude` in `edugame.json` keeps the README, tests and other
  repository files out of the zip.
- Plain JavaScript that runs on old phones: no build step, no libraries loaded from other servers.
- Games run in sandboxed frames (Kolibri): no forms that submit, `alert()`, pop-ups or downloads, and no
  `focus()` without a tap. Save as the learner plays: a save made as they leave may never arrive.
- 0 is a value: never test a time, index, level or score for truth (`if (!value)`).
- High contrast where it matters, in both themes: text 4.5:1, things to press 3:1 (`edugame check` notes the rest).
  Size text in `rem`, so the kit's Text size option reaches it. The About panel (ⓘ) shows `about` and `credits`
  from `lang/`.
- Every word players see is in `lang/*.json`, in every language. Sentence case for everything (titles, buttons,
  labels too), plain words, active voice, and the Oxford comma in English lists.
- Every update: bump `version` in `edugame.json`, add a CHANGELOG section (a plain `## X.Y.Z` heading), and run
  `edugame check .` and `python -m tests.e2e_browser`. GitHub also plays it in a real Kolibri and on the
  Edugame Hub games page.
- Changes reach `main` through pull requests only; the owner merges and publishes releases (tag `vX.Y.Z`).

## Faya Digital Skills

- **docs/DESIGN.md is the course plan**: the units, every lesson in order (done, planned, proposed), and the
  decisions behind them. Read it before adding or changing a lesson, and change it with the lessons. Package ids
  follow lesson names, and may change until the first full release (no need to keep old saves).
- Each lesson is a package: `lessons.js` says what it teaches and practises, a page at a time (`steps`: each Learn
  page with its own tasks, tried right there on the same page), and what it checks (Check), with word keys only.
  Keep each page's tasks about that page. `game.js` runs it on the phone, on the computer (`device: "desktop"`), or
  on either (`device: "either"`): the learner chooses, the choice is always in view, and it's kept in that lesson's
  save only (Kolibri and Moodle keep each package's save apart, so don't build saving across lessons).
- Lessons for what's the same on a phone and a computer (the internet, safety) are "either" lessons in their own
  units, with a hint for each device (`hint(state, kind)`) and words for each where they differ (`{ phone, desktop }`).
  Device-only skills (touch, the mouse, files on each, settings) get a lesson for each device.
- Words for things on the devices are the most common worldwide, as on US-English devices: Flashlight, Trash,
  Minimize, and Maximize (not Minimise). Phones and computers set to other kinds of English (UK, Indian, and
  often West African) say Torch and Bin, and Windows says Recycle Bin, so wherever learners meet one of these in a
  lesson's words or tasks, name both: "flashlight (or torch)", "the Trash (or Bin)". The pretend devices show one. A
  task's `hint(state)` is what "Show me" rings (a target, or `{ target, action, text, ... }` saying what to do
  with it), and the play steps (tests/kolibri_play.py) follow it, so every task needs one that leads all the way.
- Made-up names for companies and services: Faya brands (Faya Mobile, Faya Pay ...) and our own games (Plenty Heaps,
  Bobo na Mi ...), never a real company, bank or mobile money service. Real websites whose real pages we show keep
  their real names (Wikipedia, Wiktionary, Vikidia, Internet-in-a-Box). Money is the kola (KL), a made-up currency; places, when
  needed, are made up too, modelled on Sierra Leone and other West African countries. Phone numbers have 555 in them.
- Never name a syllabus, a class or a term in lessons ("Computer Literacy SSS1 Term 2"): lessons serve several
  subjects and countries, and syllabi change.
- `web/<language>/` is the pretend browser's pages, by address. Real pages come only from the lists in
  `tools/web-pages/` (the "Update web pages" workflow runs `make.py`; this workspace can't reach the sites): never
  edit their words, and only list pages whose licence lets us share them. Pages written by hand have no
  `<meta name="generator">`, so the tool leaves them alone. Packages other than Using a browser leave `web/` out.
- `practice/` is the Mouse and touchpad and Touch screens lessons: `pointer-practice.js` is the game (no edugame.js,
  so others can use it; words under `pp.`, and `tp.` for touch), `practice.js` runs it as the package whose config
  has `practice: "pointer"` or `practice: "touch"`. It counts
  outcomes, never which device or method did them: never ask for a particular button, finger, or direction.
- `devices/` (Edugame Devices) must never depend on the lessons or on edugame.js: it gets its words through
  `opts.t`, under `devices.` in `lang/`. It has its own README, CHANGELOG and version (`EdugameDevices.version`),
  and will move to its own repository (edugame-devices) when a second game uses it. Bump its version too when it
  changes.
- Versions are 0.x.y.
