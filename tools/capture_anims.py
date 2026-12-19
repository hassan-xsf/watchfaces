# Records a short looping clip of each face running in the viewer, for the hover preview on the site.
#   dist/viewer + faces/<id>/<id>_band10pro.face  ->  faces/<id>/anim.webp
# The clock is fast-forwarded one minute per frame so every face visibly moves; apps get scripted taps.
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
FRAMES, STEP_MS, WARMUP_MS = 30, 100, 1500  # 3 s at 10 fps
# face id -> (frames, {frame: (x, y) tap in the 336x480 design})
TAPS = {
    "flappy-bird": (44, {2: (100, 320), **{f: (168, 240) for f in range(8, 44, 5)}}),
    "calculator": (40, dict(zip(range(3, 40, 5), [(47, 370), (127, 370), (287, 370), (207, 370), (47, 303), (287, 438), (287, 235), (127, 303)]))),
    "tic-tac-toe": (40, dict(zip(range(3, 40, 5), [(168, 272), (72, 175), (264, 368), (264, 175), (72, 368), (168, 175), (72, 272), (264, 272)]))),
}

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
        for fid in ids:
            out = ROOT / "faces" / fid / "anim.webp"
            if out.exists() and not force:
                continue
            # a fresh tab each time, and one retry: loads in a reused tab sometimes never finished
            for attempt in range(2):
                page = b.new_page(viewport={"width": 336, "height": 480})
                page.goto(f"http://127.0.0.1:{port}/viewer/?embed=1&src=/faces/{fid}/{fid}_band10pro.face")
                try:
                    page.wait_for_function("document.getElementById('log')?.innerText.includes('Running')", timeout=20000)
                    break
                except Exception:
                    page.close()
            else:
                print(f"{fid}: did not start, skipped")
                continue
            page.wait_for_timeout(WARMUP_MS)
            n, taps = TAPS.get(fid, (FRAMES, {}))
            page.evaluate("document.getElementById('dLive').checked = false")
            frames = []
            for i in range(n):
                m = 8 + i  # 10:08, 10:09, ...
                page.evaluate(f"document.getElementById('dTime').value = '{10 + m // 60:02d}:{m % 60:02d}'")
                if i in taps:
                    page.mouse.click(*taps[i])
                url = page.evaluate("document.getElementById('screen').toDataURL('image/png')")
                frames.append(Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).convert("RGB"))
                page.wait_for_timeout(STEP_MS)
            page.close()
            if not any(ImageChops.difference(frames[0], c).getbbox() for c in frames[1:]):
                print(f"{fid}: nothing moved, skipped")
                continue
            frames[0].save(out, save_all=True, append_images=frames[1:], duration=STEP_MS, loop=0, quality=70, method=4)
            print(f"{fid}: {out.stat().st_size // 1024} KB")
        b.close()


if __name__ == "__main__":
    main()
