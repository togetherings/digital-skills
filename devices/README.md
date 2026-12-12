# Edugame Devices

Pretend devices for lessons: a phone that works like most Android phones, and a computer (a desktop or a laptop)
that works like most computers. Plain JavaScript and CSS, no
libraries, nothing loaded from other servers, so it works offline, in Kolibri's sandboxed frame, and on old
phones. It lives in Faya Digital Skills for now, and will move to a repository of its own (`edugame-devices`) when a
second game uses it. Nothing here knows about the lessons.

Version 0.4.0 (`EdugameDevices.version`). MIT licence; the icons are our own.

## Using it

```html
<link rel="stylesheet" href="devices/phone.css">
<div id="phone" style="width: 21rem; height: 40rem"></div>
<script src="devices/icons.js"></script>          <!-- first: icons, EdugameDevices.h, and the version -->
<script src="devices/phone.js"></script>
<script src="devices/apps/messages.js"></script>   <!-- the apps the lesson needs -->
<script src="devices/web.js"></script>            <!-- for real web pages in Browser -->
<script src="devices/apps/browser.js"></script>
<script src="devices/apps/settings.js"></script>
<script src="devices/apps/pay.js"></script>
```

```js
var phone = EdugameDevices.phone(document.getElementById("phone"), { t: EduGame.t, scenario: { pin: "2580" } });
phone.on(function (event, state) {
  if (event.type === "app.open" && event.app === "messages") { /* the learner opened Messages */ }
});
phone.highlight(function (state) { return state.locked ? "lock" : "app:messages"; });   // "Show me"
phone.reset(scenario);      // start again, with another scenario
```

The phone fills the element it's put in: give that a width and a height (about 1 by 2). Sizes are in rem.

| Method | Does |
| --- | --- |
| `on(fn)`, `off(fn)` | `fn(event, state)` after everything that happens |
| `state()` | `{ locked, pinPad, pinEntered, view, app, shade, recents, settings, dialog, appState }`; `view` is `lock`, `home`, `drawer`, `recents` or `app` |
| `reset(scenario)` | a fresh phone |
| `highlight(target or fn)` | a pulsing ring round `[data-target=...]`; a function gets the state after every change. `null` takes it away |
| `open(app, args)`, `press("back" / "home" / "recent")`, `set(key, value)` | for setting up a task |
| `refresh()` | draws everything again, after the language changes |

## Scenarios

What's on the phone. Everything is optional; the words in it are already in the learner's language.

```js
{
  pin: "2580", locked: true, time: "09:41", date: "Monday 14 June", battery: 78,
  network: "Faya Mobile", wifiName: "Faya Home", deviceName: "Faya A1",
  settings: { wifi: false, data: true, airplane: false, torch: false, dark: false },
  dock: ["phone", "messages", "browser", "camera"],
  home: ["clock", "gallery", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"],
  only: [...],                                   // the apps in All apps (default: every app loaded)
  notifications: [{ id, app, title, text, open: { thread: "aminata" } }],
  recents: ["browser"],                          // apps already open (the first is the latest)
  open: { app: "messages", args: { thread: "aminata" } },   // start in an app (unlocked phones only)
  messages: { threads: [{ id, name, unread, messages: [{ me, text, time, link: { label, url } }] }] },
  browser: { bookmarks: [url], pages: { url: { title, secure, blocks: [{ h }, { p }, { note }, { warn },
             { link, to }, { button, id, to }, { field, id, secret }] } } },
           // or, with no pages, real web pages from opts.web: { home, insecure, start, shortcuts } (below)
  pay: { balance: "KL 412", items: [{ text, amount, time }] }
}
```

## Events

| Event | Details |
| --- | --- |
| `lock.swipe`, `pin.wrong`, `unlock` | the lock screen |
| `nav.back`, `nav.home`, `nav.recent` | the three buttons (`ignored: true` while locked) |
| `shade.open`, `shade.close`, `notification.tap` `{id, app}` | the notification panel |
| `drawer.open`, `app.open` `{app, from}`, `app.close` `{app}`, `recents.clear` | apps; `from` is `home`, `recents`, `notification` or `setup` |
| `setting.change` `{key, value, from}` | `from` is `tile` (quick settings) or `settings` |
| `message.open`, `message.send` `{text}`, `message.delete` `{thread}`, `link.tap` `{url}` | Messages |
| `page.open` `{url, found}`, `page.type` `{url, id}`, `page.button` `{url, id, filled}` | Browser, with made-up pages (with real ones: as the computer's browser, below, and `tabs.open`, `menu.open`, `link.menu` `{url}`) |
| `settings.page` `{page}`, `pay.open` | Settings, Faya Pay |

## Targets

What `highlight` can ring (`data-target`): `lock`, `pin:0` to `pin:9`, `pin:del`, `status-bar`, `nav:back`,
`nav:home`, `nav:recent`, `all-apps`, `app:<id>`, `tile:<setting>`, `note:<id>`, `shade-close`, `card:<app>`,
`close:<app>`, `clear-all`, `app-back`, `thread:<id>`, `thread-delete`, `msg-link`, `reply`, `send`, `dialog:cancel`,
`dialog:delete`, `address`, `bookmark:<url>`, `page-link:<id>`, `page-button:<id>`, `field:<id>`, `settings:<page>`,
`toggle:<setting>`, `balance`.

## Apps

`messages`, `browser`, `settings`, `pay` (Faya Pay), and apps that are there to find, open, switch to and close:
`phone`, `camera`, `gallery`, `clock`, `store` (Faya Store), `plenty-heaps`, `bobo-na-mi`. Another game can add its
own:

```js
EdugameDevices.registerApp({
  id: "calculator", name: "devices.app.calculator", icon: "calculator", color: "#3949ab",
  open: function (ctx, args) {
    // ctx: t, h (makes elements), icon, data (scenario.calculator), settings(), set(key, value),
    //      emit(type, details), render(), open(app, args), dialog(text, buttons), say(text), scenario
    var el = ctx.h("div", { "class": "egd-app" }, [ ... ]);
    return { el: el, back: function () { return false; }, show: function (args) {}, redraw: function () {},
             state: function () { return {}; } };
  }
});
```

`back()` returns true when the app went back a step itself (false: the phone goes home).

## Words

The phone asks for its words through `opts.t(key, vars)`, keys starting `devices.`: `devices.phone.*`,
`devices.nav.*`, `devices.tile.*`, `devices.app.*`, `devices.messages.*`, `devices.browser.*`, `devices.settings.*`,
`devices.pay.*`. Faya Digital Skills keeps them in its `lang/*.json`.

## Made up, on purpose

Brands are Faya ones or our own games' (never a real company, bank, or mobile money service), and the system is
"Faya OS". It looks like Android in general, not like any one maker's phone. The buttons are the three-button
navigation: a real phone's edge swipes would leave Kolibri.

## The computer

```html
<link rel="stylesheet" href="devices/desktop.css">
<div id="pc" style="width: 48rem; height: 30rem"></div>
<script src="devices/icons.js"></script>
<script src="devices/desktop.js"></script>
<script src="devices/apps/desktop-files.js"></script>   <!-- Files and the Bin -->
<script src="devices/apps/desktop-notes.js"></script>   <!-- Notes, Photos, Settings, and games to open -->
<script src="devices/web.js"></script>                  <!-- before the browser -->
<script src="devices/apps/desktop-browser.js"></script> <!-- the web browser -->
```

```js
var pc = EdugameDevices.desktop(document.getElementById("pc"), { t: EduGame.t, scenario: { ... } });
```

It has the same methods as the phone (`on`, `off`, `state`, `reset`, `highlight`, `refresh`, `open`, `set`), and
`fs()`, the pretend files. It looks like computers in general, not one maker's: icons on the desktop, a taskbar
along the bottom with the app menu at its left, and windows with minimise, maximise (restore), and close at the
top right; a window moves by its title bar. Any way of clicking works: a mouse, a touchpad, Enter on the keyboard,
the menu key or Shift+F10 for a right-click, and on a touch screen a double tap to open and touch and hold for a
right-click. Lay it out wider than tall; a window made while the computer is hidden gets its size once it shows.

### Scenarios

```js
{
  time: "10:30",
  icons: ["files", "notes", "settings", "bin"],            // on the desktop
  settings: { background: "blue", dark: false },         // background: blue, green or sunset
  files: { Documents: { "Price list": { type: "text", text: "..." }, Shop: {} }, Pictures: {}, Downloads: {} },
  bin: [{ name: "Letter", from: "Documents", item: { type: "text", text: "..." } }],
  open: [{ app: "files", args: { place: "Documents" }, min: false, max: false }],
  only: [...]                                            // the apps in the app menu (default: all)
}
```

A file's type is `text` (Notes opens it), `image` (Photos), or `doc` (nothing here opens it). A folder is an object
with no type. Names are what learners see, so a lesson writes them in the learner's language; `Documents`,
`Pictures`, and `Downloads` keep these names inside, and Files shows them translated.

### State and events

`state()` is `{ menu, contextMenu, dialog, selected, focus, settings, windows: [{ app, min, max, x, y }], apps:
{ files: { place, selected, renaming, clipboard, items }, notes: { path, length, text, dirty, asking } },
files, bin }`. `contextMenu` says what the open right-click menu is for: `desktop`, `icon:<app>`, `item`,
`folder`, or `bin-item`.

| Event | Details |
| --- | --- |
| `app.open` `{app, from}` | `from`: `desktop`, `menu`, `taskbar`, `files`, `desktop-menu`, or `setup` |
| `window.focus` `{app, from}`, `window.min`, `window.max`, `window.restore`, `window.move` `{dx, dy}`, `window.close` | windows; `from` is `taskbar`, `click`, `button`, or `title` |
| `menu.open`, `menu.close`, `menu.context` `{for}`, `dialog.open`, `icon.select`, `setting.change` `{key, value}` | the desktop |
| `files.open` `{place}`, `files.select`, `files.cut`, `files.copy` | Files |
| `folder.create`, `file.rename` `{from, to, name}`, `file.move` `{from, to}`, `file.copy`, `file.delete` `{path}`, `file.restore`, `file.save`, `bin.delete`, `bin.empty` | the pretend files |
| `note.type`, `note.save` `{path}` | Notes |

### Targets

`desktop`, `icon:<app>`, `menu-button`, `menu-app:<app>`, `task:<app>`, `win:<app>:title`, `win:<app>:min`,
`win:<app>:max`, `win:<app>:restore`, `win:<app>:close`, `ctx:<choice>` (`open`, `cut`, `copy`, `rename`,
`to-bin`, `paste`, `new-folder`, `restore`, `delete-forever`, `background`, `files`), `dialog:<button>` (`ok`,
`cancel`, `save`, `empty`, `delete`, `dont-save`), `files-back`, `files-up`, `files-path`, `files-main`,
`files-new-folder`, `files-empty-bin`, `place:<Home|Documents|Pictures|Downloads|@bin>`, `item:<name>`,
`bin-item:<name>`, `rename`, `note-text`, `notes-new`, `notes-save`, `save-name`, `bg:<colour>`, `toggle:dark`.
A lesson's hint can say what to do with its target too: `{ target, action: "double" | "right" | "type" | "drag" |
"ctrl-click" | "hold", text, enter, to, by }`; the ring goes round the target, on the phone and on the computer.

### The web browser

The phone's Browser (`devices/apps/browser.js`) shows the same pages when the scenario gives it no made-up pages:
the address bar at the top, Home, the tabs button (a square with the number of tabs; it opens the list of tabs, with
New tab and each tab's ×), and the menu (Forward, Reload, New tab). The phone's Back button goes back a page, and
touch and hold on a link (or a right-click) opens its menu: Open link in new tab, Open link. Give the phone
`opts.web` too. Its events are the computer browser's (below); `state().appState` is the same as the computer's
`state().apps.browser`, with `view` (`page` or `tabs`), `menu`, and `linkMenu` (the link whose menu is open). Its
targets are the computer browser's, and `tabs-button`, `browser-menu`, `menu:forward`, `menu:reload`, and
`menu:new-tab`; the phone's own `nav:back` is Back.

`devices/web.js` and `devices/apps/desktop-browser.js` give the computer a browser: tabs, Back, Forward, Reload,
Home, and the address bar, with a lock or "Not secure". Links open in the same tab, or in a new one with a middle
click, Ctrl+click, or the link's right-click menu; the address shows at the bottom while the pointer is on a link.

Pages are plain HTML files, which the game hands over as `opts.web` when it makes the computer:

```js
web: {
  has(url),     // is there a page at this address?
  load(url),    // a Promise of its HTML
  asset(url),   // the file a picture at this address is in
  rebase(url)   // optional: [from, to] for a page seen at another address (a server's copy of Wikipedia)
}
```

A page is never put in a frame: `EdugameDevices.web.render` parses it with the browser's own parser and keeps only
headings, paragraphs, lists, tables, links, pictures, and form fields (no scripts, styles, or outside requests), so
a lesson sees every link and button. `EdugameDevices.web.fileFor(url)` is where a page is kept: its host and path
(`simple.wikipedia.org/wiki/Cassava`), with `: * ? " < > | \` as `~`. A page the game doesn't have says so.

`scenario.browser = { home, insecure: [hosts that are http], start, shortcuts: [{ title, url }] }` (shortcuts are
on a new tab). `state().apps.browser` is `{ tabs: [{ url, title }], active, url, canBack, canForward, links }`,
`links` being the page's links to other pages the game has.

| Event | Details |
| --- | --- |
| `page.open` | `{url, tab, found, title, from}`; `from`: `link`, `address`, `back`, `forward`, `reload`, `home`, `shortcut`, `switch`, or `setup` |
| `link.tap` | `{url, newTab}` |
| `tab.new` `{tab, from}`, `tab.switch` `{tab}`, `tab.close` `{tab}` | tabs |
| `page.button` | `{url, id, filled}`: a button on a page (forms never really send) |

Targets: `tab:<n>`, `tab-close:<n>`, `tab-new`, `browser-back`, `browser-forward`, `browser-reload`,
`browser-home`, `address`, `link:<address>`, `shortcut:<address>`, `ctx:open-link`, `ctx:new-tab`.

### Apps

`files` (with `bin`, which opens Files at the Trash), `browser`, `notes`, `photos`, `settings`, and the games `plenty-heaps` and
`bobo-na-mi`. Another game adds its own with `EdugameDevices.registerDesktopApp({ id, name, icon, color, width,
height, open(ctx, args) })`; `ctx` has `t`, `h`, `icon`, `bindItem` (clicks, double-clicks, and right-clicks done
any way), `fs`, `settings()`, `set`, `emit`, `render`, `open`, `menu(x, y, for, items)`, `dialog({ text, field,
buttons })`, `say`, and `closeMe`. `open` returns `{ el, title(), show(args), redraw(), close(), state() }`;
`close()` returning false keeps the window (Notes asks about unsaved changes).
