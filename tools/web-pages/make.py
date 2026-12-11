"""
Real web pages for the pretend browser: fetches each address in tools/web-pages/<language>.txt from its site,
tidies it, and saves it as web/<language>/<host>/<path>.html, with its pictures beside it.

    python tools/web-pages/make.py            # every language
    python tools/web-pages/make.py fr         # one language

GitHub runs it for you: the Actions tab, "Update web pages", Run workflow. Needs Beautiful Soup
(pip install beautifulsoup4). It never changes a page's words. It only:
  * leaves out what doesn't work offline or isn't part of reading: edit links, navigation boxes, maintenance
    notices, the table of contents (the browser can't jump around it), scripts, and styles;
  * keeps a dictionary page's section for its language only (Wiktionary's other languages);
  * keeps up to MAX_PICTURES pictures (small copies), and credits each one (small icons and the other pictures are
    left out, as they couldn't show offline);
  * adds the page's title, description, licence, and address in the standard places (<title>, <meta>, <link>),
    and a footer saying where the page is from, when, under what licence, and that its layout was changed.

Sites it knows: MediaWiki sites (Wikipedia, Wiktionary, Vikidia ...), through their own API. Pages written by hand
(our own made-up sites) live in web/ too: the tool only replaces or removes pages it made itself (they say so in
<meta name="generator">).
"""
import datetime
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

from bs4 import BeautifulSoup, Comment

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
WEB = os.path.join(ROOT, "web")
GENERATOR = "Faya Digital Skills web pages tool"
USER_AGENT = "FayaDigitalSkills-WebPages/1.0 (https://github.com/togetherings/digital-skills)"
MAX_PICTURES = 3
PICTURE_WIDTH = 330            # one of Wikimedia's standard widths (https://w.wiki/GHai)

# Left out: what doesn't work offline or isn't part of reading.
DROP = [
    "script", "style", "link", "meta", "noscript", ".mw-editsection", ".navbox", ".navbox-styles", ".vertical-navbox",
    ".noprint", ".mw-empty-elt", ".metadata", ".ambox", ".ombox", ".tmbox", ".mbox-small", "#toc", ".toc",
    ".mw-jump-link", ".printfooter", "#coordinates", ".mw-authority-control", ".sistersitebox", ".mw-indicators",
    ".Z3988",                                     # citation data for reference managers, never shown
]
KEEP_ATTRS = {"href", "src", "alt", "title", "colspan", "rowspan", "id", "lang", "dir", "scope", "width", "height"}
KEEP_CLASSES = {"infobox", "wikitable", "thumb", "thumbinner", "thumbcaption", "references", "reference", "gallery"}
# Wiktionary: the section to keep, by the page list's language
LANGUAGE_SECTION = {"en": ["English"], "fr": ["Français"]}

# Shown at the bottom of every page, in the page's language
FOOTER = {
    "en": {
        "from": "This page is from {site}, {url}, as it was on {date} (version {revision}).",
        "licence": "Its text is available under the {licence}. Only its layout was changed for this lesson.",
        "picture": "Picture: {name}, by {artist}, {licence}.",
    },
    "fr": {
        "from": "Cette page vient de {site}, {url}, telle qu'elle était le {date} (version {revision}).",
        "licence": "Son texte est disponible sous la licence {licence}. Seule sa mise en page a changé pour cette leçon.",
        "picture": "Image : {name}, par {artist}, {licence}.",
    },
}


# ------------------------------------------------------------------ addresses and files

def file_for(url):
    """Where a page or picture lives in web/<language>/: its host and path, with the characters some systems
    can't have in file names (: * ? " < > | \\) as ~. The pretend browser uses the same rule."""
    u = urllib.parse.urlsplit(url)
    path = urllib.parse.unquote(u.path).strip("/") or "index"
    return re.sub(r'[:*?"<>|\\]', "~", u.netloc + "/" + path)


def page_file(lang, url):
    return os.path.join(WEB, lang, file_for(url) + ".html")


def read_list(lang):
    with open(os.path.join(HERE, lang + ".txt"), encoding="utf-8") as f:
        return [line.strip() for line in f if line.strip() and not line.lstrip().startswith("#")]


def normal(url):
    """An address as the pretend browser compares them: https, no fragment, spaces as underscores."""
    u = urllib.parse.urlsplit(url)
    path = urllib.parse.quote(urllib.parse.unquote(u.path).replace(" ", "_"), safe="/:'(),_-.~!*;@&=+$")
    return urllib.parse.urlunsplit(("https", u.netloc, path, u.query, ""))


# ------------------------------------------------------------------ fetching

def get(url, params=None, binary=False):
    if params:
        url += "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
            time.sleep(0.3)                       # a polite pace for the sites' servers
            return data if binary else json.loads(data.decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and attempt < 2:
                time.sleep(5 * (attempt + 1))
                continue
            raise


_sites = {}


def site(host):
    """A MediaWiki site's API address, name, and licence."""
    if host not in _sites:
        api = "https://%s/w/api.php" % host
        info = get(api, {"action": "query", "meta": "siteinfo", "siprop": "general|rightsinfo", "format": "json", "formatversion": 2})
        q = info["query"]
        _sites[host] = {"api": api, "name": q["general"]["sitename"], "licence": q["rightsinfo"]["text"],
                        "licence_url": q["rightsinfo"]["url"]}
    return _sites[host]


def title_of(url):
    path = urllib.parse.unquote(urllib.parse.urlsplit(url).path)
    if not path.startswith("/wiki/"):
        raise ValueError("not a /wiki/ address: %s" % url)
    return path[len("/wiki/"):].replace("_", " ")


# ------------------------------------------------------------------ tidying

def wanted_section(root, names):
    """Keeps only the section whose level-2 heading is one of names (a dictionary page's language)."""
    kids = [k for k in root.children if getattr(k, "name", None)]
    def heading(k):
        h = k if k.name == "h2" else k.find("h2") if "mw-heading2" in (k.get("class") or []) else None
        return h.get_text(" ", strip=True) if h else None
    if not any(heading(k) in names for k in kids):
        return
    keep = False
    for k in kids:
        text = heading(k)
        if text is not None:
            keep = text in names
        if not keep:
            k.decompose()


def tidy(text_html, host, lang, pages):
    """The article's HTML, tidied; and the pictures it keeps, as [(address, file name)]."""
    soup = BeautifulSoup(text_html, "html.parser")
    root = soup.find(class_="mw-parser-output") or soup
    for c in root.find_all(string=lambda s: isinstance(s, Comment)):
        c.extract()
    for sel in DROP:
        for el in root.select(sel):
            el.decompose()
    if "wiktionary" in host:
        wanted_section(root, LANGUAGE_SECTION.get(lang, []))

    # Links: ones to pages we have stay links, to their real address; links that only edit, or that go to a page
    # that doesn't exist yet (red links), become plain words; other links stay, and lead to "not in this lesson".
    for a in root.find_all("a"):
        href = a.get("href", "")
        classes = a.get("class") or []
        if "new" in classes or href.startswith("/w/index.php") or "action=edit" in href:
            a.unwrap()
            continue
        if href.startswith("#"):
            continue
        if href.startswith("//"):
            href = "https:" + href
        elif href.startswith("/"):
            href = "https://%s%s" % (host, href)
        elif href.startswith("./"):
            href = "https://%s/wiki/%s" % (host, href[2:])
        if "/wiki/File:" in href or "/wiki/Fichier:" in href:
            a.unwrap()                            # a picture's own page: not one we fetch
            continue
        a["href"] = href

    # Pictures: the first MAX_PICTURES of a useful size, as small copies; the rest left out, with their frames.
    pictures = []
    why = {"icon": 0, "not a copy we can keep": 0, "too many": 0}
    for img in root.find_all("img"):
        if img.decomposed:                        # left out with a frame already
            continue
        src = img.get("src", "")
        if src.startswith("//"):
            src = "https:" + src
        w = int(img.get("width") or 0)
        frame = img.find_parent(["figure"]) or img.find_parent(class_="thumb")
        if 0 < w < 30:
            img.decompose()                       # small icons (flags, symbols): their words stay
            why["icon"] += 1
            continue
        if not re.match(r"https://(upload|thumb)\.wikimedia\.org/", src) or src.split("?")[0].endswith(".svg"):
            why["not a copy we can keep"] += 1
            if why["not a copy we can keep"] <= 2:
                print("     picture left out: %s" % src[:120])
            (frame or img).decompose()
            continue
        if len(pictures) >= MAX_PICTURES:
            why["too many"] += 1
            (frame or img).decompose()
            continue
        src = src.split("?")[0]                   # no tracking: ?utm_source=...
        # The page's own small copy: Wikimedia only makes copies at its standard widths, so a big one becomes 330px.
        m = re.search(r"/(\d+)px-", src)
        if m and int(m.group(1)) > PICTURE_WIDTH:
            src = src.replace(m.group(0), "/%dpx-" % PICTURE_WIDTH)
        name = picture_name(src)
        pictures.append((src, name))
        img["src"] = src
        for attr in ("srcset", "data-file-width", "data-file-height", "decoding", "loading"):
            if img.has_attr(attr):
                del img[attr]

    if any(why.values()):
        print("     pictures kept: %d; left out: %s" % (len(pictures), ", ".join("%s %d" % kv for kv in why.items() if kv[1])))
    for el in root.find_all(True):
        for attr in list(el.attrs):
            if attr == "class":
                keep = [c for c in el["class"] if c in KEEP_CLASSES]
                if keep:
                    el["class"] = keep
                else:
                    del el["class"]
            elif attr not in KEEP_ATTRS:
                del el[attr]
    for span in root.find_all("span"):
        if not span.attrs:
            span.unwrap()
    return root.decode_contents().strip(), pictures


def picture_name(src):
    """The picture's file on the wiki: .../thumb/a/ab/Name.jpg/320px-Name.jpg -> Name.jpg."""
    parts = urllib.parse.unquote(urllib.parse.urlsplit(src).path).split("/")
    return parts[parts.index("thumb") + 3] if "thumb" in parts else parts[-1]


def credits_for(api, names):
    """Each picture's author and licence, from the wiki."""
    out = {}
    if not names:
        return out
    data = get(api, {"action": "query", "titles": "|".join("File:" + n for n in names), "prop": "imageinfo",
                     "iiprop": "extmetadata", "iiextmetadatafilter": "Artist|LicenseShortName", "format": "json", "formatversion": 2})
    for page in data["query"].get("pages", []):
        meta = (page.get("imageinfo") or [{}])[0].get("extmetadata", {})
        artist = BeautifulSoup(meta.get("Artist", {}).get("value", "?"), "html.parser").get_text(" ", strip=True)
        out[page["title"].split(":", 1)[1]] = (artist or "?", meta.get("LicenseShortName", {}).get("value", "?"))
    return out


def description(body):
    """The first sentence or two of the first paragraph: what search results show."""
    soup = BeautifulSoup(body, "html.parser")
    for p in soup.find_all("p"):
        text = re.sub(r"\[\d+\]", "", p.get_text())
        text = re.sub(r"\s+", " ", text).strip()
        if len(text) > 40:
            if len(text) <= 200:
                return text
            cut = text[:200]
            end = max(cut.rfind(". "), cut.rfind("! "), cut.rfind("? "))
            return cut[:end + 1] if end > 60 else cut.rsplit(" ", 1)[0] + "…"
    return ""


# ------------------------------------------------------------------ making a page

def make_page(lang, url, all_urls):
    host = urllib.parse.urlsplit(url).netloc
    s = site(host)
    parsed = get(s["api"], {"action": "parse", "page": title_of(url), "prop": "text|revid|displaytitle", "redirects": 1,
                            "disableeditsection": 1, "disabletoc": 1, "format": "json", "formatversion": 2})
    if "error" in parsed:
        raise ValueError(parsed["error"].get("info", "not found"))
    p = parsed["parse"]
    body, pictures = tidy(p["text"], host, lang, all_urls)
    title = BeautifulSoup(p["displaytitle"], "html.parser").get_text()
    credits = credits_for(s["api"], [n for _, n in pictures])
    kept = []
    for src, name in pictures:
        dest = os.path.join(WEB, lang, file_for(src))
        if not os.path.exists(dest):
            data, tried = None, src
            for width in [None, 330, 250, 120]:   # Wikimedia makes small copies at standard widths only
                m = re.search(r"/(\d+)px-", src)
                if width and not m:
                    break
                tried = src.replace(m.group(0), "/%dpx-" % width) if width else src
                try:
                    data = get(tried, binary=True)
                    break
                except Exception as e:
                    error = e
            if data is not None and tried != src:
                body = body.replace(html.escape(src, quote=True), html.escape(tried, quote=True))
                src = tried
                dest = os.path.join(WEB, lang, file_for(src))
            if data is None:                      # a picture that won't come is left out, not the page
                e = error
                print("     picture left out (%s): %s" % (e, src))
                body = body.replace(html.escape(src, quote=True), "").replace(src, "")
                continue
            if os.path.exists(dest):
                kept.append((src, name))
                continue
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, "wb") as f:
                f.write(data)
        kept.append((src, name))
    pictures = kept

    words = FOOTER.get(lang, FOOTER["en"])
    today = datetime.date.today().isoformat()
    lines = [words["from"].format(site=html.escape(s["name"]), url='<a href="%s">%s</a>' % (html.escape(url), html.escape(url)),
                                  date=today, revision=p["revid"]),
             words["licence"].format(licence='<a href="%s">%s</a>' % (html.escape(s["licence_url"]), html.escape(s["licence"])))]
    for _, name in pictures:
        artist, lic = credits.get(name, ("?", "?"))
        lines.append(words["picture"].format(name=html.escape(name), artist=html.escape(artist), licence=html.escape(lic)))
    footer = "\n".join("<p>%s</p>" % line for line in lines)
    doc = """<!doctype html>
<html lang="{lang}" data-revision="{rev}">
<head>
<meta charset="utf-8">
<title>{title} - {site}</title>
<meta name="description" content="{desc}">
<meta name="generator" content="{gen}">
<link rel="canonical" href="{url}">
<link rel="license" href="{licence}">
</head>
<body>
<h1>{title}</h1>
{body}
<footer>
{footer}
</footer>
</body>
</html>
""".format(lang=lang, rev=p["revid"], title=html.escape(title), site=html.escape(s["name"]), desc=html.escape(description(body)),
           gen=GENERATOR, url=html.escape(url), licence=html.escape(s["licence_url"]), body=body, footer=footer)
    path = page_file(lang, url)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    old = None
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            old = f.read()
    # Unchanged pages keep their old date, so updating only shows what really changed.
    if old and re.sub(r'data-revision="\d+"|\d{4}-\d\d-\d\d', "", old) == re.sub(r'data-revision="\d+"|\d{4}-\d\d-\d\d', "", doc) \
            and 'data-revision="%s"' % p["revid"] in old:
        return False
    with open(path, "w", encoding="utf-8") as f:
        f.write(doc)
    return True


def made_by_tool(path):
    with open(path, encoding="utf-8") as f:
        return GENERATOR in f.read(2000)


def run(langs):
    problems, made, changed, removed = [], 0, 0, 0
    for lang in langs:
        urls = [normal(u) for u in read_list(lang)]
        keep = set()
        for url in urls:
            keep.add(os.path.abspath(page_file(lang, url)))
            try:
                changed += make_page(lang, url, urls)
                made += 1
                print("ok   %s" % url)
            except Exception as e:           # one bad page shouldn't stop the rest
                problems.append("%s: %s" % (url, e))
                print("FAIL %s: %s" % (url, e))
        # Pages the tool made that are no longer on the list go (pages written by hand stay).
        for root, dirs, files in os.walk(os.path.join(WEB, lang)):
            for name in files:
                path = os.path.abspath(os.path.join(root, name))
                if name.endswith(".html") and path not in keep and made_by_tool(path):
                    os.remove(path)
                    removed += 1
    print("\n%d pages made (%d changed), %d removed, %d problems." % (made, changed, removed, len(problems)))
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as f:
            f.write("### Web pages\n\n%d pages made (%d changed), %d removed.\n\n" % (made, changed, removed))
            if problems:
                f.write("Pages that couldn't be made (check the address in tools/web-pages/):\n\n")
                f.write("\n".join("- %s" % p for p in problems) + "\n")
    return problems


if __name__ == "__main__":
    langs = sys.argv[1:] or sorted(n[:-4] for n in os.listdir(HERE) if n.endswith(".txt"))
    run(langs)
