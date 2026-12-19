# Maintainer tool: imports faces from the private source repo into faces/<id>/.
# Writes face.json + preview.png, and compiles one .face per device with EasyFace
# (port/port.py from the source repo scales each face to the device's screen).
# Usage: python tools/import_faces.py <source repo> [--meta-only] [--force] [-j N] [id ...]
import argparse
import json
import shutil
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COMPILER = r"C:\Users\Hassan\Downloads\Easyface\app\Compiler.exe"
DEVICES = ["band10pro", "band9pro", "band8pro", "band10", "band9", "redmiwatch4", "redmiwatch6", "watchs3", "watchs4"]

# id, source folder (mb10pro/wf_lua_<src>), name, category, description
FACES = [
    ("aurora", "aurora", "Aurora", "Scenic", "Northern lights over a snowy range and a mirror lake, with sunrise and sunset times."),
    ("bonsai", "bonsai", "Bonsai", "Scenic", "A sakura bonsai that blossoms as you walk: twelve growth stages tied to your step goal."),
    ("nixie", "nixie", "Nixie", "Retro", "Glowing nixie tubes on a walnut radio, with a green VFD readout for your stats."),
    ("split-flap", "splitflap", "Split-flap", "Retro", "An airport departures board that flips its cards every minute."),
    ("flappy-bird", "flappy", "Flappy Bird", "Apps & Games", "A playable Flappy Bird on your wrist. Tap to flap, best score saved, day and night."),
    ("koi", "koi", "Koi", "Scenic", "Two koi swim through a night pond between lily pads and a lotus."),
    ("bento", "fk_bento", "Bento", "Modern", "Bento-box tiles for the date, weather, steps, heart rate and battery."),
    ("wanted", "g_wanted", "Wanted", "Gaming", "Open-world crime HUD: steps as cash, the step goal as five wanted stars."),
    ("stained-glass", "stainedglass", "Stained Glass", "Retro", "The time set in a stained-glass cathedral window."),
    ("lighthouse", "lighthouse", "Lighthouse", "Scenic", "A lighthouse sweeps its beam across a moonlit sea."),
    ("activity", "fk_activity", "Activity", "Fitness", "Activity rings for steps, calories and stand, with heart rate in the middle."),
    ("stride", "stride", "Stride", "Fitness", "Running and walking: steps, distance, active time, live pace, and walk sessions you can pause."),
    ("abyss", "abyss", "Abyss", "Scenic", "Jellyfish drift through the deep sea under shafts of light."),
    ("cabin", "cabin", "Cabin", "Scenic", "A snowed-in cabin in a pine forest on a starry night."),
    ("candle", "candle", "Candle", "Scenic", "A single candle in a dark room. Its height is your battery level."),
    ("dunes", "dunes", "Dunes", "Scenic", "Desert dunes and a lone caravan under a warm dusk sky."),
    ("firefly", "firefly", "Firefly", "Scenic", "Fireflies glow in a misty forest clearing."),
    ("fuji", "fuji", "Fuji", "Scenic", "Mount Fuji and a red sun, in the style of a woodblock print."),
    ("luna", "luna", "Luna", "Scenic", "Today's moon phase, how much of it is lit, and the days until full moon."),
    ("rain", "rain", "Rain", "Scenic", "Soft city bokeh through a rainy night."),
    ("ridge", "ridge", "Ridge", "Scenic", "Layered blue mountain ridges in the morning mist."),
    ("saturn", "saturn", "Saturn", "Scenic", "Saturn and its rings hanging in a quiet starfield."),
    ("sunset", "fk_sunset", "Sunset", "Scenic", "A synthwave sun setting over purple hills."),
    ("window", "fk_window", "Window", "Scenic", "A window onto green hills, with the weather on the sill."),
    ("bauhaus", "bauhaus", "Bauhaus", "Retro", "A Bauhaus poster: huge geometric numerals over a red circle and a blue square."),
    ("blueprint", "blueprint", "Blueprint", "Retro", "The time drafted as a technical drawing, with a title block for your stats."),
    ("cassette", "cassette", "Cassette", "Retro", "A tape deck with an LED clock, a cassette and two VU meters."),
    ("chalk", "chalk", "Chalk", "Retro", "Hand-drawn chalk on a slate board in a wooden frame."),
    ("contour", "contour", "Contour", "Retro", "A topographic map with the time carved into the terrain."),
    ("letterpress", "letterpress", "Letterpress", "Retro", "Red wood type locked in an iron chase, printed on paper."),
    ("marquee", "marquee", "Marquee", "Retro", "Bulb-lit cinema digits over a changeable letter board."),
    ("neon", "neon", "Neon", "Retro", "A pink neon sign on brick, reflected on a wet street."),
    ("odometer", "odometer", "Odometer", "Retro", "Rolling odometer drums for the time and your steps."),
    ("papercut", "papercut", "Papercut", "Retro", "Layered paper-cut hills at sunset, with the time cut out of the sky."),
    ("pcb", "pcb", "PCB", "Retro", "Gold traces and chips on a green circuit board."),
    ("scope", "scope", "Scope", "Retro", "An oscilloscope tracing your pulse, with battery and step-goal knobs."),
    ("stitch", "stitch", "Stitch", "Retro", "Cross-stitch on an embroidery hoop."),
    ("calendar", "fk_calendar", "Calendar", "Retro", "A tear-off desk calendar with the day in big serif type."),
    ("cockpit", "fk_cockpit", "Cockpit", "Retro", "Four racing gauges for heart rate, steps, battery and calories."),
    ("flap", "fk_flap", "Flap", "Retro", "Flip-board tiles for the date, the time and your stats."),
    ("hud", "fk_hud", "HUD", "Retro", "A fighter-jet head-up display in green phosphor."),
    ("lava", "fk_lava", "Lava", "Retro", "A lava lamp with your stats on either side."),
    ("lcd", "fk_lcd", "LCD", "Retro", "A classic LCD watch screen with a step-goal bar."),
    ("mecha", "fk_mecha", "Mecha", "Retro", "Brushed-metal panel with an orange VFD clock and analog meters."),
    ("nixie-tubes", "fk_nixie", "Nixie Tubes", "Retro", "Four tall nixie tubes on a brass stand."),
    ("dashboard", "fk_odometer", "Dashboard", "Retro", "A flip clock and step odometer between two car gauges."),
    ("pocket", "fk_pocket", "Pocket", "Retro", "The pixel LCD of an old handheld console."),
    ("receipt", "fk_receipt", "Receipt", "Retro", "Your day printed as a till receipt, barcode included."),
    ("tape", "fk_tape", "Tape", "Retro", "A mixtape with your steps written on the label."),
    ("terminal", "fk_terminal", "Terminal", "Retro", "An amber command-line terminal."),
    ("vinyl", "fk_vinyl", "Vinyl", "Retro", "A record on a turntable with the time on its label."),
    ("neon-script", "fk_neon", "Neon Script", "Retro", "Neon script and tubes glowing on a brick wall."),
    ("chrono", "fk_chrono", "Chrono", "Analog", "A navy dress watch with rose-gold hands and a steps sub-dial."),
    ("tank", "tank", "Tank", "Analog", "An art deco tank watch with blued hands, a date window and a power reserve."),
    ("cyber", "fk_cyber", "Cyber", "Modern", "Glitchy cyberpunk digits in neon frames."),
    ("daybar", "fk_daybar", "Daybar", "Modern", "Your day as a timeline bar, with step, heart and weather dials."),
    ("ignite", "fk_ignite", "Ignite", "Modern", "A fiery gradient clock over three progress rings."),
    ("metro", "fk_metro", "Metro", "Modern", "A transit line with a stop for each of your stats."),
    ("monolith", "fk_monolith", "Monolith", "Modern", "Giant two-tone digits and nothing in the way."),
    ("nebula", "fk_nebula", "Nebula", "Modern", "Thin glowing digits over a purple nebula."),
    ("octane", "fk_octane", "Octane", "Modern", "A sci-fi power gauge with segmented side bars."),
    ("orbit", "fk_orbit", "Orbit", "Modern", "A small planet in orbit under thin, quiet type."),
    ("porcelain", "fk_porcelain", "Porcelain", "Modern", "A light porcelain face with serif time and three dials."),
    ("silk", "fk_silk", "Silk", "Modern", "Flowing silk ribbons under elegant thin type."),
    ("titan", "fk_titan", "Titan", "Modern", "Bold italic day and time, weather card and a battery ring."),
    ("titan-outline", "fk_titan_monoton", "Titan Outline", "Modern", "Titan with outlined, multi-line digits."),
    ("vector", "fk_vector", "Vector", "Modern", "Clean cards for the date, heart rate, steps and weather."),
    ("zen", "fk_zen", "Zen", "Modern", "An enso brush circle with the date in kanji."),
    ("monitor", "fk_monitor", "Monitor", "Fitness", "Heart and SpO2 traces like a patient monitor, plus stress and steps."),
    ("pulse", "fk_pulse", "Pulse", "Fitness", "A big heart-rate card with an ECG line and health bars."),
    ("runner", "fk_runner", "Runner", "Fitness", "Bold sporty type with your steps front and centre."),
    ("vitals", "vitals", "Vitals", "Fitness", "A bedside monitor: ECG and pleth traces, heart rate, SpO2 and stress."),
    ("ring-zero", "g_apex", "Ring Zero", "Gaming", "Battle-royale HUD with shield and step-goal bars and a compass."),
    ("insert-coin", "g_arcade", "Insert Coin", "Gaming", "An arcade high-score table for your stats."),
    ("boss-bar", "g_boss", "Boss Bar", "Gaming", "A horned boss with health bars for your vitals."),
    ("hand", "g_cards", "Hand", "Gaming", "A hand of collectible cards for steps, calories and heart rate."),
    ("loot-drop", "g_loot", "Loot Drop", "Gaming", "A torch-lit chest with your stats as loot."),
    ("netrunner", "g_netrunner", "Netrunner", "Gaming", "A neon-megacity hacker HUD with RAM cells for your step goal."),
    ("outlaw", "g_outlaw", "Outlaw", "Gaming", "A wild-west poster with a desert skyline."),
    ("party", "g_party", "Party", "Gaming", "A 16-bit RPG party menu under a floating crystal."),
    ("pocket-pet", "g_pet", "Pocket Pet", "Gaming", "A virtual-pet egg that shows your stats as hearts."),
    ("tilt", "g_pinball", "Tilt", "Gaming", "A pinball backglass with dot-matrix digits."),
    ("redline", "g_redline", "Redline", "Gaming", "A racing-game tachometer with your heart rate as RPM."),
    ("command", "g_rts", "Command", "Gaming", "A strategy-game map with a minimap and unit panel."),
    ("matchday", "g_scorebug", "Matchday", "Gaming", "A football scoreboard over the pitch."),
    ("scrap", "g_scrap", "Scrap", "Gaming", "A rusted survival HUD with a stencil clock and map tile."),
    ("skill-tree", "g_skilltree", "Skill Tree", "Gaming", "An RPG skill tree lit up by your progress."),
    ("sortie", "g_sortie", "Sortie", "Gaming", "A flight-sim HUD over a sunset horizon."),
    ("spike", "g_spike", "Spike", "Gaming", "A tactical-shooter HUD with ult pips for your step goal."),
    ("storm-surge", "g_storm", "Storm Surge", "Gaming", "A cartoon battle-royale HUD with a storm mini-map."),
    ("tarnished", "g_tarnished", "Tarnished", "Gaming", "A dark-fantasy golden tree and quiet gold type."),
    ("status-terminal", "g_terminal", "Status Terminal", "Gaming", "A green phosphor status terminal with bar gauges."),
    ("tier-up", "g_tierup", "Tier Up", "Gaming", "A level badge and XP bar for your daily goal."),
    ("versus", "g_versus", "Versus", "Gaming", "A fighting-game title screen with sleep and battery bars."),
    ("vice-nights", "g_vice", "Vice Nights", "Gaming", "A neon 80s city sunset with palm trees."),
    ("killstreak", "g_warzone", "Killstreak", "Gaming", "A military shooter HUD with radar and an armor bar."),
    ("tic-tac-toe", "tictactoe", "Tic Tac Toe", "Apps & Games", "Beat the CPU on Easy or Hard, or play a friend. Scores are saved."),
    ("calculator", "calculator", "Calculator", "Apps & Games", "A phone-style calculator with percent, sign and repeat equals."),
    ("expenses", "expenses", "Expenses", "Apps & Games", "Log what you spend and see today, this week, this month and history."),
]

def face_id(name):  # same stable id as build_face.ps1, so updates replace the installed face
    h = 0
    for c in name:
        h = (h * 31 + ord(c)) % 99991
    return str(167200000 + h)


def build(src_repo, src, out, dev):
    proj = src_repo / "mb10pro" / f"wf_lua_{src}"
    ported = subprocess.run([sys.executable, str(src_repo / "port/port.py"), str(proj), dev, str(src_repo / "build/port")],
                            capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1]
    fprj = next(Path(ported).glob("*.fprj"))
    tmp = out.parent / f".tmp_{out.name}"
    tmp.mkdir(exist_ok=True)
    p = subprocess.Popen([COMPILER, "-b", str(fprj), str(tmp), out.name, "0"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    built, t0 = tmp / out.name, time.time()
    # the compiler uploads to an emulator over adb after writing the face and hangs there: kill adb once the file is stable
    last = -1
    while p.poll() is None and time.time() - t0 < 180:
        time.sleep(0.5)
        if built.exists() and built.stat().st_size == last:
            subprocess.run(["taskkill", "/F", "/IM", "adb.exe"], capture_output=True)
        last = built.stat().st_size if built.exists() else -1
    if p.poll() is None:
        p.kill()
    if not built.exists():
        raise RuntimeError(f"compile failed: {src} {dev}\n{p.stdout.read().decode(errors='ignore')[-500:]}")
    b = bytearray(built.read_bytes())
    b[0x28:0x68] = bytes(64)
    sid = face_id(f"lua_{src}").encode()
    b[0x28:0x28 + len(sid)] = sid
    out.write_bytes(bytes(b))
    shutil.rmtree(tmp, ignore_errors=True)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src_repo", type=Path)
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--meta-only", action="store_true")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("-j", type=int, default=1)
    a = ap.parse_args()
    jobs = []
    for order, (fid, src, name, cat, desc) in enumerate(FACES):
        if a.ids and fid not in a.ids:
            continue
        proj = a.src_repo / "mb10pro" / f"wf_lua_{src}"
        d = ROOT / "faces" / fid
        d.mkdir(parents=True, exist_ok=True)
        meta = {"name": name, "category": cat, "description": desc, "author": "Hassan Shakil", "author_url": "https://ihassn.com", "order": order}
        (d / "face.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        shutil.copy2(proj / "images/preview.png", d / "preview.png")
        if not a.meta_only:
            jobs += [(src, d / f"{fid}_{dev}.face", dev) for dev in DEVICES if a.force or not (d / f"{fid}_{dev}.face").exists()]
    print(f"{len(jobs)} builds", flush=True)
    done = 0
    with ThreadPoolExecutor(a.j) as ex:
        for f in [ex.submit(build, a.src_repo, *j) for j in jobs]:
            try:
                out = f.result()
                done += 1
                print(f"[{done}/{len(jobs)}] {out.name} {out.stat().st_size // 1024} KB", flush=True)
            except Exception as e:
                print("FAIL", e, flush=True)


if __name__ == "__main__":
    main()
