#!/usr/bin/env python3
"""Owner, 1 Jan 2027 (Dua module poster job, the Owner's marked screenshot): the top banner 10% smaller, the name block
(the arch and the Name's cartouche) wider. Run AFTER make-frame.py, on its output:
  python3 tools/asma-poster/make-frame.py docs/reference/2026-10-07-asma-poster-template-al-witr.png /tmp/frame.png
  python3 tools/asma-poster/resize-frame.py /tmp/frame.png app/img/asma-poster-frame.webp
1. The banner: its green field and everything it holds, found as one shape, is painted over in the template's cream and
   drawn again at 0.9 of its size, centred, with its bottom tip where it was, so it still joins the arch's finial.
2. The name block (x 232-822, y 306-699 of the 1055 x 1491 frame) is drawn again at 1.15 of its size, centred, from
   the same top (y 306), so it reaches the side lines the Owner marked. The poster's text positions in
   app/js/asma-poster.js follow these two numbers (BANNER, BLOCK). Needs Pillow and numpy."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, sys

BANNER, BLOCK = 0.9, 1.15
CREAM = (253, 254, 246)
src = Image.open(sys.argv[1]).convert("RGB"); W, H = src.size
a = np.array(src).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]

# 1. the banner
green = ((g > r + 15) & (g > b) & (r < 90)).astype(np.uint8) * 255
m = Image.fromarray(green, "L").copy()
ImageDraw.floodfill(m, (300, 200), 128)              # a point on the banner's green field
comp = np.array(m) == 128
outside = Image.fromarray(np.where(comp, 0, 255).astype(np.uint8), "L").copy()
ImageDraw.floodfill(outside, (0, H - 1), 100)
shape = Image.fromarray(((np.array(outside) != 100) * 255).astype(np.uint8), "L")   # the field, holes filled
yy, xx = np.mgrid[0:H, 0:W]
TIP = 303                                             # the bottom of the banner's tip, above the arch's finial
tip = (xx >= 490) & (xx <= 565) & (yy >= 270) & (yy <= TIP)
paste_mask = np.maximum(np.array(shape.filter(ImageFilter.MaxFilter(25))), tip * 255).astype(np.uint8)
erase = (np.array(shape.filter(ImageFilter.MaxFilter(33))) > 0)
erase &= ~(((xx < 215) | (xx > 840)) & (yy < 175)) & (yy >= 19)   # keep the corner ornaments and the top border
erase |= tip
ys, xs = np.where(paste_mask > 0)
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), max(ys.max(), TIP)
out = src.copy()
out.paste(Image.new("RGB", (W, H), CREAM), (0, 0), Image.fromarray((erase * 255).astype(np.uint8), "L"))
ban = src.crop((x0, y0, x1 + 1, y1 + 1)); bm = Image.fromarray(paste_mask, "L").crop((x0, y0, x1 + 1, y1 + 1))
nw, nh = round(ban.width * BANNER), round(ban.height * BANNER)
out.paste(ban.resize((nw, nh), Image.LANCZOS), (round((x0 + x1) / 2 - nw / 2), y1 - nh), bm.resize((nw, nh), Image.LANCZOS))

# 2. the name block
bx0, by0, bx1, by1 = 232, 306, 822, 699
blk = out.crop((bx0, by0, bx1, by1))
out.paste(CREAM, (bx0, by0, bx1, by1))
nw, nh = round(blk.width * BLOCK), round(blk.height * BLOCK)
blk = blk.resize((nw, nh), Image.LANCZOS)
ink = (np.abs(np.array(blk).astype(int) - np.array(CREAM)).sum(-1) > 12).astype(np.uint8) * 255
out.paste(blk, (round(527.5 - nw / 2), by0), Image.fromarray(ink, "L").filter(ImageFilter.MaxFilter(3)))
out.save(sys.argv[2], quality=90)
print(f"banner x{BANNER}, name block x{BLOCK}: block now x {round(527.5 - nw / 2)}-{round(527.5 + nw / 2)}, y {by0}-{by0 + nh}")
