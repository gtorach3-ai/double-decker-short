#!/usr/bin/env python3
"""Make the 1080x1920 YouTube thumbnail from a rendered still.
usage: python3 tools/thumbnail.py [still.jpg] [out.jpg]"""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'out', 'still-1.6.jpg')
dst = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'out', 'thumbnail.jpg')
img = Image.open(src).convert('RGB').resize((1080, 1920), Image.LANCZOS)
img = ImageEnhance.Brightness(img).enhance(1.05)
img = ImageEnhance.Contrast(img).enhance(1.08)
img = ImageEnhance.Color(img).enhance(1.12)
d = ImageDraw.Draw(img)
font_path = os.path.join(ROOT, 'film', 'Anton.ttf')


def text_block(lines, size, y0, fill_top, fill_bot, stroke, lh=1.04, cx=540):
    font = ImageFont.truetype(font_path, size)
    for i, s in enumerate(lines):
        bb = d.textbbox((0, 0), s, font=font, stroke_width=0)
        w = bb[2] - bb[0]
        x = cx - w / 2; y = y0 + i * size * lh
        d.text((x, y), s, font=font, fill='#141414', stroke_width=stroke, stroke_fill='#141414')
        mask = Image.new('L', img.size, 0)
        ImageDraw.Draw(mask).text((x, y), s, font=font, fill=255)
        grad = Image.new('RGB', img.size)
        gd = ImageDraw.Draw(grad)
        for yy in range(int(y), int(y + size * 1.1)):
            k = max(0.0, min(1.0, (yy - y) / (size * 1.1)))
            c = tuple(int(fill_top[j] + (fill_bot[j] - fill_top[j]) * k) for j in range(3))
            gd.line([(0, yy), (img.size[0], yy)], fill=c)
        img.paste(grad, (0, 0), mask)


# top: hook title, bottom: promise line
text_block(['HOW A', 'DOUBLE DECKER', 'BUS WORKS'], 150, 90, (255, 250, 225), (255, 208, 70), 18, lh=1.02)
text_block(['IN 30 SECONDS'], 100, 1680, (255, 255, 255), (255, 224, 140), 14)
img.save(dst, quality=92)
print('thumbnail ->', dst)
