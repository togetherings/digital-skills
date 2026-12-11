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

# What a learner who knows the lesson taps next: the task's own "Show me" target (read without pressing Show
# me, so it still counts), or the right answer to a question. "over" once the task is done.
NEXT = """(() => {
  var it = dsGame.item();
  if (!it || !document.getElementById('after').hidden) return 'over';
  if (it.ask) return it.ask.right === 'scam' ? '#answer-scam' : '#answer-safe';
  return '#phone [data-target="' + it.hint(dsGame.phone.state()) + '"]';
})()"""
WORK = "!document.getElementById('work').hidden"
DONE = "!document.getElementById('done').hidden"


def do_task(game):
    """Does the task on screen the right way, and returns what the game said."""
    for _ in range(40):
        target = game.js(NEXT)
        if target == "over":
            break
        game.click(target)
        game.page.wait_for_timeout(60)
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


def first_visit(game):
    do_check(game)
    game.check(game.wait_for(DONE), "the check finished")
    result = game.text("#result")
    game.check("100%" in result, "all right: %s" % result)
    game.expect_complete = True       # a passed check sets the status "passed"


def came_back(game):
    # The lesson opens on its first Learn page, which shows the learner's best.
    game.wait_for("document.getElementById('learn-best').textContent !== ''")
    best = game.text("#learn-best")
    game.check(best.startswith("Your best: 100%"), "came back with: %s" % best)
