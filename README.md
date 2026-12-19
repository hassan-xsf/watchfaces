<p align="center">
  <a href="https://watchfaces.ihassn.com"><img src="docs/banner.png" alt="Watchfaces: free watch faces for Xiaomi bands and watches" width="100%"></a>
</p>

<h1 align="center">Watchfaces</h1>

<p align="center">
  <b>99 free, open-source watch faces for Xiaomi bands and watches.</b><br>
  Browse them, preview them on your own watch, download the one you like.
</p>

<p align="center">
  <a href="https://watchfaces.ihassn.com"><b>watchfaces.ihassn.com</b></a> &nbsp;·&nbsp;
  <a href="INSTALL.md">How to install</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Submit a face</a> &nbsp;·&nbsp;
  <a href="../../releases/latest">Download all</a>
</p>

---

## Supported watches

| Watch | Screen | Status |
|---|---|---|
| Xiaomi Smart Band 10 Pro | 336 x 480 | Tested on a real band |
| Xiaomi Smart Band 9 Pro | 336 x 480 | Built for it |
| Xiaomi Smart Band 8 Pro | 336 x 480 | Built for it |
| Xiaomi Smart Band 10 | 212 x 520 | Built for it |
| Xiaomi Smart Band 9 | 192 x 490 | Built for it |
| Redmi Watch 4 | 390 x 450 | Built for it |
| Redmi Watch 6 | 432 x 514 | Built for it |
| Xiaomi Watch S3 | 466 round | Built for it |
| Xiaomi Watch S4 | 466 round | Built for it |

Every face is compiled separately for each watch's own screen. "Built for it" means it was checked
at the real size and shape in the viewer but nobody has reported back from that watch yet. If you
try one, [tell me](mailto:hassandev45@gmail.com) how it went.

## What's inside

| Category | Faces | Looks like |
|---|---|---|
| **Scenic** | 16 | Painted scenes: aurora, bonsai, koi pond, lighthouse, Fuji |
| **Retro** | 31 | Nixie tubes, split-flap boards, cassette decks, letterpress, neon |
| **Modern** | 15 | Clean type and data cards: Bento, Monolith, Titan, Zen |
| **Analog** | 2 | Hands on a dial: Chrono, Tank |
| **Fitness** | 6 | Activity rings, heart traces, Stride for runs and walks |
| **Gaming** | 25 | Game HUDs: boss bars, loot drops, racing tachs, skill trees |
| **Apps & Games** | 4 | Playable Flappy Bird and Tic Tac Toe, a Calculator, Expenses |

## Install a face

1. Pick a face on [watchfaces.ihassn.com](https://watchfaces.ihassn.com), choose your watch and download the `.face` file.
2. Open it with [Gadgetbridge](https://gadgetbridge.org/) on your Android phone and tap **Install**.
3. On the watch, long-press the home screen and pick the new face.

First time with Gadgetbridge? The [install guide](INSTALL.md) covers pairing and the auth key.

## Submit your own

Made a face? Two ways to get it on the site:

- **Email** the `.face` file and a screenshot to **[hassandev45@gmail.com](mailto:hassandev45@gmail.com?subject=Watch%20face%20submission)**. That's it.
- **Pull request**: add one folder under `faces/`. See [CONTRIBUTING.md](CONTRIBUTING.md).

## How this repo is laid out

```
faces/<id>/face.json      name, category, description, author
faces/<id>/preview.png    336 x 480 screenshot
faces/<id>/anim.webp      3 s clip played on hover (only faces that move)
site/                     the website: plain HTML, CSS and JS, no framework
site/viewer/              runs .face files in the browser (Lua via fengari)
worker/                   likes API (Cloudflare Worker + D1)
tools/build_site.py       builds dist/
tools/capture_anims.py    records the hover clips from the viewer
tools/prerender.py        static HTML per page, sitemap, robots.txt, llms.txt (run by build_site, needs Playwright)
```

The built `.face` files are not in git (about 1 GB for every face on every watch). They are on the
site and in the [latest release](../../releases/latest), one zip per watch.

Run the site locally:

```bash
pip install pillow
python tools/build_site.py          # needs the .face files in faces/<id>/
npx wrangler d1 execute watchfaces-likes --local --file worker/schema.sql   # once
npx wrangler dev                    # http://localhost:8787
```

## Problems?

Something broken, or a face looks wrong on your watch? Email **[hassandev45@gmail.com](mailto:hassandev45@gmail.com)**
or [open an issue](../../issues/new/choose). Say which face, which watch and what you see.

## Credits

- [EasyFace](https://github.com/m0tral/EasyFace) and the Lua watchface work of **m0tral** made these faces possible.
- Flappy Bird was created by Dong Nguyen (.GEARS). Sprites from [samuelcust/flappy-bird-assets](https://github.com/samuelcust/flappy-bird-assets),
  UI atlas from [mrspeaker/wafty-man](https://github.com/mrspeaker/wafty-man). That art belongs to its owners, for personal, non-commercial use.
- Lua in the browser by [fengari](https://fengari.io/).
- See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for fonts and licences.

Not affiliated with Xiaomi. Made by [Hassan Shakil](https://ihassn.com). MIT licensed.
