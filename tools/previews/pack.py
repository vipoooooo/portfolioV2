"""Makes the blurred previews of the pieces on Play.

Usage: python3 tools/previews/pack.py <folder>
The folder has a picture of each card without its words, by day and by night, on a
computer, on a tall phone and on a short one: statue-wide-day.png,
statue-phone-night.png, statue-short-day.png, and so on.
"""
import base64
import io
import sys
from PIL import Image, ImageFilter

PIECES = ("booth", "player", "statue", "badge")
LOOKS = {
    "--day": "wide-day",
    "--night": "wide-night",
    "--day-phone": "phone-day",
    "--night-phone": "phone-night",
    "--day-short": "short-day",
    "--night-short": "short-night",
}
OUT = "src/components/shared/previews.ts"


def pack(path):
    picture = Image.open(path).convert("RGB")
    width = 40 if picture.width > picture.height else 24
    small = picture.filter(ImageFilter.GaussianBlur(picture.width / 60))
    small = small.resize((width, round(width * picture.height / picture.width)), Image.LANCZOS)
    file = io.BytesIO()
    small.save(file, "WEBP", quality=62, method=6)
    return "url(data:image/webp;base64," + base64.b64encode(file.getvalue()).decode() + ")"


lines = []
for piece in PIECES:
    lines.append(f"  {piece}: {{")
    lines += [f'    "{look}": "{pack(f"{sys.argv[1]}/{piece}-{name}.png")}",' for look, name in LOOKS.items()]
    lines.append("  },")
with open(OUT, "w") as out:
    out.write('export type PieceName = "booth" | "player" | "statue" | "clock" | "badge";\n\n')
    out.write('type Look = "--day" | "--night" | "--day-phone" | "--night-phone" | "--day-short" | "--night-short";\n\n')
    out.write("/** Tiny pictures of the pieces, made with tools/previews. The clock has no room of its own to show. */\n")
    out.write("export const previews: Partial<Record<PieceName, Record<Look, string>>> = {\n" + "\n".join(lines) + "\n};\n")
