# Submit a watch face

Thanks for sharing your work. Pick whichever way is easier.

## Option 1: email (easiest)

Send to **[hassandev45@gmail.com](mailto:hassandev45@gmail.com?subject=Watch%20face%20submission)**:

- the `.face` file, and which watch it is for
- a screenshot, ideally 336 x 480
- its name, one line about it, and how you want to be credited (name and a link)
- the source (Lua or EasyFace project), if you are happy to share it

I'll test it, build it for the other watches if I can, and put it on the site with your name.

## Option 2: pull request

1. Fork this repo and add one folder: `faces/<your-face-id>/` (lowercase, dashes, for example `night-train`).
2. Put two files in it:

   **`face.json`**
   ```json
   {
     "name": "Night Train",
     "category": "Scenic",
     "description": "A sleeper train crossing a snowy bridge at night.",
     "author": "Your Name",
     "author_url": "https://github.com/you"
   }
   ```
   `category` is one of: `Scenic`, `Retro`, `Modern`, `Analog`, `Fitness`, `Gaming`, `Apps & Games`.

   **`preview.png`**: a 336 x 480 screenshot of the face. The
   [face viewer](https://watchfaces.ihassn.com/viewer/) has a **Save PNG** button that makes one.
3. Zip your `.face` files and **attach the zip to the pull request description** (built `.face` files
   are kept out of git). Name each one `<your-face-id>_<watch>.face`, where `<watch>` is one of:

   | `<watch>` | Watch |
   |---|---|
   | `band10pro` | Xiaomi Smart Band 10 Pro |
   | `band9pro` | Xiaomi Smart Band 9 Pro |
   | `band8pro` | Xiaomi Smart Band 8 Pro |
   | `band10` | Xiaomi Smart Band 10 |
   | `band9` | Xiaomi Smart Band 9 |
   | `redmiwatch4` | Redmi Watch 4 |
   | `redmiwatch6` | Redmi Watch 6 |
   | `watchs3` | Xiaomi Watch S3 |
   | `watchs4` | Xiaomi Watch S4 |

   One watch is fine. Say in the PR which ones you tested on a real device.

## What gets accepted

- It installs and runs on the watch it is built for.
- **You can still leave it**: a long-press on the screen must reach the watch. The face viewer's
  *Switch check* tells you.
- It shows real watch data, or plays or does something useful.
- It is your own work, or you have the right to share every image and font in it.

By submitting, you agree to your face being shared for free under this repo's MIT licence
(or tell me the licence you want).

## Making a face

- [EasyFace](https://github.com/m0tral/EasyFace) compiles Lua watchface projects into `.face` files.
- The [face viewer](https://watchfaces.ihassn.com/viewer/) runs any `.face` in the browser, with fake
  band data, a console and a touch map.
