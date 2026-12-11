# Edugame Devices

Pretend devices for lessons: for now a phone that works like most Android phones. Plain JavaScript and CSS, no
libraries, nothing loaded from other servers, so it works offline, in Kolibri's sandboxed frame, and on old
phones. It lives in Faya Digital Skills for now, and will move to a repository of its own (`edugame-devices`) when a
second game uses it. Nothing here knows about the lessons.

Version 0.1.0 (`EdugameDevices.version`). MIT licence; the icons are our own.

## Using it

```html
<link rel="stylesheet" href="devices/phone.css">
<div id="phone" style="width: 21rem; height: 40rem"></div>
<script src="devices/icons.js"></script>
<script src="devices/phone.js"></script>
<script src="devices/apps/messages.js"></script>   <!-- the apps the lesson needs -->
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
| `page.open` `{url, found}`, `page.type` `{url, id}`, `page.button` `{url, id, filled}` | Browser |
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
