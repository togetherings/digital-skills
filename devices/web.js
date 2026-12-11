/*
  Edugame Devices: the web, for the pretend browsers. Pages are plain HTML files (real ones, fetched by a tool, and
  pages written by hand), which a game hands over through opts.web:

    web: {
      has(url)    -> true if there's a page at that address
      load(url)   -> Promise of the page's HTML (text), or null
      asset(url)  -> where a picture at that address is (a file path), or null
      rebase(url) -> optional: [from, to], for a page seen at another address (a copy on a local server): its links
                     that start with from start with to instead
    }

  EdugameDevices.web.fileFor(url) is where a page or picture is kept, by its address: host and path, with
  : * ? " < > | and \ as ~ (tools/web-pages/make.py uses the same rule). Pages are shown inside the device, never
  in a frame, so a lesson sees every link and button: EdugameDevices.web.render(html, url, opts) parses a page with
  the browser's own parser and keeps only what reading needs (no scripts, styles, frames, or outside requests).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};

  var TAGS = ("h1 h2 h3 h4 h5 h6 p a ul ol li dl dt dd table thead tbody tfoot tr th td caption b strong i em u small " +
    "sup sub br hr img figure figcaption blockquote div span section footer header nav main article aside code pre " +
    "abbr cite q s del ins time mark label input button select option textarea form").split(" ");
  var DROP = ["script", "style", "iframe", "object", "embed", "link", "meta", "template", "svg", "math", "video", "audio", "canvas", "noscript", "head", "title"];
  var ATTRS = ["alt", "title", "colspan", "rowspan", "lang", "dir", "type", "name", "value", "placeholder", "data-id", "scope"];
  var CLASSES = ["infobox", "wikitable", "thumb", "thumbinner", "thumbcaption", "references", "reference", "gallery"];

  /** Where a page or picture is kept, by its address: "simple.wikipedia.org/wiki/Cassava". */
  function fileFor(url) {
    var m = String(url).match(/^[a-z]+:\/\/([^\/?#]+)([^?#]*)/i);
    if (!m) return null;
    var path = m[2];
    try { path = decodeURIComponent(path); } catch (e) { /* keep it as it is */ }
    path = path.replace(/^\/+|\/+$/g, "") || "index";
    return (m[1].toLowerCase() + "/" + path).replace(/[:*?"<>|\\]/g, "~");
  }

  /** An address as typed or linked, made whole: "box.lan/home" -> "http://box.lan/home" (https unless secure: false). */
  function normal(url, base, insecureHosts) {
    url = String(url || "").trim();
    if (!url) return null;
    if (url.charAt(0) === "#" && base) return base.split("#")[0] + url;
    if (/^\/\//.test(url)) url = "https:" + url;
    else if (url.charAt(0) === "/" && base) url = base.match(/^[a-z]+:\/\/[^\/]+/i)[0] + url;
    else if (!/^[a-z]+:\/\//i.test(url)) {
      var host = url.split(/[\/?#]/)[0].toLowerCase();
      url = ((insecureHosts || []).indexOf(host) >= 0 ? "http://" : "https://") + url;
    }
    var m = url.match(/^([a-z]+):\/\/([^\/?#]+)([^?#]*)(\?[^#]*)?(#.*)?$/i);
    if (!m) return null;
    var path = m[3] || "/";
    try { path = encodeURI(decodeURIComponent(path)).replace(/%20/g, "_"); } catch (e) { /* keep */ }
    return m[1].toLowerCase() + "://" + m[2].toLowerCase() + path + (m[4] || "") + (m[5] || "");
  }

  /** What a page's address shows: no "https://", and no "/" at the end of a host. */
  function shown(url) {
    var s = String(url || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
    try { s = decodeURI(s); } catch (e) { /* keep */ }
    return s;
  }

  /**
    A page, ready to show: { title, description, body (a <div>), links: [addresses] }. opts: asset(url) for
    pictures; insecure, hosts that are http; rebase, [from, to] for links; idPrefix, so a page's ids can't clash with
    the game's.
  */
  function render(html, url, opts) {
    opts = opts || {};
    var doc = new DOMParser().parseFromString(String(html || ""), "text/html");
    var titleEl = doc.querySelector("title"), desc = doc.querySelector('meta[name="description"]');
    var out = document.createElement("div");
    out.className = "egd-web-page";
    var prefix = opts.idPrefix || "w-";
    var links = [];

    function copy(node, into) {
      Array.prototype.forEach.call(node.childNodes, function (n) {
        if (n.nodeType === 3) { into.appendChild(document.createTextNode(n.nodeValue)); return; }
        if (n.nodeType !== 1) return;
        var tag = n.tagName.toLowerCase();
        if (DROP.indexOf(tag) >= 0) return;
        if (TAGS.indexOf(tag) < 0) { copy(n, into); return; }      // an unknown wrapper: keep what's in it
        var el = document.createElement(tag === "form" ? "div" : tag);
        if (tag === "form") el.setAttribute("data-form", "");
        ATTRS.forEach(function (a) { if (n.hasAttribute(a)) el.setAttribute(a, n.getAttribute(a)); });
        if (n.hasAttribute("id")) el.id = prefix + n.getAttribute("id");
        var classes = (n.getAttribute("class") || "").split(/\s+/).filter(function (c) { return CLASSES.indexOf(c) >= 0; });
        if (classes.length) el.className = classes.join(" ");
        if (tag === "a") {
          // Links never really go anywhere: the browser follows them (and a middle click can't open a real tab).
          var href = n.getAttribute("href");
          if (href) {
            var to = normal(href, url, opts.insecure);
            if (opts.rebase && to.indexOf(opts.rebase[0]) === 0) to = opts.rebase[1] + to.slice(opts.rebase[0].length);
            el.setAttribute("data-href", to);
            el.setAttribute("role", "link");
            el.setAttribute("tabindex", "0");
            el.setAttribute("data-target", "link:" + (to.indexOf("#") >= 0 && to.split("#")[0] === url.split("#")[0] ? to : to.split("#")[0]));
            if (links.indexOf(to.split("#")[0]) < 0 && to.split("#")[0] !== url.split("#")[0]) links.push(to.split("#")[0]);
          }
        }
        if (tag === "img") {
          var src = normal(n.getAttribute("src"), url, opts.insecure);
          var file = src && opts.asset ? opts.asset(src) : null;
          if (!file) return;
          el.setAttribute("src", file);
          el.addEventListener("error", function () { if (el.parentNode) el.parentNode.removeChild(el); });
          ["width", "height"].forEach(function (a) { if (n.hasAttribute(a)) el.setAttribute(a, n.getAttribute(a)); });
        }
        if (tag === "button") el.setAttribute("type", "button");
        copy(n, el);
        into.appendChild(el);
      });
    }
    copy(doc.body || doc.documentElement, out);
    return {
      title: titleEl ? titleEl.textContent.trim() : shown(url),
      description: desc ? desc.getAttribute("content") : "",
      body: out,
      links: links
    };
  }

  D.web = { fileFor: fileFor, normal: normal, shown: shown, render: render };
})();
