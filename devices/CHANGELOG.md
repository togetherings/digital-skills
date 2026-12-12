# Edugame Devices changelog

## 0.5.0

- The phone's About phone shows the Android version and the maker's look (scenario `android`, `makerLook`), like a
  real phone: Android underneath, with the maker's own look on top.
- The computer's Settings has About this computer (its name, system, memory, and storage; scenario `about`), and
  sends `settings.page` `{page: "about"}` when it's opened.

## 0.4.0

- The phone's Browser shows real web pages from the game (`opts.web`, as the computer's does) when the scenario
  has no made-up pages: the address bar, Home, the tabs button (with the number of tabs) and the list of tabs, the
  menu (Forward, Reload, New tab), Back with the phone's Back button, and a link's menu on touch and hold (or a
  right-click): Open link in new tab. Its events are the computer's browser's.
- The phone's "Show me" takes `{ target, action }` too, as the computer's does.
- Icons: more, tabs, plus.
- Words: Flashlight, Trash, Minimize, and Maximize in English; "isn't on this pretend device" for a missing page.

## 0.3.0

- The computer's web browser: tabs, Back, Forward, Reload, Home, the address bar (with a lock or "Not secure"), links
  that open here or in a new tab (middle click, Ctrl+click, or the right-click menu), the address of a link at the
  bottom, and a page for addresses it doesn't have.
- `EdugameDevices.web`: plain HTML pages from the game, shown inside the device with only what reading needs.

## 0.2.0

- The computer (`EdugameDevices.desktop`): desktop icons, the app menu, the taskbar, and windows that minimise,
  maximise, restore, move, and close; right-click menus and dialogs; and pretend files and folders, with Files
  (places, Back and Up, new folders, renaming, cut, copy, and paste, dragging onto folders and the Bin, the keys F2,
  Delete, and Ctrl+X, C, and V), the Bin (restore, delete for good, empty), Notes (saving into Documents), Photos,
  Settings (background and dark theme), and two games to open. Any mouse, touchpad, keyboard, or touch.
- `EdugameDevices.h` moved to `icons.js`, which every device loads first; the version is there too.

## 0.1.0

- The first version: a phone with a lock screen and PIN, home screen, All apps, the three buttons, Recent apps,
  the notification panel with quick settings, and dialogs; Messages, Browser (made-up pages), Settings (network,
  display, about), Faya Pay, and apps to find and open. Taps, swipes, keys, and screen readers; light and dark;
  events and a "Show me" ring for lessons.
