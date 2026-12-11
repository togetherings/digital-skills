# Faya Digital Skills

**[Play it](https://togetherings.github.io/digital-skills/)** · [Download Faya Digital Skills](https://github.com/togetherings/digital-skills/releases/latest)

Lessons for using phones and computers, on a pretend phone that works like a real Android phone: unlocking it, the
three buttons, the notification panel, and spotting scams. Made for learners in West Africa, but not for one country
or one syllabus.

A Scored Game made with [Edugame Kit](https://github.com/togetherings/edugame-kit): one zip works in Kolibri
(through Kolibri Studio, with Edugame Hub scoreboards for Scored Games), in Moodle and other SCORM 1.2 learning
systems, and unzipped on RACHEL.

## How it plays

Each lesson is a package (its own zip in Kolibri), in three parts: **Learn** (short pages, with the phone beside them
to try things on), **Practise** (tasks with "Show me", which rings what to tap next), and **Check** (scored: 80%
passes). A task in the check counts when it's done without Show me, without skipping, and without the mistake it
watches for, like tapping a scam link.

| Lesson | Group | What it teaches |
| --- | --- | --- |
| Phone first steps | Using a phone | Unlock with a PIN, open apps, all apps, Back, Home, Recent apps, the notification panel and quick settings, Settings |
| Scam or not? | Staying safe | Signs of a scam in messages and web pages, deleting one without tapping its link, checking in the real app |

Everything on the phone is made up: Faya brands (Faya Mobile, Faya Pay ...), our own games (Plenty Heaps, Bobo na
Mi), West African first names, phone numbers with 555 in them, and the kola (KL), a made-up currency.

## The pretend phone: Edugame Devices

`devices/` is the phone, written so other games can use it too (a calculator lesson, say): it knows nothing about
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
