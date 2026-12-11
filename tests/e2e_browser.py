"""
The game's browser test: plays it in Chromium on Edugame Kit's test page, which pretends to be a learning
system (Kolibri). The Build workflow runs it (game.yml's "browser-tests" input):

    python -m tests.e2e_browser [--screenshots DIR] [--only part,part]

Needs Edugame Kit and Playwright: pip install playwright && python -m playwright install chromium.
Each lesson is a package, so each is served on its own, as a learner gets it. It checks every language opens and
fits a phone, every word can be read in both themes (the page's and the pretend phone's), the phone's taps,
swipes, and keys, Learn, Practise, and Check in each lesson, Show me, mistakes, the play steps in
tests/kolibri_play.py, and the website's menu. It fails on any error or warning in the browser.
"""
import argparse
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
        game = open_lesson(page, server_for, "phone-first-steps", lang=code)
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
        game = open_lesson(page, server_for, "phone-first-steps")
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        bad = ["learn: %s" % b for b in game.js(CONTRAST)]
        bad += phone_views(game)
        shot(page, shots, "phone-%s" % theme)
        game.js("dsGame.phone.set('dark', true)")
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
    """Phone first steps the whole way: every Learn page, Practise (with the ring showing the way), then the check."""
    game = open_lesson(page, server_for, "phone-first-steps")
    pages = 0
    while game.js(LEARN):
        pages += 1
        assert game.text("#learn-progress") == "Page %d of 5" % pages, game.text("#learn-progress")
        if pages == 4:
            assert game.js("document.querySelectorAll('#learn-text .nav-icon').length") == 3, "the three buttons drawn"
            shot(page, shots, "learn-buttons")
        game.click("#learn-next")
    assert pages == 5
    assert "Practise" in game.text("#phase")
    game.wait_for(WORK)
    assert game.js("document.querySelector('#phone .egd-glow') !== null"), "Practise shows the way with a ring"
    shot(page, shots, "try-ring")
    while True:
        said = kolibri_play.do_task(game)
        assert said.startswith("✓"), said
        if game.text("#go-on") == "Start the check":
            break
        game.click("#go-on")
    game.click("#go-on")
    game.wait_for(WORK)
    assert "Check" in game.text("#phase")
    assert game.js("document.querySelector('#phone .egd-glow') === null"), "no ring in the check"
    while not game.js(DONE):
        said = kolibri_play.do_task(game)
        assert said == "✓ Well done!", said
        game.click("#go-on")
    assert "100%" in game.text("#result"), game.text("#result")
    assert game.js("document.getElementById('next-lesson').hidden"), "no website here: no Next lesson button"
    assert game.text("#next-name") == "Next lesson: Scam or not?", game.text("#next-name")
    shot(page, shots, "done")
    cmi, record = testing.saved(page, GAME.id)
    assert record["phone-first-steps"][0] == 100, record


def gestures(page, server_for, shots):
    """Swipes and keys work as well as taps: swipe up to unlock, the PIN typed on a keyboard (wrong, then right),
    swipe down for the notification panel, and Back closes it."""
    game = open_lesson(page, server_for, "phone-first-steps")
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
    assert game.wait_for("dsGame.phone.state().view === 'home'", 5), "the PIN typed on the keyboard unlocks it"
    box = game.frame.locator("#phone .egd-status").bounding_box()
    page.mouse.move(box["x"] + 40, box["y"] + 5)
    page.mouse.down()
    page.mouse.move(box["x"] + 40, box["y"] + 200, steps=5)
    page.mouse.up()
    assert game.wait_for("dsGame.phone.state().shade", 5), "swiping down opens the notification panel"
    game.tap("nav:back")
    assert game.js("!dsGame.phone.state().shade"), "Back closes it"


def show_me(page, server_for, shots):
    """Show me in the check: the ring shows the way, the task gets done, and it doesn't count."""
    game = open_lesson(page, server_for, "phone-first-steps")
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
    # Practise: a wrong answer, and the link tapped.
    game = open_lesson(page, server_for, "scam-or-not")
    while game.js(LEARN):
        game.click("#learn-next")
    game.wait_for(WORK)
    game.click("#answer-safe")
    assert game.text("#feedback") == "✗ Not quite.", game.text("#feedback")
    assert "PIN" in game.text("#why"), game.text("#why")
    shot(page, shots, "scam-wrong")
    for _ in range(3):
        game.click("#go-on")
        if game.js("dsGame.item().ask"):
            kolibri_play.do_task(game)
    game.tap("msg-link")
    assert game.wait_for(AFTER, 5)
    assert game.text("#feedback") == "✗ Not quite.", game.text("#feedback")
    assert "trick" in game.text("#why"), game.text("#why")
    assert game.js("dsGame.phone.state().app") == "browser", "the link opened its page"
    shot(page, shots, "scam-link")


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
    game = open_lesson(page, server_for, "phone-first-steps", lang="fr")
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
        game = open_lesson(page, server_for, "phone-first-steps")
        game.click("#learn-skip")
        game.wait_for(WORK)
        shot(page, shots, "small-check")
        width = game.js("document.documentElement.clientWidth")
        box = game.js("JSON.parse(JSON.stringify(document.getElementById('phone-box').getBoundingClientRect()))")
        assert box["width"] >= width - 20, "the phone takes the screen's width: %s of %s" % (box["width"], width)
        assert testing.fits(game.frame), "the game is wider than a phone"
    finally:
        page.set_viewport_size({"width": 1100, "height": 900})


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
        assert cards[:2] == ["Using a phone", "Staying safe"], cards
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
                ("menu", lambda: check_menu(page, shots)),
                ("play-steps", lambda: testing.play_steps(page, server_for("scam-or-not"), ROOT, shots=shots)),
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
