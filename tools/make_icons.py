#!/usr/bin/env python3
# Draws the app icon: a wooden letter tile "W" with value on a felt-green rounded square.
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import pathlib
R = pathlib.Path(__file__).resolve().parent.parent / 'icons'; R.mkdir(exist_ok=True)
FONTS = ['/opt/data/tools/fonts/Amiri-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf']
def font(sz):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf']:
        try: return ImageFont.truetype(f, sz)
        except Exception: pass
    return ImageFont.load_default()
def draw(size, pad_frac, rounded=True):
    S = 1024; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    bg = Image.new('RGBA', (S, S)); bd = ImageDraw.Draw(bg)
    for y in range(S):
        t = y / S; c = (int(29 + (12 - 29) * t), int(97 + (48 - 97) * t), int(86 + (43 - 86) * t), 255); bd.line([(0, y), (S, y)], fill=c)
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, S, S], radius=220 if rounded else 0, fill=255)
    im.paste(bg, (0, 0), mask)
    p = int(S * pad_frac); x0, y0, x1, y1 = p, p, S - p, S - p
    sh = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([x0 + 10, y0 + 34, x1 + 10, y1 + 34], radius=int((x1 - x0) * .14), fill=(0, 0, 0, 110)); sh = sh.filter(ImageFilter.GaussianBlur(18)); im.alpha_composite(sh)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([x0, y0, x1, y1], radius=int((x1 - x0) * .14), fill=(185, 138, 69, 255))
    d.rounded_rectangle([x0, y0, x1, y1 - int((y1 - y0) * .06)], radius=int((x1 - x0) * .14), fill=(246, 220, 166, 255))
    d.rounded_rectangle([x0 + 18, y0 + 14, x1 - 18, y0 + 40], radius=12, fill=(255, 241, 210, 255))
    w = x1 - x0; f = font(int(w * .72)); txt = 'W'
    bb = d.textbbox((0, 0), txt, font=f); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    d.text((x0 + (w - tw) / 2 - bb[0] - w * .03, y0 + (w - th) / 2 - bb[1] - w * .04), txt, font=f, fill=(42, 33, 24, 255))
    f2 = font(int(w * .2)); d.text((x1 - w * .2, y1 - w * .29), '4', font=f2, fill=(42, 33, 24, 255))
    return im.resize((size, size), Image.LANCZOS)
draw(192, .2).save(R / 'icon-192.png'); draw(512, .2).save(R / 'icon-512.png'); draw(180, .2).save(R / 'apple-touch-icon.png')
draw(512, .28, rounded=False).save(R / 'icon-maskable-512.png')
print('icons ok')
