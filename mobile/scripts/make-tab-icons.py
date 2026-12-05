"""Draws the bottom menu's icon pictures (docs/navigation.md); run from mobile/ with `python3 scripts/make-tab-icons.py`.
Android gets each tab's outline and filled icon in white for the bar to tint; iPhone gets the trainers' navy +, which its glass bar would otherwise draw black.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "node_modules/@expo-google-fonts/material-symbols"
OUT = ROOT / "src/assets/icons/tabs"

# Google's code for each Material Symbol (fonts.google.com/icons); the filled font uses the same codes.
SYMBOLS = {
    "home": 0xE88A,
    "groups": 0xF233,
    "emoji_events": 0xEA23,
    "video_library": 0xE04A,
    "event": 0xE878,
    "account_circle": 0xE853,
}
# These look the same chosen or not: search is never filled, and the trainers' + is always filled.
SINGLE = {"search": (0xE8B6, "outline"), "add_box": (0xE146, "filled")}
ANDROID_SCALES = {"": 1, "@1.5x": 1.5, "@2x": 2, "@3x": 3, "@4x": 4}
IOS_SCALES = {"": 1, "@2x": 2, "@3x": 3}
SIZE = 24  # Both phones draw tab icons 24 points wide.

# The app's primary colour and the colour on top of it (src/constants/tokens.json).
PLUS_COLOURS = {"light": ("#1d3456", "#ffffff"), "dark": ("#f0e6d2", "#0b1830")}


def glyph(font_file: Path, code: int, px: int) -> Image.Image:
    image = Image.new("RGBA", (px, px), (0, 0, 0, 0))
    font = ImageFont.truetype(str(font_file), px)
    ImageDraw.Draw(image).text((px / 2, px / 2), chr(code), font=font, fill="white", anchor="mm")
    return image


def plus_circle(circle: str, cross: str, px: int) -> Image.Image:
    big = px * 8  # Drawn large and shrunk, for smooth edges.
    image = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    edge = big * 0.02
    draw.ellipse((edge, edge, big - edge, big - edge), fill=circle)
    arm, width = big * 0.23, big * 0.085
    middle = big / 2
    draw.line((middle - arm, middle, middle + arm, middle), fill=cross, width=round(width))
    draw.line((middle, middle - arm, middle, middle + arm), fill=cross, width=round(width))
    for x, y in ((middle - arm, middle), (middle + arm, middle), (middle, middle - arm), (middle, middle + arm)):
        draw.ellipse((x - width / 2, y - width / 2, x + width / 2, y + width / 2), fill=cross)
    return image.resize((px, px), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    outline = FONTS / "400Regular/MaterialSymbols_400Regular.ttf"
    filled = FONTS / "400Regular_Filled/MaterialSymbols_400Regular_Filled.ttf"
    for suffix, scale in ANDROID_SCALES.items():
        px = round(SIZE * scale)
        for name, code in SYMBOLS.items():
            glyph(outline, code, px).save(OUT / f"{name}{suffix}.png")
            glyph(filled, code, px).save(OUT / f"{name}-filled{suffix}.png")
        for name, (code, style) in SINGLE.items():
            glyph(filled if style == "filled" else outline, code, px).save(OUT / f"{name}{suffix}.png")
    for scheme, (circle, cross) in PLUS_COLOURS.items():
        for suffix, scale in IOS_SCALES.items():
            plus_circle(circle, cross, round(SIZE * scale)).save(OUT / f"plus-{scheme}{suffix}.png")


if __name__ == "__main__":
    main()
