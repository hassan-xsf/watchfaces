# Records a short looping clip of each face running in the viewer, for the hover preview on the site.
#   dist/viewer + faces/<id>/<id>_band10pro.face  ->  faces/<id>/anim.webp  (skipped when nothing moves)
# Run python tools/build_site.py first (it serves dist/). Needs: pip install playwright pillow
# Usage: python tools/capture_anims.py [id ...] [--force]
import base64
import functools
import http.server
import io
import sys
import threading
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
FRAMES, STEP_MS, WARMUP_MS = 30, 100, 2500  # 3 s at 10 fps


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Quiet, directory=str(ROOT / "dist"))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv.server_address[1]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    ids = args or sorted(p.parent.name for p in (ROOT / "faces").glob("*/face.json"))
    port = serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={"width": 336, "height": 480})
        for fid in ids:
            out = ROOT / "faces" / fid / "anim.webp"
            if out.exists() and not force:
                continue
            page.goto(f"http://127.0.0.1:{port}/viewer/?embed=1&src=/faces/{fid}/{fid}_band10pro.face")
            page.wait_for_timeout(WARMUP_MS)
            frames = []
            for _ in range(FRAMES):
                url = page.evaluate("document.getElementById('screen').toDataURL('image/png')")
                frames.append(Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).convert("RGB"))
                page.wait_for_timeout(STEP_MS)
            # a face that only ticks its clock is not worth a hover clip
            moving = sum(1 for a, c in zip(frames, frames[1:]) if ImageChops.difference(a, c).getbbox())
            if moving < FRAMES // 3:
                out.unlink(missing_ok=True)
                print(f"{fid}: static, skipped")
                continue
            frames[0].save(out, save_all=True, append_images=frames[1:], duration=STEP_MS, loop=0, quality=70, method=4)
            print(f"{fid}: {out.stat().st_size // 1024} KB")
        b.close()


if __name__ == "__main__":
    main()
