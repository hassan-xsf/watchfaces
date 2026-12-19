# Builds the static site into dist/ (deploy with: npx wrangler deploy, see wrangler.jsonc)
#   site/*                     -> dist/
#   faces/<id>/preview.png     -> dist/faces/<id>/preview.webp
#   faces/<id>/anim.webp       -> dist/faces/<id>/ (hover clip, from tools/capture_anims.py)
#   faces/<id>/*.face          -> dist/faces/<id>/
#   catalog of every face      -> dist/catalog.json
# Optional: --zips writes one zip per device into zips/ for the GitHub release.
#   static HTML, sitemap, robots, llms.txt -> tools/prerender.py (run at the end)
# Usage: python tools/build_site.py [--zips] [--no-prerender]
import json
import shutil
import sys
import zipfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
REPO = "https://github.com/hassan-xsf/watchfaces"
# shown first under "Popular", in this order
POPULAR = ["flappy-bird", "tic-tac-toe", "calculator", "expenses", "aurora", "bonsai",
           "nixie", "split-flap", "koi", "wanted", "lighthouse", "stained-glass"]
# home page questions, also written as FAQPage JSON-LD by tools/prerender.py
FAQ = [
    ("Are these Xiaomi watch faces free?",
     "Yes. Every face here is free to download, with no sign-up and no ads. The source is on GitHub under the MIT licence."),
    ("Which Xiaomi watches and bands are supported?",
     "Mi Band 10 Pro, Mi Band 9 Pro, Mi Band 8 Pro, Mi Band 10, Mi Band 9, Redmi Watch 4, Redmi Watch 6, Xiaomi Watch S3 and Xiaomi Watch S4. Each face is built separately for each watch's screen."),
    ("How do I install a custom watch face on a Mi Band or Xiaomi watch?",
     "Download the .face file for your watch, open it with Gadgetbridge on your Android phone and tap Install. Then long-press the watch's home screen and pick the new face. The install guide covers the one-time pairing."),
    ("Can I install these faces with Mi Fitness?",
     "No. Mi Fitness only installs faces from its own store. You pair with Mi Fitness once to get the watch's auth key, then install faces with Gadgetbridge, a free, open-source Android app."),
    ("Do they work with an iPhone?",
     "The watch faces work on the watch itself, but installing them needs an Android phone, because Gadgetbridge is Android-only. You can still preview every face in your browser."),
    ("Can I try a watch face before installing it?",
     "Yes. Every face page has a Live tab that runs the real face file in your browser, so you can tap through it before you download."),
    ("Are the games playable on the watch?",
     "Yes. Flappy Bird and Tic Tac Toe play on the watch, and Calculator and Expenses work there as tools. They install like any other face; long-press empty space to leave one."),
]
CATEGORIES = ["Scenic", "Retro", "Modern", "Analog", "Fitness", "Gaming", "Apps & Games"]
# id, name, screen w, h, corner radius, scale the 336x480 design is drawn at, tested on a real device
DEVICES = [
    ("band10pro", "Mi Band 10 Pro", 336, 480, 56, 1.0, True),
    ("band9pro", "Mi Band 9 Pro", 336, 480, 56, 1.0, False),
    ("band8pro", "Mi Band 8 Pro", 336, 480, 56, 1.0, False),
    ("band10", "Mi Band 10", 212, 520, 106, 0.63, False),
    ("band9", "Mi Band 9", 192, 490, 90, 0.571, False),
    ("redmiwatch4", "Redmi Watch 4", 390, 450, 80, 0.935, False),
    ("redmiwatch6", "Redmi Watch 6", 432, 514, 80, 1.068, False),
    ("watchs3", "Xiaomi Watch S3", 466, 466, 233, 0.838, False),
    ("watchs4", "Xiaomi Watch S4", 466, 466, 233, 0.838, False),
]


def main():
    shutil.rmtree(DIST, ignore_errors=True)
    # a folder something still holds open (wrangler dev, a terminal) survives rmtree: refuse to mix old files in
    assert not DIST.exists() or not any(DIST.iterdir()), "dist/ is locked: stop wrangler dev (workerd.exe) and retry"
    shutil.copytree(ROOT / "site", DIST, dirs_exist_ok=True)
    faces = []
    for d in sorted((ROOT / "faces").iterdir()):
        if not (d / "face.json").exists():
            continue
        meta = json.loads((d / "face.json").read_text(encoding="utf-8"))
        assert meta.get("name") and meta.get("category") in CATEGORIES, f"{d.name}: name and a known category needed"
        out = DIST / "faces" / d.name
        out.mkdir(parents=True)
        im = Image.open(d / "preview.png").convert("RGB")
        assert im.size == (336, 480), f"{d.name}: preview.png must be 336x480"
        im.save(out / "preview.webp", quality=88, method=6)
        anim = (d / "anim.webp").exists()
        if anim:
            shutil.copy2(d / "anim.webp", out / "anim.webp")
        files = {}
        for dev, *_ in DEVICES:
            f = d / f"{d.name}_{dev}.face"
            if f.exists():
                shutil.copy2(f, out / f.name)
                files[dev] = f.stat().st_size
        assert files, f"{d.name}: no .face files"
        faces.append({"id": d.name, **meta, "anim": anim, "files": files})
    faces.sort(key=lambda f: (f.get("order", 999), f["name"]))
    catalog = {
        "repo": REPO,
        "categories": CATEGORIES,
        "faq": [{"q": q, "a": a} for q, a in FAQ],
        "popular": [i for i in POPULAR if any(f["id"] == i for f in faces)],
        "devices": [dict(zip(("id", "name", "w", "h", "r", "s", "tested"), x)) for x in DEVICES],
        "faces": faces,
    }
    (DIST / "catalog.json").write_text(json.dumps(catalog, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"dist/: {len(faces)} faces, {sum(len(f['files']) for f in faces)} .face files")
    if "--no-prerender" not in sys.argv:
        import prerender  # static HTML per page, sitemap, robots.txt, llms.txt (needs Playwright)
        prerender.main(DIST)

    if "--zips" in sys.argv:
        zdir = ROOT / "zips"
        shutil.rmtree(zdir, ignore_errors=True)
        zdir.mkdir()
        for dev, *_ in DEVICES:
            with zipfile.ZipFile(zdir / f"watchfaces_{dev}.zip", "w", zipfile.ZIP_DEFLATED) as z:
                for f in faces:
                    if dev in f["files"]:
                        z.write(ROOT / "faces" / f["id"] / f"{f['id']}_{dev}.face", f"{f['id']}_{dev}.face")
        print("zips/: one zip per device")


if __name__ == "__main__":
    main()
