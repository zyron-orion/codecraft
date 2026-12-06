"""Generate the CODECRAFT application icon (ICO + PNG preview).

Run with the bundled Python:  python scripts/make-icon.py
"""
from __future__ import annotations

import os
from PIL import Image, ImageDraw

S = 1024
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "build")


def lerp(a: int, b: int, t: float) -> int:
    return int(round(a + (b - a) * t))


def gradient(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    top = (242, 209, 138)
    bottom = (169, 124, 51)
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(1, size - 1)
        d.line(
            [(0, y), (size, y)],
            fill=(lerp(top[0], bottom[0], t), lerp(top[1], bottom[1], t), lerp(top[2], bottom[2], t), 255),
        )
    return img


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return mask


def build() -> Image.Image:
    base = gradient(S)
    base.putalpha(rounded_mask(S, 232))

    # soft inner top highlight
    hl = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(hl).rounded_rectangle([18, 18, S - 18, S - 18], radius=216, outline=(255, 255, 255, 90), width=10)
    base = Image.alpha_composite(base, hl)

    # dark mark
    mark = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(mark)
    ink = (24, 20, 12, 255)

    def block(x: int, y: int, w: int, h: int, r: int) -> None:
        d.rounded_rectangle([x, y, x + w, y + h], radius=r, fill=ink)

    # three finder squares (outer frame + inner core)
    def finder(x: int, y: int, s: int) -> None:
        d.rounded_rectangle([x, y, x + s, y + s], radius=int(s * 0.28), outline=ink, width=int(s * 0.17))
        core = int(s * 0.40)
        off = (s - core) // 2
        d.rounded_rectangle([x + off, y + off, x + off + core, y + off + core], radius=int(core * 0.3), fill=ink)

    finder(176, 176, 232)
    finder(616, 176, 232)
    finder(176, 616, 232)

    # data blocks
    block(430, 196, 74, 74, 18)
    block(524, 196, 74, 74, 18)
    block(430, 300, 74, 74, 18)
    block(524, 300, 74, 74, 18)
    block(208, 470, 74, 74, 18)
    block(318, 470, 74, 74, 18)
    block(428, 470, 74, 74, 18)
    block(538, 470, 74, 74, 18)
    block(648, 470, 74, 74, 18)
    block(470, 580, 74, 74, 18)
    block(580, 580, 74, 74, 18)
    block(690, 580, 74, 74, 18)
    block(470, 690, 74, 74, 18)
    block(580, 690, 74, 74, 18)
    block(690, 690, 74, 74, 18)

    base = Image.alpha_composite(base, mark)
    return base


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    icon = build()
    png = icon.resize((512, 512), Image.LANCZOS)
    png.save(os.path.join(OUT, "icon.png"))
    icon.save(
        os.path.join(OUT, "icon.ico"),
        format="ICO",
        sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)],
    )
    print("written:", os.path.join(OUT, "icon.ico"))


if __name__ == "__main__":
    main()
