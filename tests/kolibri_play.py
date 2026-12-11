"""
Play steps for `edugame kolibri-test` (and `edugame games-page-test`, and the browser test): how a learner
plays this game, so the tests can check their best round is kept. (This file is never put in the game's zip.)

`game` can: click(selector), fill(selector, text), text(selector), press(*keys),
hold(key, ms), js(expression), wait_for(expression), check(condition, what), shot(name).
game.data is kept from the first visit to the second. Set game.expect_complete = True when
the first visit should finish the game, to check Kolibri counts it as done. game.where says
where it plays: "kolibri", "games-page" or "test-page". game.package is the package being
played (each lesson is one).

When the first visit passes a round, Kolibri puts its own "Resource completed" window over
the game: finish the round last, and read what you need before then.
"""

# What a learner who knows the lesson does next: the task's own "Show me" hint (read without pressing Show me, so
# it still counts), or the right answer to a question. A hint is a target, or { target, action, text, enter, by,
# to, at } for what to do with it (devices/README.md). "over" once the task is done.
NEXT = """(() => {
  var it = dsGame.item();
  if (!it || !document.getElementById('after').hidden) return 'over';
  if (it.ask) return JSON.stringify({ sel: it.ask.right === 'scam' ? '#answer-scam' : '#answer-safe' });
  var box = dsGame.lesson().device === 'desktop' ? '#pc' : '#phone';
  var h = it.hint(dsGame.device().state());
  if (typeof h === 'string') h = { target: h };
  h.sel = box + ' [data-target="' + h.target + '"]';
  if (h.to) h.to = box + ' [data-target="' + h.to + '"]';
  return JSON.stringify(h);
})()"""
WORK = "!document.getElementById('work').hidden"
DONE = "!document.getElementById('done').hidden"


def act(game, h):
    """Does what a hint says, as a learner would: a click, a double-click, a right-click, typing, or a drag."""
    import json
    h = json.loads(h)
    target = game.frame.locator(h["sel"]).first
    action = h.get("action")
    if action == "double":
        target.dblclick()
    elif action == "right":
        if h.get("at") == "corner":          # an empty part: near the bottom-right corner
            box = target.bounding_box()
            target.click(button="right", position={"x": box["width"] - 12, "y": box["height"] - 12})
        else:
            target.click(button="right")
    elif action == "ctrl-click":
        target.click(modifiers=["Control"])
    elif action == "type":
        target.click()
        target.fill(h["text"])
        if h.get("enter"):
            target.press("Enter")
    elif action == "drag":
        a = target.bounding_box()
        if h.get("to"):
            b = game.frame.locator(h["to"]).first.bounding_box()
            x, y = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
        else:
            x, y = a["x"] + a["width"] / 3 + h["by"][0], a["y"] + a["height"] / 2 + h["by"][1]
        game.page.mouse.move(a["x"] + a["width"] / 3, a["y"] + a["height"] / 2)
        game.page.mouse.down()
        game.page.mouse.move(x, y, steps=10)
        game.page.mouse.up()
    else:
        target.click()


def do_task(game):
    """Does the task on screen the right way, and returns what the game said."""
    for _ in range(40):
        h = game.js(NEXT)
        if h == "over":
            break
        act(game, h)
        game.page.wait_for_timeout(80)
    else:
        game.check(False, "the task got done: %s" % game.text("#task"))
    return game.text("#feedback")


def do_check(game):
    """Skips to the check from the lesson's first page, and does every task right."""
    game.check(game.wait_for("!document.getElementById('learn').hidden || " + WORK), "the lesson opened")
    if game.js("!document.getElementById('learn').hidden"):
        game.click("#learn-skip")
    game.check(game.wait_for(WORK), "the check started")
    while not game.js(DONE):
        progress = game.text("#progress")
        said = do_task(game)
        game.check(said.startswith("✓") and "help" not in said, "%s: %s" % (progress, said))
        game.click("#go-on")
        game.wait_for(DONE + " || document.getElementById('after').hidden")


# ---------------------------------------------------------------- Mouse and touchpad practice

PRACTICE = "!document.getElementById('practice').hidden"
STARTED = PRACTICE + " || !document.getElementById('learn').hidden"
TARGET = "#pp-arena [data-pp-target]:not(.pp-hit)"


def round_state(game):
    return game.js("DSPractice.round() ? DSPractice.round().state() : null")


def do_target(game, kind):
    """Does to the target what it asks, with the mouse, as a learner would."""
    target = game.frame.locator(TARGET).last
    target.wait_for(timeout=3000)
    if kind == "point":
        target.hover(timeout=3000)
    elif kind == "click":
        target.click()
    elif kind == "double":
        target.dblclick()
    elif kind == "right":
        target.click(button="right")
        game.frame.locator("[data-pp-menu=open]").click()
    elif kind == "middle":
        target.click(button="middle")
    elif kind == "drag":
        a = target.bounding_box()
        b = game.frame.locator("#pp-arena .pp-basket").bounding_box()
        game.page.mouse.move(a["x"] + a["width"] / 2, a["y"] + a["height"] / 2)
        game.page.mouse.down()
        game.page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2, steps=8)
        game.page.mouse.up()


def play_level(game, level):
    """Plays one level of the practice right the first time, from the list of levels, to its result."""
    game.click(".pp-level[data-level=%s]" % level)
    game.check(game.wait_for("DSPractice.round() !== null"), "%s: the level started" % level)
    for _ in range(60):
        if game.js("!document.getElementById('pp-done').hidden"):
            break
        state = round_state(game)
        if state is None or state["done"] >= state["total"]:
            game.page.wait_for_timeout(200)
            continue
        if level == "scroll":
            box = game.frame.locator("#pp-arena .pp-scroller").bounding_box()
            game.page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            down = state["done"] < 2                 # the fish and the crab are below, the boat and the bird above
            game.page.mouse.wheel(0, 150 if down else -150)
            game.page.wait_for_timeout(200)
            continue
        if not state["kind"]:
            game.page.wait_for_timeout(100)
            continue
        try:
            do_target(game, state["kind"])
        except Exception:                 # the target went (a star under the resting pointer counts): look again
            if game.js("!document.getElementById('pp-done').hidden"):
                break
        game.wait_for("DSPractice.round() === null || DSPractice.round().state().done > %d" % state["done"], timeout=5)
    game.check(game.wait_for("!document.getElementById('pp-done').hidden"), "%s: the level finished" % level)
    return game.text("#pp-result-detail")


def practice_first_visit(game):
    game.check(game.wait_for("!document.getElementById('pp-ask').hidden"), "it asks what the learner uses")
    game.click("#pp-use-mouse")
    said = play_level(game, "mixed")
    game.check("100%" in said, "All together, right the first time: %s" % said)
    game.expect_complete = True       # finishing All together completes it


def practice_came_back(game):
    game.check(game.wait_for("!document.getElementById('pp-levels').hidden"), "it remembers the mouse: straight to the levels")
    best = game.text(".pp-level[data-level=mixed] span")
    game.check("Best: 100%" in best, "came back with: %s" % best)


# ---------------------------------------------------------------- the lessons

def first_visit(game):
    game.wait_for(STARTED)
    if game.js(PRACTICE):
        return practice_first_visit(game)
    do_check(game)
    game.check(game.wait_for(DONE), "the check finished")
    result = game.text("#result")
    game.check("100%" in result, "all right: %s" % result)
    game.expect_complete = True       # a passed check sets the status "passed"


def came_back(game):
    game.wait_for(STARTED)
    if game.js(PRACTICE):
        return practice_came_back(game)
    # The lesson opens on its first Learn page, which shows the learner's best.
    game.wait_for("document.getElementById('learn-best').textContent !== ''")
    best = game.text("#learn-best")
    game.check(best.startswith("Your best: 100%"), "came back with: %s" % best)
