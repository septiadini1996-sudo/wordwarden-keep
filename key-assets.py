#!/usr/bin/env python3
"""Key the painted sprites off their magenta stage and finish the backdrop.

The wardens, the horde and the gold tile were painted on flat #FF00FF.
This script turns magenta into alpha with a soft edge, pulls the magenta
spill out of the rim pixels, trims the empty stage around each figure,
and writes the finished art into game/assets/ under its game name.
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "raw-assets"
OUT = ROOT / "game" / "assets"

SPRITES = {
    "warden-mira": "warden-mira.png",
    "warden-bram": "warden-bram.png",
    "warden-sella": "warden-sella.png",
    "enemy-imp": "enemy-imp.png",
    "enemy-hound": "enemy-hound.png",
    "enemy-brute": "enemy-brute.png",
    "tile-gold": "tile-gold.png",
}


def find_raw(stem: str) -> Path:
    hits = sorted(RAW.glob(f"media-generation-{stem}-*.png"))
    if not hits:
        raise SystemExit(f"raw sprite missing for {stem}")
    return hits[0]


def key_out(img: Image.Image) -> Image.Image:
    """Magenta -> alpha. Magenta-ness is min(r, b) - g: pure stage scores
    255, ordinary paint scores near or below zero."""
    rgba = img.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            score = min(r, b) - g
            if score <= 24:
                alpha = 255
            elif score >= 130:
                alpha = 0
            else:
                alpha = int(255 * (130 - score) / 106)
            if alpha < 255:
                # Despill: drag the rim pixel's red/blue toward its green
                # in proportion to how much of it is stage showing through.
                keep = alpha / 255.0
                r = int(g + (r - g) * keep)
                b = int(g + (b - g) * keep)
            px[x, y] = (r, g, b, alpha)
    return rgba


def trim(img: Image.Image) -> Image.Image:
    bbox = img.getchannel("A").getbbox()
    return img.crop(bbox) if bbox else img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for stem, name in SPRITES.items():
        art = key_out(Image.open(find_raw(stem)))
        art = trim(art)
        if art.height > 640:
            art = art.resize((round(art.width * 640 / art.height), 640), Image.LANCZOS)
        art.save(OUT / name, optimize=True)
        print(f"{name}: {art.width}x{art.height}")
    backdrop_hits = sorted(RAW.glob("media-generation-backdrop-gate-*.jpg"))
    if not backdrop_hits:
        raise SystemExit("raw backdrop missing")
    bg = Image.open(backdrop_hits[0]).convert("RGB")
    bg = bg.resize((1600, 1000), Image.LANCZOS)
    bg.save(OUT / "backdrop-gate.jpg", quality=84, optimize=True)
    print(f"backdrop-gate.jpg: {bg.width}x{bg.height}")


if __name__ == "__main__":
    sys.exit(main())
