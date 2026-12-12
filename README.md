# Faya Digital Skills

**[Play it](https://togetherings.github.io/digital-skills/)** · [Download Faya Digital Skills](https://github.com/togetherings/digital-skills/releases/latest)

Lessons for using phones and computers, on a pretend phone that works like a real Android phone and a pretend
computer: first steps on each, files and folders, using a web browser, and spotting scams, with practice games for
touch screens and for a mouse or touchpad. Made for learners in West Africa, but not for one country
or one syllabus.

A Scored Game made with [Edugame Kit](https://github.com/togetherings/edugame-kit): one zip works in Kolibri
(through Kolibri Studio, with Edugame Hub scoreboards for Scored Games), in Moodle and other SCORM 1.2 learning
systems, and unzipped on RACHEL.

## How it plays

Each lesson is a package (its own zip in Kolibri), in two parts. **Learn**: short pages, each with its own tasks to
try right there on the phone or computer beside it ("Show me" rings what to tap next), so nothing is forgotten
between learning a thing and trying it. Then the **Check** (scored: 80% passes). A task in the check counts when
it's done without Show me, without skipping, and without the mistake it watches for, like tapping a scam link.

Lessons about what's the same on a phone and a computer (The internet, and later Safety) work on
either: the lesson shows which one it's on at the top of each page ("Learn it on: A phone / A computer"), starts
on the phone on a touch screen and on the computer otherwise, and keeps the learner's choice in that lesson's save.
Kolibri and Moodle keep each lesson's save apart, so each lesson guesses again; the choice is always in view to
change.

The lessons, by unit (the whole plan, with the lessons still to come, is in [docs/DESIGN.md](docs/DESIGN.md)):

| Lesson | Unit | What it teaches |
| --- | --- | --- |
| Kinds of phones | Phones | Smartphones, feature phones, basic phones, and tablets (most of the Phones unit works on a tablet too); Android, iOS, and KaiOS; About phone |
| Touch screens | Phones | Tap, double tap, touch and hold, drag, scroll, swipe, pinch to zoom (an extra), and all together, in levels |
| Home screen and buttons | Phones | Unlock with a PIN, open apps, all apps, Back, Home, Recent apps, the notification panel and quick settings, Settings |
| Kinds of computers | Computers | Desktops, all-in-ones, laptops, mini PCs like the Raspberry Pi, and servers; Windows, Linux, macOS, and ChromeOS; About this computer |
| Mouse and touchpad | Computers | Point, click, double-click, right-click, drag, scroll, middle-click (an extra), and all together, in levels |
| Desktop and windows | Computers | The desktop, double-clicking, the app menu, the taskbar, windows (minimize, maximize, restore, move, close), the mouse's buttons (middle click, and Ctrl+click), and the desktop's right-click menu |
| Files on a computer | Computers | Folders and places, Back and Up, new folders, renaming, moving (dragging, cut and paste), the Trash, and saving a note |
| Using a browser | The internet | On a phone or a computer: web addresses, links, Back and Forward, the address bar, secure and not secure pages, and tabs (touch and hold, middle click, or Ctrl+click for a new tab), on real pages from Wikipedia (Vikidia in French) and an Internet-in-a-Box home page |
| Scam or not? | Safety | Signs of a scam in messages and web pages, deleting one without tapping its link, checking in the real app |

**Mouse and touchpad** asks first what the learner points with (a mouse, a touchpad, or both) and explains
each level for that. It counts what was done, never how: a tap on a touchpad is a click, a double-click is as quick
as the computer's own setting asks, any right-click opens the menu (a button, a two-finger tap, or Ctrl+click on a
Mac), either scrolling direction works, and Ctrl+click counts as a middle click for anyone without a wheel to press.
Each level is a scoreboard (how much went right the first time, and the time); finishing All together completes it.
On a touch screen it says so, and taps, double taps, and touch and hold work. The game is in `practice/`, and needs
nothing else, so other games can use it too.

**Touch screens** is the same game for touch screens (`set: "touch"`, words under `tp.`). It asks nothing first.
A mouse works too, so it can be tried on a computer: a click is a tap, pressing and holding the button (or a
right-click) is touch and hold, dragging sideways swipes, and Ctrl and the wheel (or a touchpad's pinch) zoom.

Companies and services on the devices are made up (Faya ones); real websites whose real pages we show keep their
real names (Wikipedia, Wiktionary, Vikidia, Internet-in-a-Box). Words for things on the devices follow the most
common names worldwide (Flashlight, Trash, Minimize). A device's words follow its language setting (English (US)
says Flashlight and Trash; UK English, and phones set to West African English, often say Torch and Bin; Windows
says Recycle Bin), so the lessons always name both: "the flashlight (or torch)", "the Trash (or Bin)". Everything else on the phone is made up: Faya brands (Faya Mobile, Faya Pay ...), our own games (Plenty Heaps, Bobo na
Mi), West African first names, phone numbers with 555 in them, and the kola (KL), a made-up currency.

## Real web pages

`web/<language>/` holds the pages the pretend browser shows, kept by their address
(`web/en/simple.wikipedia.org/wiki/Cassava.html`):

- **Real pages** (Simple English Wikipedia and Wiktionary; Vikidia and the French Wiktionary) come from the lists in
  `tools/web-pages/en.txt` and `fr.txt`. To add or remove one, edit the list on GitHub: on a branch, the "Update web
  pages" workflow fetches the pages and adds them to the branch. To bring every page up to date, run that workflow
  from the Actions tab on main: it opens a pull request. Their words are never changed; the tool
  (`tools/web-pages/make.py`) only leaves out what doesn't work offline or isn't reading (edit links, navigation
  boxes, scripts), keeps up to three small pictures, and adds a footer saying where the page is from, when, and
  under what licence. Only pages whose licence lets us share them go on the lists.
- **Pages written by hand**, like the Internet-in-a-Box home page (`web/*/box.lan/`), are ours. A real server's
  page may look different.

The real pages and their pictures keep their own licences (CC BY-SA for the text; each picture's is in the page's
footer), not the game's MIT licence. Only the Using a browser package carries them.

## The pretend phone: Edugame Devices

`devices/` is the phone and the computer, written so other games can use them too (a calculator lesson, say): it knows nothing about
these lessons. See [devices/README.md](devices/README.md). It will move to a repository of its own when a second
game needs it.

## Languages

English, Français. Every word is in `lang/<code>.json`; `edugame translate . es` adds a language to translate.

## Download Faya Digital Skills

Anyone can use it: download the latest zip from the [releases](https://github.com/togetherings/digital-skills/releases/latest).

- **Kolibri**: upload it to a channel in Kolibri Studio as an HTML5 app.
- **Moodle** and other learning systems: add it as a SCORM package.
- **RACHEL**: unzip it into the modules folder.

## Working on it

```bash
pip install git+https://github.com/togetherings/edugame-kit
edugame preview .                  # play it on the kit's test page
edugame check .                    # problems, and missing words
python -m tests.e2e_browser        # the browser test (pip install playwright)
edugame kolibri-test .             # play it in a real Kolibri (pip install kolibri playwright)
edugame build . -o dist            # the zip
```

On GitHub, the **Build** workflow checks, builds and plays the game on every pull request and every change to
`main`, and attaches the zips to each release. A pull request that changes only documents skips the slow checks.

### Setting up the repository (once)

- **Settings > Pages > Source: GitHub Actions**, for the game's web page.
- **Settings > General > Pull Requests: Automatically delete head branches.**
- **Settings > Rules > Rulesets > New ruleset > Import a ruleset**: `protect-main.json` from Edugame Kit's
  [docs/rulesets](https://github.com/togetherings/edugame-kit/tree/main/docs/rulesets). Changes then reach `main`
  only through pull requests, once **Checks passed** passes.

## Releasing

Bump `version` in `edugame.json`, add a section to `CHANGELOG.md`, and merge. Then **Releases > Draft a new
release** with a tag like `v0.1.0` that matches the version: the zips are attached to it.
