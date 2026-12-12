"""
The game's browser test: plays it in Chromium on Edugame Kit's test page, which pretends to be a learning
system (Kolibri). The Build workflow runs it (game.yml's "browser-tests" input):

    python -m tests.e2e_browser [--screenshots DIR] [--only part,part]

Needs Edugame Kit and Playwright: pip install playwright && python -m playwright install chromium.
Each lesson is a package, so each is served on its own, as a learner gets it. It checks every language opens and
fits a phone, every word can be read in both themes (the page's and the pretend phone's), the phone's taps,
swipes, and keys, each Learn page's tasks and the Check in each lesson (Using a browser on a phone and on a
computer), Show me, mistakes, every level of Mouse and touchpad practice (and touch) and of Touch practice, the play
steps in tests/kolibri_play.py, and the website's menu. It fails on any error or warning in the browser.
"""
import argparse
import json
import os
import sys

from playwright.sync_api import sync_playwright

from edugame import project, testing

from tests import kolibri_play
from tests.kolibri_play import DONE, WORK

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = project.load(ROOT)
LEARN = "!document.getElementById('learn').hidden"
AFTER = "!document.getElementById('after').hidden"


def shot(page, shots, name):
    if shots:
        page.screenshot(path=os.path.join(shots, name + ".png"))


class Play:
    """kolibri_play's `game`, on a frame of the test page."""

    def __init__(self, page, frame, package):
        self.page, self.frame, self.package, self.data = page, frame, package, {}

    def js(self, expression):
        return self.frame.evaluate(expression)

    def wait_for(self, expression, timeout=30):
        try:
            self.frame.wait_for_function(expression, timeout=timeout * 1000)
            return True
        except Exception:
            return False

    def click(self, selector):
        self.frame.locator(selector).first.click()

    def tap(self, target):
        """Taps something on the pretend phone, by its data-target."""
        self.click('#phone [data-target="%s"]' % target)

    def text(self, selector):
        return self.frame.locator(selector).first.inner_text()

    def check(self, condition, what):
        assert condition, what


def open_lesson(page, server_for, lesson, lang=None):
    """A lesson as a learner gets it: its own package, fresh."""
    frame = testing.open_game(page, server_for(lesson), lang=lang)
    game = Play(page, frame, lesson)
    game.wait_for(LEARN)
    return game


CONTRAST = """() => {
  function rgb(c) { var m = c.match(/[\\d.]+/g).map(Number); return m.length > 3 && m[3] === 0 ? null : m.slice(0, 3); }
  function lum(c) { return c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
    .reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function back(el) { for (; el; el = el.parentElement) { var b = rgb(getComputedStyle(el).backgroundColor); if (b) return b; } return [255, 255, 255]; }
  var bad = [];
  document.querySelectorAll("button, span, p, li, h1, h2, h3, strong, label").forEach(function (el) {
    var own = Array.prototype.some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
    if (!own || !el.offsetParent || el.closest('.egd-sr, [disabled]')) return;
    var a = lum(rgb(getComputedStyle(el).color)), b = lum(back(el));
    var ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) bad.push(el.textContent.trim().slice(0, 30) + " (" + ratio.toFixed(1) + ")");
  });
  return bad;
}"""


def check_languages(page, server_for, shots):
    """Each language opens on the lesson's first Learn page, the page says which it is, and it fits a phone."""
    for code in GAME.languages:
        game = open_lesson(page, server_for, "home-screen-and-buttons", lang=code)
        assert game.js("document.documentElement.lang") == code, code
        shot(page, shots, "learn-%s" % code)
        page.set_viewport_size({"width": 390, "height": 800})
        assert testing.fits(game.frame), "%s: the game is wider than a phone" % code
        page.set_viewport_size({"width": 1100, "height": 900})


def phone_views(game):
    """Visits the phone's views, and returns the words on each that are hard to read."""
    bad = []

    def look(name):
        bad.extend("%s: %s" % (name, b) for b in game.js(CONTRAST))
    look("lock")
    game.tap("lock")
    look("pin")
    for d in "2580":
        game.tap("pin:" + d)
    look("home")
    game.tap("status-bar")
    look("notification panel")
    game.tap("note:aminata")
    look("messages")
    game.tap("nav:home")
    game.tap("all-apps")
    look("all apps")
    game.tap("app:settings")
    game.tap("settings:network")
    game.tap("toggle:wifi")
    look("settings")
    game.tap("nav:home")
    game.tap("app:browser")
    game.tap("bookmark:news.faya")
    look("browser")
    game.tap("nav:recent")
    look("recent apps")
    return bad


def check_themes(page, server_for, shots):
    """Every word on the page and on the pretend phone stands out from what's behind it (4.5:1): the page in both
    of its themes, and the phone in both of its own."""
    for theme in ("light", "dark"):
        game = open_lesson(page, server_for, "home-screen-and-buttons")
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        bad = ["learn: %s" % b for b in game.js(CONTRAST)]
        bad += phone_views(game)
        shot(page, shots, "phone-%s" % theme)
        game.js("dsGame.device().set('dark', true)")
        bad += ["phone dark: %s" % b for b in game.js(CONTRAST)]
        game.tap("card:browser")
        bad += ["phone dark browser: %s" % b for b in game.js(CONTRAST)]
        shot(page, shots, "phone-dark-in-%s" % theme)
        game = open_lesson(page, server_for, "scam-or-not")
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        game.click("#learn-skip")
        game.wait_for(WORK)
        bad += ["scam check: %s" % b for b in game.js(CONTRAST)]
        shot(page, shots, "scam-check-%s" % theme)
        assert not bad, "%s theme: hard to read: %s" % (theme, ", ".join(bad))


def learn_and_try(page, server_for, shots):
    """Home screen and buttons the whole way: every Learn page, with its own tasks right there (the ring showing the way),
    then the check."""
    game = open_lesson(page, server_for, "home-screen-and-buttons")

    def each(game, n):
        assert game.text("#learn-progress") == "Page %d of 5" % n, game.text("#learn-progress")
        tasks = game.js("!document.getElementById('try-box').hidden")
        assert tasks == (n > 1), "page %d: tasks to try: %s" % (n, tasks)
        if n == 2:
            assert game.js("document.querySelector('#phone .egd-glow') !== null"), "the page's task shows the way with a ring"
            shot(page, shots, "learn-try-ring")
        if n == 4:
            assert game.js("document.querySelectorAll('#learn-text .nav-icon').length") == 3, "the three buttons drawn"
            assert game.text("#try-progress") == "1 of 2", game.text("#try-progress")
            shot(page, shots, "learn-buttons")
    pages = kolibri_play.do_learn(game, each)
    assert pages == 5
    game.wait_for(WORK)
    assert "Check" in game.text("#phase")
    assert game.js("document.querySelector('#phone .egd-glow') === null"), "no ring in the check"
    while not game.js(DONE):
        said = kolibri_play.do_task(game)
        assert said == "✓ Well done!", said
        game.click("#go-on")
    assert "100%" in game.text("#result"), game.text("#result")
    assert game.js("document.getElementById('next-lesson').hidden"), "no website here: no Next lesson button"
    assert game.text("#next-name") == "Next lesson: Kinds of computers", game.text("#next-name")
    shot(page, shots, "done")
    cmi, record = testing.saved(page, GAME.id)
    assert record["home-screen-and-buttons"][0] == 100, record


def gestures(page, server_for, shots):
    """Swipes and keys work as well as taps: swipe up to unlock, the PIN typed on a keyboard (wrong, then right),
    swipe down for the notification panel, and Back closes it."""
    game = open_lesson(page, server_for, "home-screen-and-buttons")
    box = game.frame.locator("#phone .egd-lock").bounding_box()
    x = box["x"] + box["width"] / 2
    page.mouse.move(x, box["y"] + box["height"] * 0.8)
    page.mouse.down()
    page.mouse.move(x, box["y"] + box["height"] * 0.4, steps=5)
    page.mouse.up()
    assert game.wait_for("document.querySelector('#phone .egd-pin') !== null", 5), "swiping up shows the PIN pad"
    game.click("#phone .egd-pin-say")
    page.keyboard.type("1111")
    assert game.wait_for("document.querySelector('#phone .egd-pin-say').textContent === 'Wrong PIN. Try again.'", 5)
    shot(page, shots, "pin-wrong")
    page.keyboard.type("2580")
    assert game.wait_for("dsGame.device().state().view === 'home'", 5), "the PIN typed on the keyboard unlocks it"
    box = game.frame.locator("#phone .egd-status").bounding_box()
    page.mouse.move(box["x"] + 40, box["y"] + 5)
    page.mouse.down()
    page.mouse.move(box["x"] + 40, box["y"] + 200, steps=5)
    page.mouse.up()
    assert game.wait_for("dsGame.device().state().shade", 5), "swiping down opens the notification panel"
    game.tap("nav:back")
    assert game.js("!dsGame.device().state().shade"), "Back closes it"


def show_me(page, server_for, shots):
    """Show me in the check: the ring shows the way, the task gets done, and it doesn't count."""
    game = open_lesson(page, server_for, "home-screen-and-buttons")
    game.click("#learn-skip")
    game.wait_for(WORK)
    game.click("#show-me")
    assert game.js("document.querySelector('#phone .egd-glow[data-target=lock]') !== null"), "the ring is on the lock"
    shot(page, shots, "show-me")
    said = kolibri_play.do_task(game)
    assert said == "✓ Done, with help.", said
    game.click("#go-on")
    game.click("#skip")
    assert game.text("#feedback") == "✗ Skipped.", game.text("#feedback")
    assert game.text("#marks") == "✓ ✗", game.text("#marks")


def scam_lesson(page, server_for, shots):
    """Scam or not? done right scores 100%; then mistakes: a link tapped in the delete task, and wrong answers."""
    game = open_lesson(page, server_for, "scam-or-not")
    shot(page, shots, "scam-learn")
    kolibri_play.do_check(game)
    game.wait_for(DONE)
    assert "100%" in game.text("#result"), game.text("#result")
    assert game.text("#next-name") == "", "the last lesson names no next one"
    # On the Learn pages: a wrong answer is explained, and the link tapped can be tried again.
    game = open_lesson(page, server_for, "scam-or-not")
    game.click("#learn-next")
    game.click("#try-safe")
    assert game.text("#try-feedback") == "✗ Not quite.", game.text("#try-feedback")
    assert "PIN" in game.text("#try-why"), game.text("#try-why")
    assert game.text("#try-next") == "Next task", game.text("#try-next")
    shot(page, shots, "scam-wrong")
    game.click("#try-next")
    assert kolibri_play.do_task(game).startswith("✓")
    game.click("#learn-next")
    assert kolibri_play.do_task(game).startswith("✓")
    game.click("#learn-next")
    game.tap("msg-link")
    assert game.wait_for("dsGame.over()", 5)
    assert game.text("#try-feedback") == "✗ Not quite.", game.text("#try-feedback")
    assert "trick" in game.text("#try-why"), game.text("#try-why")
    assert game.js("dsGame.device().state().app") == "browser", "the link opened its page"
    shot(page, shots, "scam-link")
    assert game.text("#try-next") == "Try again", game.text("#try-next")
    game.click("#try-next")
    assert game.js("dsGame.device().state().app") == "messages", "trying again starts the task again"
    assert kolibri_play.do_task(game).startswith("✓")


def check_wrong(page, server_for):
    """A check done badly: every answer wrong, and every task skipped. It doesn't pass."""
    game = open_lesson(page, server_for, "scam-or-not")
    game.click("#learn-skip")
    game.wait_for(WORK)
    while not game.js(DONE):
        if game.js("dsGame.item().ask"):
            game.click("#answer-safe" if game.js("dsGame.item().ask.right") == "scam" else "#answer-scam")
        else:
            game.click("#skip")
        game.click("#go-on")
    assert "0%" in game.text("#result"), game.text("#result")
    assert "Practise, then try again" in game.text("#pass-text")


def check_french(page, server_for, shots):
    """French: the lesson's words, and the phone's."""
    game = open_lesson(page, server_for, "home-screen-and-buttons", lang="fr")
    assert "Android" in game.text("#learn-text")
    game.tap("lock")
    for d in "2580":
        game.tap("pin:" + d)
    game.tap("all-apps")
    names = game.frame.eval_on_selector_all("#phone .egd-drawer .egd-appicon-name", "ns => ns.map(n => n.textContent)")
    assert "Paramètres" in names and "Navigateur" in names, names
    shot(page, shots, "drawer-fr")


def check_phone_size(page, server_for, shots):
    """On a phone, the task and the pretend phone fit the screen together."""
    page.set_viewport_size({"width": 360, "height": 740})
    try:
        game = open_lesson(page, server_for, "home-screen-and-buttons")
        game.click("#learn-skip")
        game.wait_for(WORK)
        shot(page, shots, "small-check")
        width = game.js("document.documentElement.clientWidth")
        box = game.js("JSON.parse(JSON.stringify(document.getElementById('phone-box').getBoundingClientRect()))")
        assert box["width"] >= width - 20, "the phone takes the screen's width: %s of %s" % (box["width"], width)
        assert testing.fits(game.frame), "the game is wider than a phone"
    finally:
        page.set_viewport_size({"width": 1100, "height": 900})


def open_practice(page, server_for, lang=None):
    game = Play(page, testing.open_game(page, server_for("mouse-and-touchpad"), lang=lang), "mouse-and-touchpad")
    game.wait_for("!document.getElementById('pp-ask').hidden || !document.getElementById('pp-levels').hidden")
    return game


def practice_levels(page, server_for, shots):
    """Mouse and touchpad practice: it asks what the learner points with, then every level played with the mouse,
    right the first time (the middle click with the wheel); the levels list shows each best."""
    game = open_practice(page, server_for)
    assert game.js("!document.getElementById('pp-ask').hidden"), "a new learner is asked what they use"
    shot(page, shots, "practice-ask")
    game.click("#pp-use-touchpad")
    assert game.text("#pp-you-use") == "Tips are for a touchpad.", game.text("#pp-you-use")
    for level in ["point", "click", "double", "right", "drag", "scroll", "middle", "mixed"]:
        said = kolibri_play.play_level(game, level)
        assert "100%" in said, "%s: %s" % (level, said)
        if level == "right":
            shot(page, shots, "practice-done")
        game.click("#pp-all")
    bests = game.frame.eval_on_selector_all(".pp-level span", "ss => ss.map(s => s.textContent)")
    assert all("Best: 100%" in b for b in bests), bests
    assert "Extra." in bests[6], "the middle click is an extra: %s" % bests[6]
    shot(page, shots, "practice-levels")
    cmi, record = testing.saved(page, GAME.id)
    assert record["_save"] == {"pointer": "touchpad"}, record
    assert cmi.get("cmi.core.lesson_status") == "passed", "All together completes it"


def practice_mistakes(page, server_for, shots):
    """What doesn't count, and says why: one click on a present, a left click on the box, a left click on the link;
    and Ctrl+click counts as a middle click."""
    game = open_practice(page, server_for)
    game.click("#pp-use-mouse")
    game.click(".pp-level[data-level=double]")
    game.wait_for("DSPractice.round() !== null")
    game.frame.locator(kolibri_play.TARGET).last.click()
    assert game.wait_for("document.getElementById('pp-said').textContent.indexOf('That was one click') >= 0", 3), game.text("#pp-said")
    assert "1 miss" in game.text("#pp-misses"), game.text("#pp-misses")
    game.frame.locator(kolibri_play.TARGET).last.dblclick()
    assert game.wait_for("DSPractice.round().state().done === 1", 3), "the double-click after it counts"
    shot(page, shots, "practice-one-click")
    game.click("#pp-stop")
    game.click(".pp-level[data-level=right]")
    game.wait_for("DSPractice.round() !== null")
    game.frame.locator(kolibri_play.TARGET).last.click()
    assert "Right-click instead" in game.text("#pp-said"), game.text("#pp-said")
    game.frame.locator(kolibri_play.TARGET).last.click(button="right")
    game.click("[data-pp-menu=rename]")
    assert "Choose Open" in game.text("#pp-said"), game.text("#pp-said")
    game.click("#pp-stop")
    game.click(".pp-level[data-level=middle]")
    game.wait_for("DSPractice.round() !== null")
    game.frame.locator(kolibri_play.TARGET).last.click()
    assert "Press the wheel, or hold Ctrl" in game.text("#pp-said"), game.text("#pp-said")
    game.frame.locator(kolibri_play.TARGET).last.click(modifiers=["Control"])
    assert game.wait_for("DSPractice.round().state().done === 1", 3), "Ctrl+click counts as a middle click"
    game.click("#pp-stop")


def practice_touch(browser, server_for, shots):
    """On a touch screen alone, it doesn't ask about a mouse: it says what touch does, and a tap clicks."""
    context = browser.new_context(viewport={"width": 390, "height": 800}, has_touch=True, is_mobile=True)
    errors = testing.watch(context)
    page = context.new_page()
    try:
        game = open_practice(page, server_for)
        assert game.js("!document.getElementById('pp-levels').hidden"), "no question on a touch screen"
        assert "touch screen" in game.text("#pp-you-use"), game.text("#pp-you-use")
        assert testing.fits(game.frame), "the practice is wider than a phone"
        game.frame.locator(".pp-level[data-level=click]").tap()
        game.wait_for("DSPractice.round() !== null")
        game.frame.locator(kolibri_play.TARGET).last.tap()
        assert game.wait_for("DSPractice.round().state().done === 1", 3), "a tap clicks"
        shot(page, shots, "practice-touch")
        # Touch practice, on a touch screen: what to use, and a tap is a tap.
        game = Play(page, testing.open_game(page, server_for("touch-screens")), "touch-screens")
        game.wait_for("!document.getElementById('pp-levels').hidden")
        assert "one finger" in game.text("#pp-you-use"), game.text("#pp-you-use")
        assert testing.fits(game.frame), "touch practice is wider than a phone"
        game.frame.locator(".pp-level[data-level=tap]").tap()
        game.wait_for("DSPractice.round() !== null")
        game.frame.locator(kolibri_play.TARGET).last.tap()
        assert game.wait_for("DSPractice.round().state().done === 1", 3), "a tap taps"
        shot(page, shots, "touch-practice-phone")
    finally:
        context.close()
    assert not errors, errors


def touch_practice(page, server_for, shots):
    """Touch practice: no question first; every level, played with a mouse (as a computer can), right the first time:
    a click is a tap, a right-click opens the menu, a drag sideways swipes, and Ctrl and the wheel zoom. Press and
    hold works as touch and hold. All together completes it."""
    game = Play(page, testing.open_game(page, server_for("touch-screens")), "touch-screens")
    game.wait_for("!document.getElementById('pp-levels').hidden")
    assert game.text("#pp-levels-title") == "Touch screens", game.text("#pp-levels-title")
    assert game.js("document.getElementById('pp-change').hidden"), "nothing to choose"
    for level in ["tap", "double-tap", "hold", "drag", "scroll", "swipe", "pinch", "mixed"]:
        said = kolibri_play.play_level(game, level)
        assert "100%" in said, "%s: %s" % (level, said)
        if level in ("swipe", "pinch"):
            shot(page, shots, "touch-%s" % level)
        game.click("#pp-all")
    bests = game.frame.eval_on_selector_all(".pp-level span", "ss => ss.map(s => s.textContent)")
    assert all("Best: 100%" in b for b in bests), bests
    assert "Extra." in bests[6], "pinching is an extra: %s" % bests[6]
    cmi, record = testing.saved(page, GAME.id)
    assert record["touch-mixed"][0] == 100, record
    assert cmi.get("cmi.core.lesson_status") == "passed", "All together completes it"
    # Press and hold, with the mouse, is touch and hold.
    game.click(".pp-level[data-level=hold]")
    game.wait_for("DSPractice.round() !== null")
    box = game.frame.locator(kolibri_play.TARGET).last.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.wait_for_timeout(750)
    page.mouse.up()
    assert game.wait_for("document.querySelector('[data-pp-menu=open]') !== null", 3), "press and hold opens the menu"
    game.click("[data-pp-menu=open]")
    assert game.wait_for("DSPractice.round().state().done === 1", 3), "and Open counts"
    game.click("#pp-stop")
    game.click(".pp-level[data-level=hold]")
    game.wait_for("DSPractice.round() !== null")
    game.frame.locator(kolibri_play.TARGET).last.click()
    assert "That was a tap" in game.text("#pp-said"), game.text("#pp-said")
    game.click("#pp-stop")


def practice_themes(page, server_for, shots):
    """The practice's words stand out in both themes."""
    for theme in ("light", "dark"):
        game = open_practice(page, server_for)
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        bad = ["ask: %s" % b for b in game.js(CONTRAST)]
        game.click("#pp-use-both")
        bad += ["levels: %s" % b for b in game.js(CONTRAST)]
        game.click(".pp-level[data-level=mixed]")
        game.wait_for("DSPractice.round() !== null")
        bad += ["mixed: %s" % b for b in game.js(CONTRAST)]
        shot(page, shots, "practice-mixed-%s" % theme)
        game.click("#pp-stop")
        assert not bad, "%s theme: hard to read: %s" % (theme, ", ".join(bad))


def computer_lesson(page, server_for, shots):
    """Desktop and windows the whole way: the Learn pages (with the window buttons drawn), each page's tasks with
    the ring, and the check, done the right way: right 100%."""
    game = open_lesson(page, server_for, "desktop-and-windows")
    assert game.js("!document.getElementById('pc-box').hidden && document.getElementById('phone-box').hidden"), "the computer, not the phone"
    assert game.text("#learn-note").startswith("Nothing you do on the pretend computer"), game.text("#learn-note")
    assert game.js("document.getElementById('device-choice').hidden"), "a computer lesson doesn't offer the phone"

    def each(game, n):
        if n == 1:
            assert game.js("document.querySelector('#pc .egd-glow') !== null"), "the page's task shows the way with a ring"
            shot(page, shots, "pc-learn-ring")
        if n == 4:
            assert game.js("document.querySelectorAll('#learn-text .nav-icon').length") == 4, "the window buttons drawn"
            shot(page, shots, "pc-learn-windows")
    assert kolibri_play.do_learn(game, each) == 5
    game.wait_for(WORK)
    n = 0
    while not game.js(DONE):
        n += 1
        said = kolibri_play.do_task(game)
        assert said == "✓ Well done!", "%s: %s" % (game.text("#task"), said)
        if n == 8:
            shot(page, shots, "pc-check-background")
        game.click("#go-on")
    assert "100%" in game.text("#result"), game.text("#result")
    assert game.text("#next-name") == "Next lesson: Files on a computer", game.text("#next-name")


def files_lesson(page, server_for, shots):
    """Files on a computer: every Learn page's tasks (a new folder, a move, the Trash and back), and the check done right
    scores 100%."""
    game = open_lesson(page, server_for, "files-on-a-computer")
    shot(page, shots, "files-learn")
    assert kolibri_play.do_learn(game) == 5
    kolibri_play.do_check(game)
    game.wait_for(DONE)
    assert "100%" in game.text("#result"), game.text("#result")
    cmi, record = testing.saved(page, GAME.id)
    assert record["files-on-a-computer"][0] == 100, record


def files_by_hand(page, server_for, shots):
    """The ways a learner might do it that the hints don't: keys (F2, Delete, Ctrl+X, Ctrl+V), dragging onto the Bin
    and onto a folder in the places, and the mistakes the computer explains (a name that's taken, an empty name)."""
    game = open_lesson(page, server_for, "files-on-a-computer")
    pc = "#pc "
    def tap(target, **kw):
        game.click(pc + '[data-target="%s"]' % target) if not kw else game.frame.locator(pc + '[data-target="%s"]' % target).first.click(**kw)
    game.frame.locator(pc + '[data-target="item:Documents"]').dblclick()
    # F2: a name that's taken
    tap("item:Price list")
    page.keyboard.press("F2")
    page.keyboard.type("Shop notes")
    page.keyboard.press("Enter")
    assert game.wait_for("document.querySelector('#pc .egd-pc-dialog-text') && document.querySelector('#pc .egd-pc-dialog-text').textContent.indexOf('already') >= 0", 3), "a taken name is explained"
    shot(page, shots, "files-name-taken")
    tap("dialog:ok")
    # Delete key
    tap("item:Old timetable")
    page.keyboard.press("Delete")
    assert game.js("dsGame.device().state().bin.length") == 2, "Delete moves it to the Trash"
    # Ctrl+X, then Ctrl+V in Pictures
    tap("item:Shop notes")
    page.keyboard.press("Control+x")
    tap("place:Pictures")
    page.keyboard.press("Control+v")                # the place button keeps the keys in Files
    assert game.js("'Shop notes' in dsGame.device().state().files.Pictures"), "Ctrl+X and Ctrl+V move it"
    # Drag onto Downloads in the places
    a = game.frame.locator(pc + '[data-target="item:Shop notes"]').bounding_box()
    b = game.frame.locator(pc + '[data-target="place:Downloads"]').bounding_box()
    page.mouse.move(a["x"] + 20, a["y"] + 20)
    page.mouse.down()
    page.mouse.move(b["x"] + 30, b["y"] + 10, steps=10)
    page.mouse.up()
    assert game.js("'Shop notes' in dsGame.device().state().files.Downloads"), "dragging onto a place moves it"
    # Drag onto the Bin
    tap("place:Downloads")
    a = game.frame.locator(pc + '[data-target="item:Shop notes"]').bounding_box()
    b = game.frame.locator(pc + '[data-target="place:@bin"]').bounding_box()
    page.mouse.move(a["x"] + 20, a["y"] + 20)
    page.mouse.down()
    page.mouse.move(b["x"] + 30, b["y"] + 10, steps=10)
    page.mouse.up()
    assert game.js("dsGame.device().state().bin.length") == 3, "dragging onto the Trash deletes it: %s" % game.js("JSON.stringify([dsGame.device().state().bin, dsGame.device().state().apps.files])")
    # New folder with no name
    tap("files-new-folder")
    page.keyboard.press("Control+a")
    page.keyboard.press("Backspace")
    page.keyboard.press("Enter")
    assert game.wait_for("document.querySelector('#pc .egd-pc-dialog-text') && document.querySelector('#pc .egd-pc-dialog-text').textContent.indexOf('empty') >= 0", 3), "an empty name is explained"
    tap("dialog:ok")
    shot(page, shots, "files-by-hand")


def computer_themes(page, server_for, shots):
    """The computer's words stand out in both of its themes, on the page's light and dark themes: the desktop,
    Files, a right-click menu, the app menu, and a dialog. In French, Home's folders have French names."""
    for theme in ("light", "dark"):
        game = open_lesson(page, server_for, "files-on-a-computer")
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        bad = []
        for pc_dark in (False, True):
            game.js("dsGame.device().set('dark', %s)" % ("true" if pc_dark else "false"))
            name = "%s page, %s computer" % (theme, "dark" if pc_dark else "light")
            bad += ["%s, Files: %s" % (name, b) for b in game.js(CONTRAST)]
            game.frame.locator('#pc [data-target="item:Documents"]').dblclick()
            game.frame.locator('#pc [data-target="item:%s"]' % ("Shop notes" if pc_dark else "Price list")).click(button="right")
            bad += ["%s, menu: %s" % (name, b) for b in game.js(CONTRAST)]
            game.click('#pc [data-target="ctx:to-bin"]')
            game.click('#pc [data-target="menu-button"]')
            bad += ["%s, app menu: %s" % (name, b) for b in game.js(CONTRAST)]
            game.click('#pc [data-target="menu-app:notes"]')
            game.click('#pc [data-target="notes-save"]')
            bad += ["%s, dialog: %s" % (name, b) for b in game.js(CONTRAST)]
            shot(page, shots, "pc-%s" % name.replace(", ", "-").replace(" ", "-"))
            game.click('#pc [data-target="dialog:cancel"]')
            game.click('#pc [data-target="win:notes:close"]')
            game.click('#pc [data-target="place:Home"]')
        assert not bad, "hard to read: %s" % ", ".join(bad)
    game = open_lesson(page, server_for, "files-on-a-computer", lang="fr")
    names = game.frame.eval_on_selector_all("#pc .egd-files-name", "ns => ns.map(n => n.textContent)")
    assert names == ["Documents", "Téléchargements", "Images"], names
    assert game.text("#pc .egd-pc-title-text") == "Dossier personnel", game.text("#pc .egd-pc-title-text")


def computer_touch(browser, server_for, shots):
    """On a touch screen alone, a computer lesson says it's best with a mouse or touchpad; a double tap opens an
    icon, and touch and hold is a right-click."""
    context = browser.new_context(viewport={"width": 800, "height": 1000}, has_touch=True, is_mobile=True)
    errors = testing.watch(context)
    page = context.new_page()
    try:
        game = open_lesson(page, server_for, "files-on-a-computer")
        assert "touch screen" in game.text("#learn-note"), game.text("#learn-note")
        target = game.frame.locator('#pc [data-target="item:Documents"]')
        target.tap()
        page.wait_for_timeout(120)
        target.tap()
        assert game.wait_for("dsGame.device().state().apps.files.place === 'Documents'", 3), "a double tap opens a folder"
        box = game.frame.locator('#pc [data-target="item:Price list"]').bounding_box()
        session = context.new_cdp_session(page)
        point = [{"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}]
        session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": point})
        page.wait_for_timeout(800)
        session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        assert game.wait_for("dsGame.device().state().contextMenu === 'item'", 3), "touch and hold opens the menu"
        shot(page, shots, "pc-touch")
    finally:
        context.close()
    assert not errors, errors


def kinds_lessons(page, server_for, shots):
    """Kinds of phones and Kinds of computers: the Learn pages' pictures, questions with pictures to choose from (a
    wrong one explained), the device's About page, and the check done right: 100%. Pictures and answers stand out
    in both themes."""
    for lesson, first in (("kinds-of-phones", 3), ("kinds-of-computers", 2)):
        game = open_lesson(page, server_for, lesson)
        assert game.js("document.querySelectorAll('#learn-pictures figure').length") == first, "the first page's pictures"
        assert game.js("document.querySelectorAll('#try-answers .pic-choice').length") == 3, "pictures to choose from"
        bad = []
        for theme in ("light", "dark"):
            game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
            bad += ["%s %s: %s" % (lesson, theme, b) for b in game.js(CONTRAST)]
        assert not bad, "hard to read: %s" % ", ".join(bad)
        shot(page, shots, "%s-learn" % lesson)
        right = game.js("dsGame.item().ask.right")
        wrong = game.js("dsGame.item().ask.choices.filter(c => c.id !== %r)[0].id" % right)
        game.click("#try-" + wrong)
        assert game.text("#try-feedback") == "✗ Not quite.", game.text("#try-feedback")
        assert game.text("#try-why"), "a wrong answer is explained"
        game.click("#learn-skip")
        game.wait_for(WORK)
        game.click("#quit")
        game.wait_for(LEARN)

        def each(game, n):
            if n == 4:
                shot(page, shots, "%s-about" % lesson)
        assert kolibri_play.do_learn(game, each) == 4
        game.wait_for(WORK)
        while not game.js(DONE):
            said = kolibri_play.do_task(game)
            assert said.startswith("✓") and "help" not in said, "%s: %s: %s" % (lesson, game.text("#task"), said)
            game.click("#go-on")
        assert "100%" in game.text("#result"), game.text("#result")
        shot(page, shots, "%s-done" % lesson)


def browser_lesson(page, server_for, shots):
    """Using a browser, on a computer and on a phone: every Learn page's tasks, and the check done right (the
    Internet-in-a-Box page, a real Wikipedia page through its local copy, Back, the address bar, a link, a link in a
    new tab, switching, and closing): 100% on each. The choice of device is in view, and kept."""
    for kind in ("desktop", "phone"):
        game = open_lesson(page, server_for, "using-a-browser")
        assert game.js("!document.getElementById('device-choice').hidden"), "the lesson says which device it's on"
        assert game.js("dsGame.kind()") == "desktop", "a computer with a mouse starts on the computer"
        if kind == "phone":
            game.click("#use-phone")
            assert game.js("dsGame.kind()") == "phone" and game.js("!document.getElementById('phone-box').hidden"), "the phone, when chosen"
            assert game.js("document.getElementById('use-phone').getAttribute('aria-pressed')") == "true"
        shot(page, shots, "browser-learn-%s" % kind)

        def each(game, n):
            if n in (2, 4):
                shot(page, shots, "browser-learn-%s-%d" % (kind, n))
        assert kolibri_play.do_learn(game, each) == 5
        game.wait_for(WORK)
        assert game.text("#work-device").startswith("On a phone" if kind == "phone" else "On a computer"), game.text("#work-device")
        n = 0
        while not game.js(DONE):
            n += 1
            said = kolibri_play.do_task(game)
            assert said == "✓ Well done!", "%s: %s: %s" % (kind, game.text("#task"), said)
            if n in (2, 5, 8):
                shot(page, shots, "browser-check-%s-%d" % (kind, n))
            game.click("#go-on")
        assert "100%" in game.text("#result"), game.text("#result")
        cmi, record = testing.saved(page, GAME.id)
        if kind == "phone":
            assert record["_save"] == {"device": "phone"}, record
    # Every word on a real page stands out, with each device in both of its themes.
    for kind, box in (("desktop", "#pc"), ("phone", "#phone")):
        game = open_lesson(page, server_for, "using-a-browser")
        game.click("#use-" + kind)
        game.js("dsGame.device().open('browser', { url: 'https://simple.wikipedia.org/wiki/Sierra_Leone' })")
        game.wait_for("document.querySelector('%s .egd-web-page h1') !== null" % box, 10)
        bad = []
        for dark in ("false", "true"):
            game.js("dsGame.device().set('dark', %s)" % dark)
            game.wait_for("document.querySelector('%s .egd-web-page h1') !== null" % box, 10)
            bad += ["%s dark %s: %s" % (kind, dark, b) for b in game.js(CONTRAST)]
            shot(page, shots, "browser-page-%s-dark-%s" % (kind, dark))
        if kind == "phone":
            game.tap("tabs-button")
            bad += ["phone tabs: %s" % b for b in game.js(CONTRAST)]
            game.tap("nav:back")
            game.tap("browser-menu")
            bad += ["phone menu: %s" % b for b in game.js(CONTRAST)]
            shot(page, shots, "browser-phone-menu")
        assert not bad, "hard to read: %s" % ", ".join(bad[:10])


def browser_pages(page, server_for, shots):
    """Every page in web/ shows in the browser, in its language: its title, its words, and at least one link; a
    missing page says so; and the lists in tools/web-pages all have their pages."""
    import glob
    for lang in ("en", "fr"):
        with open(os.path.join(ROOT, "tools", "web-pages", lang + ".txt"), encoding="utf-8") as f:
            wanted = [line.strip() for line in f if line.strip() and not line.startswith("#")]
        game = open_lesson(page, server_for, "using-a-browser", lang=lang)
        missing = [u for u in wanted if not game.js("window.dsWeb.has(%s)" % json.dumps(u))]
        assert not missing, "%s: pages not in web/%s: %s" % (lang, lang, missing)
        files = sorted(glob.glob(os.path.join(ROOT, "web", lang, "**", "*.html"), recursive=True))
        bad = game.js("""(async (files) => {
          const bad = [];
          for (const f of files) {
            const html = await EduGame.load(f);
            const p = EdugameDevices.web.render(html, "https://" + f.split("/").slice(2).join("/").replace(/\\.html$/, ""), {});
            if (!p.title || p.body.textContent.trim().length < 40 || !p.body.querySelector("[data-href]")) bad.push(f);
          }
          return bad;
        })(%s)""" % json.dumps([os.path.relpath(f, ROOT).replace(os.sep, "/") for f in files]))
        assert not bad, "%s: pages that don't show: %s" % (lang, bad)
    game.js("dsGame.device().open('browser', { url: 'https://example.org/nowhere' })")
    assert game.wait_for("document.querySelector('#pc .egd-web-missing') !== null", 5), "a missing page says so"
    shot(page, shots, "browser-missing")


def check_menu(page, shots):
    """The website's menu: a card for each group of lessons."""
    import functools
    import http.server
    import subprocess
    import tempfile
    import threading
    site = tempfile.mkdtemp()
    subprocess.run(["edugame", "pages", ROOT, "-o", site], check=True, stdout=subprocess.DEVNULL)

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    handler = functools.partial(Quiet, directory=site)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        page.goto("http://127.0.0.1:%d/en/" % server.server_port)
        page.wait_for_selector(".eg-menu-card h2")
        cards = page.eval_on_selector_all(".eg-menu-card h2", "hs => hs.map(h => h.textContent)")
        assert cards[:4] == ["Phones", "Computers", "The internet", "Safety"], cards
        lessons = page.eval_on_selector_all(".eg-menu-card", "cs => cs.map(c => c.textContent)")
        for name in ("Kinds of phones", "Touch screens", "Home screen and buttons"):
            assert name in lessons[0], lessons[0]
        for name in ("Kinds of computers", "Mouse and touchpad", "Desktop and windows", "Files on a computer"):
            assert name in lessons[1], lessons[1]
        assert "Using a browser" in lessons[2], lessons[2]
        if shots:
            page.screenshot(path=os.path.join(shots, "menu.png"), full_page=True)
    finally:
        server.shutdown()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", help="a folder for screenshots")
    parser.add_argument("--only", help="run only these parts, by name, separated by commas (for working on it)")
    args = parser.parse_args()
    if args.screenshots:
        os.makedirs(args.screenshots, exist_ok=True)
    servers = {}

    def server_for(package):
        if package not in servers:
            servers[package] = testing.serve(ROOT, package=package)
        return servers[package][1]

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(viewport={"width": 1100, "height": 900})
            errors = testing.watch(context)
            page = context.new_page()
            shots = args.screenshots
            parts = [
                ("languages", lambda: check_languages(page, server_for, shots)),
                ("themes", lambda: check_themes(page, server_for, shots)),
                ("learn-and-try", lambda: learn_and_try(page, server_for, shots)),
                ("gestures", lambda: gestures(page, server_for, shots)),
                ("show-me", lambda: show_me(page, server_for, shots)),
                ("scam", lambda: scam_lesson(page, server_for, shots)),
                ("wrong", lambda: check_wrong(page, server_for)),
                ("french", lambda: check_french(page, server_for, shots)),
                ("phone-size", lambda: check_phone_size(page, server_for, shots)),
                ("computer", lambda: computer_lesson(page, server_for, shots)),
                ("files", lambda: files_lesson(page, server_for, shots)),
                ("files-by-hand", lambda: files_by_hand(page, server_for, shots)),
                ("computer-themes", lambda: computer_themes(page, server_for, shots)),
                ("computer-touch", lambda: computer_touch(browser, server_for, shots)),
                ("kinds", lambda: kinds_lessons(page, server_for, shots)),
                ("browser", lambda: browser_lesson(page, server_for, shots)),
                ("browser-pages", lambda: browser_pages(page, server_for, shots)),
                ("practice", lambda: practice_levels(page, server_for, shots)),
                ("practice-mistakes", lambda: practice_mistakes(page, server_for, shots)),
                ("practice-touch", lambda: practice_touch(browser, server_for, shots)),
                ("practice-themes", lambda: practice_themes(page, server_for, shots)),
                ("touch-practice", lambda: touch_practice(page, server_for, shots)),
                ("menu", lambda: check_menu(page, shots)),
                ("play-steps", lambda: testing.play_steps(page, server_for("scam-or-not"), ROOT, shots=shots)),
                ("play-steps-practice", lambda: testing.play_steps(page, server_for("mouse-and-touchpad"), ROOT, shots=shots)),
                ("play-steps-touch", lambda: testing.play_steps(page, server_for("touch-screens"), ROOT, shots=shots)),
                ("play-steps-browser", lambda: testing.play_steps(page, server_for("using-a-browser"), ROOT, shots=shots)),
            ]
            for name, run in parts:
                if not args.only or name in args.only.split(","):
                    run()
                    print("ok   " + name)
            browser.close()
    finally:
        for server, _ in servers.values():
            server.shutdown()
    if errors:
        sys.exit("Problems in the browser:\n  " + "\n  ".join(errors))
    print("%s: the browser test passed." % GAME.title)


if __name__ == "__main__":
    main()
