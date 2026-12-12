# Changelog

## 0.6.0

- The course plan, in [docs/DESIGN.md](docs/DESIGN.md): the units, every lesson in order (done and to come), and
  the decisions behind them.
- Units with short names, in a new order: Phones, Computers, The internet, Safety.
- Two new lessons: **Kinds of phones** (smartphones, feature phones, basic phones, and tablets; Android, iOS, and
  KaiOS; About phone) and **Kinds of computers** (desktops, all-in-ones, laptops, mini PCs, and servers; Windows,
  Linux, macOS, and ChromeOS; About this computer). Their questions have pictures to choose from.
- Lessons renamed for what they teach, with new package ids to match: Touch screens (was Touch practice), Home
  screen and buttons (Phone first steps), Mouse and touchpad (Mouse and touchpad practice), Desktop and windows
  (Computer first steps), and Files on a computer (Files and folders). Saves and scores under the old ids aren't
  kept.
- The phone lessons say they work on Android tablets too.
- Edugame Devices 0.5.0: About phone shows the Android version and the maker's look; the computer's Settings has
  About this computer.

## 0.5.0

- Learn and practise together: each Learn page now has its own tasks to try right there, under its words, with
  "Show me". The separate Practise part is gone; the Check is as before. A task done wrong (like tapping a scam
  link) can be tried again, and a wrong answer is explained.
- **Touch practice**, a game of its own (under Using a phone): tap, double tap, touch and hold, drag, scroll, swipe,
  pinch to zoom (an extra), and all together. A mouse works too.
- **Using a browser** works on a phone or a computer, in a new group, **Using the internet**. The lesson shows
  which device it's on, guesses from the screen (touch or not), and keeps the learner's choice.
- New tasks on the Learn pages: All apps (Phone first steps); choosing an icon, the desktop's right-click menu, the
  app menu, and moving a window (Computer first steps); a new folder, moving a file, and the Trash and back (Files
  and folders); the address bar, switching tabs, and a link in a new tab (Using a browser).
- Words: Flashlight, Trash, Minimize, and Maximize on the pretend devices. A device's words follow its language
  setting, so the lessons' words and tasks always give both names: "the flashlight (or torch)", "the Trash (or
  Bin)", and the Recycle Bin.
- Edugame Devices 0.4.0: the phone's Browser shows real web pages, with tabs.

## 0.4.0

- **Using a browser**, a lesson on the pretend computer: web addresses, links, Back and Forward, the address bar,
  secure and not secure pages, and tabs (middle click and Ctrl+click), on real pages from Simple English Wikipedia
  (Vikidia in French) and an Internet-in-a-Box home page, with the server's copy of Wikipedia.
- Real web pages: `tools/web-pages` and the "Update web pages" workflow fetch them from their lists, with their
  licences and credits, into `web/`.
- Edugame Devices 0.3.0: the computer's web browser.
- Edugame Kit 0.6.3 (HTML pages in content folders).

## 0.3.0

- Two lessons on the pretend computer, under Using a computer: **Computer first steps** (the desktop, the app menu,
  the taskbar, windows, the mouse's buttons, middle click and Ctrl+click) and **Files and folders** (folders, new
  folders, renaming, moving, the Bin, and saving a note). Both in English and French.
- Edugame Devices 0.2.0: the computer.
- Edugame Kit 0.6.2 (the build and the website), and its newer site menu.

## 0.2.0

- Mouse and touchpad practice, a game of its own (a package, under Using a computer): point, click, double-click,
  right-click, drag, scroll, middle-click (an extra: the wheel, a three-finger tap, or Ctrl+click), and all
  together. It asks whether the learner uses a mouse, a touchpad, or both, and explains each level for that. Any
  way of doing each thing counts.

## 0.1.0

- The first version: two lessons, Phone first steps and Scam or not?, each in Learn, Practise, and Check (80%
  passes), in English and French.
- Edugame Devices 0.1.0, the pretend Android phone the lessons use (`devices/`).
