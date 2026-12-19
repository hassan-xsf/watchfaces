# Search engines and AI answer engines get real HTML instead of an empty app shell.
# Runs at the end of tools/build_site.py (or alone: python tools/prerender.py) and writes into dist/:
#   index.html, install.html, submit.html, face/<id>.html   the page as the app renders it, own title,
#                                                          description, canonical, share tags, JSON-LD
#   sitemap.xml, robots.txt, llms.txt
# app.js keeps the written markup on first load (main[data-pre]) and only wires it up, so nothing flashes.
# Cloudflare serves /face/aurora from face/aurora.html (html_handling auto-trailing-slash).
import datetime
import functools
import html
import http.server
import json
import re
import threading
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://watchfaces.ihassn.com"
PERSON = {"@type": "Person", "name": "Hassan Shakil", "url": "https://ihassn.com",
          "sameAs": ["https://github.com/hassan-xsf"]}


def serve(dist, shell):
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass

        def do_GET(self):  # app routes have no file yet: hand back the shell, like Cloudflare's SPA fallback
            if "." not in self.path.split("?")[0].rsplit("/", 1)[-1]:
                self.send_response(200)
                self.send_header("content-type", "text/html; charset=utf-8")
                self.end_headers()
                self.wfile.write(shell)
                return
            super().do_GET()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(dist)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def live_counts():
    # bake today's real counts in so the first paint already sorts by likes; "mine" stays empty for everyone
    try:
        req = urllib.request.Request(SITE + "/api/likes", headers={"user-agent": "watchfaces-build"})
        j = json.load(urllib.request.urlopen(req, timeout=10))
        return {"counts": j.get("counts", {}), "downloads": j.get("downloads", {}), "mine": []}
    except Exception as e:
        print("prerender: live counts unavailable, using zeros:", e)
        return {"counts": {}, "downloads": {}, "mine": []}


def snapshot(base, routes, counts):
    from playwright.sync_api import sync_playwright
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={"width": 1440, "height": 900})
        page.route("**/api/**", lambda r: r.fulfill(json=counts) if r.request.method == "GET" else r.abort())
        for path in routes:
            page.goto(base + path)
            page.wait_for_function("!document.querySelector('#main .loading')")
            page.wait_for_load_state("networkidle")
            out[path] = page.eval_on_selector("#main", "m => m.innerHTML")
        b.close()
    return out


def lastmod(d):
    t = max(f.stat().st_mtime for f in d.iterdir())
    return datetime.date.fromtimestamp(t).isoformat()


def page_html(shell, path, title, desc, main, ld, image=None):
    e = lambda s: html.escape(s, quote=True)
    url = SITE + ("/" if path == "/" else path)
    h = shell
    h = re.sub(r"<title>.*?</title>", f"<title>{e(title)}</title>", h, count=1)
    for pat, val in [(r'(<meta name="description" content=")[^"]*', desc), (r'(<meta property="og:title" content=")[^"]*', title),
                     (r'(<meta property="og:description" content=")[^"]*', desc), (r'(<meta property="og:url" content=")[^"]*', url),
                     (r'(<link rel="canonical" href=")[^"]*', url)]:
        h = re.sub(pat, lambda m: m.group(1) + e(val), h, count=1)
    if image:
        src, w, hh = image
        h = re.sub(r'(<meta property="og:image" content=")[^"]*', lambda m: m.group(1) + e(src), h, count=1)
        h = re.sub(r'(<meta property="og:image:width" content=")[^"]*', lambda m: m.group(1) + str(w), h, count=1)
        h = re.sub(r'(<meta property="og:image:height" content=")[^"]*', lambda m: m.group(1) + str(hh), h, count=1)
    ld_tag = '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace("</", "<\\/") + "</script>\n"
    h = h.replace("</head>", ld_tag + "</head>", 1)
    h, n = re.subn(r'<main id="main" tabindex="-1">.*?</main>',
                   lambda m: f'<main id="main" tabindex="-1" data-pre="{e(path)}">{main}</main>', h, count=1, flags=re.S)
    assert n == 1, "main not found in index.html"
    return h


def main(dist=ROOT / "dist"):
    cat = json.loads((dist / "catalog.json").read_text(encoding="utf-8"))
    shell = (ROOT / "site" / "index.html").read_text(encoding="utf-8")  # the source, so a rerun never stacks
    faces, devs = cat["faces"], {d["id"]: d["name"] for d in cat["devices"]}
    routes = ["/", "/install", "/submit"] + [f"/face/{f['id']}" for f in faces]
    srv = serve(dist, shell.encode())
    try:
        snap = snapshot(f"http://127.0.0.1:{srv.server_port}", routes, live_counts())
    finally:
        srv.shutdown()

    all_devs = ", ".join(devs.values())
    site_ld = {"@type": "WebSite", "@id": SITE + "/#site", "name": "Watchfaces", "url": SITE + "/", "inLanguage": "en",
               "description": f"Free watch faces for {all_devs}.", "publisher": PERSON}
    pages = {}  # path -> (file, html)

    home_desc = (f"{len(faces)} free Xiaomi watch faces for Mi Band 10 Pro, 9 Pro, 8 Pro, Mi Band 10, 9, Redmi Watch 4, 6 "
                 "and Xiaomi Watch S3, S4. Try each one live in your browser, then download and install it with Gadgetbridge.")
    pages["/"] = ("index.html", page_html(shell, "/", "Free Xiaomi Watch Faces for Mi Band, Redmi Watch & Watch S4", home_desc, snap["/"], {
        "@context": "https://schema.org", "@graph": [
            site_ld,
            {"@type": "CollectionPage", "name": "Free Xiaomi watch faces", "url": SITE + "/", "isPartOf": {"@id": SITE + "/#site"},
             "mainEntity": {"@type": "ItemList", "numberOfItems": len(faces), "itemListElement": [
                 {"@type": "ListItem", "position": i + 1, "url": f"{SITE}/face/{f['id']}", "name": f"{f['name']} watch face"}
                 for i, f in enumerate(faces)]}},
            {"@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": x["q"], "acceptedAnswer": {"@type": "Answer", "text": x["a"]}} for x in cat["faq"]]},
        ]}))
    pages["/install"] = ("install.html", page_html(
        shell, "/install", "How to install a watch face on a Mi Band or Xiaomi watch",
        "Install a custom watch face on a Mi Band, Redmi Watch or Xiaomi Watch with Gadgetbridge: pair once, get the auth key, "
        "then install any .face file in seconds.", snap["/install"],
        {"@context": "https://schema.org", "@type": "WebPage", "name": "Install a watch face", "url": SITE + "/install",
         "isPartOf": {"@id": SITE + "/#site"}, "author": PERSON}))
    pages["/submit"] = ("submit.html", page_html(
        shell, "/submit", "Submit a watch face · Watchfaces",
        "Made a watch face for a Xiaomi band or watch? Send it by email or a GitHub pull request and it goes on the site, free for everyone.",
        snap["/submit"], {"@context": "https://schema.org", "@type": "WebPage", "name": "Submit a watch face",
                          "url": SITE + "/submit", "isPartOf": {"@id": SITE + "/#site"}}))
    for f in faces:
        path, names = f"/face/{f['id']}", [devs[d] for d in devs if d in f["files"]]
        img = f"{SITE}/faces/{f['id']}/preview.webp"
        author = {"@type": "Person", "name": f.get("author") or "Community", **({"url": f["author_url"]} if f.get("author_url") else {})}
        pages[path] = (f"face/{f['id']}.html", page_html(
            shell, path, f"{f['name']} · Free Xiaomi watch face for Mi Band, Redmi Watch",
            f"{f['description']} Free download for {', '.join(names)}.", snap[path], {
                "@context": "https://schema.org", "@graph": [
                    {"@type": "SoftwareApplication", "name": f"{f['name']} watch face", "description": f["description"],
                     "url": SITE + path, "image": img, "applicationCategory": "LifestyleApplication",
                     "applicationSubCategory": f"{f['category']} watch face", "operatingSystem": ", ".join(names),
                     "fileFormat": "application/octet-stream", "author": author, "isPartOf": {"@id": SITE + "/#site"},
                     "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
                     "downloadUrl": [f"{SITE}/faces/{f['id']}/{f['id']}_{d}.face" for d in f["files"]]},
                    {"@type": "BreadcrumbList", "itemListElement": [
                        {"@type": "ListItem", "position": 1, "name": "Faces", "item": SITE + "/"},
                        {"@type": "ListItem", "position": 2, "name": f["category"], "item": f"{SITE}/?c={urllib.parse.quote(f['category'])}"},
                        {"@type": "ListItem", "position": 3, "name": f["name"], "item": SITE + path}]},
                ]}, image=(img, 336, 480)))

    for file, h in pages.values():
        (dist / file).parent.mkdir(parents=True, exist_ok=True)
        (dist / file).write_text(h, encoding="utf-8")

    today = datetime.date.today().isoformat()
    urls = [("/", today), ("/install", today), ("/submit", today)] + \
           [(f"/face/{f['id']}", lastmod(ROOT / "faces" / f["id"])) for f in faces]
    (dist / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        "".join(f"  <url><loc>{SITE}{u}</loc><lastmod>{d}</lastmod></url>\n" for u, d in urls) + "</urlset>\n", encoding="utf-8")
    (dist / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
    (dist / "llms.txt").write_text(
        f"# Watchfaces\n\n> {len(faces)} free, open-source watch faces for Xiaomi bands and watches: {all_devs}. "
        "Every face has a live in-browser preview and a .face download per watch, installed with Gadgetbridge on Android.\n\n"
        f"## Pages\n\n- [All faces]({SITE}/): browse by category and watch, sorted by likes\n"
        f"- [Install guide]({SITE}/install): pair once with Mi Fitness, get the auth key, install with Gadgetbridge\n"
        f"- [Submit a face]({SITE}/submit): by email or GitHub pull request\n- [Source on GitHub]({cat['repo']})\n\n"
        "## Questions\n\n" + "".join(f"### {x['q']}\n{x['a']}\n\n" for x in cat["faq"]) +
        "## Faces\n\n" + "".join(f"- [{f['name']}]({SITE}/face/{f['id']}): {f['description']} ({f['category']})\n" for f in faces),
        encoding="utf-8")
    print(f"prerender: {len(pages)} pages, sitemap.xml ({len(urls)} urls), robots.txt, llms.txt")


if __name__ == "__main__":
    main()
