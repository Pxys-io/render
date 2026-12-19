#!/usr/bin/env python3
"""Score a rendered frame against the design bar. Each check is a number with a threshold;
a frame that fails one is a defect, not a taste disagreement.

  value   : the luminance histogram must span the range, not cluster
  surface : no large flat untextured area
  detail  : enough local contrast to read as a lit, textured place
Prints one line per frame and a summary. Exit code 1 if any frame fails.
"""
import sys, os, json
from PIL import Image, ImageFilter, ImageStat

def lum(im):
    return im.convert('L')

def checks(path, thumb=True):
    im = Image.open(path).convert('RGB')
    if thumb: im = im.resize((270, 480), Image.LANCZOS)
    L = lum(im)
    px = list(L.getdata())
    px.sort()
    n = len(px)
    p05, p50, p95 = px[int(n*0.05)], px[int(n*0.5)], px[int(n*0.95)]
    rng = (p95 - p05) / 255.0
    # flat area: fraction of 16x16 tiles whose luminance std is tiny
    W, H = L.size
    tiles = 0; flat = 0
    for ty in range(0, H-15, 16):
        for tx in range(0, W-15, 16):
            box = (tx, ty, tx+16, ty+16)
            st = ImageStat.Stat(L.crop(box)).stddev[0]
            tiles += 1
            if st < 1.2: flat += 1
    flat_frac = flat / max(tiles, 1)
    # detail: mean absolute Laplacian
    edges = L.filter(ImageFilter.FIND_EDGES)
    detail = ImageStat.Stat(edges).mean[0]
    return {
        'p05': round(p05/255, 3), 'p50': round(p50/255, 3), 'p95': round(p95/255, 3),
        'range': round(rng, 3), 'flat': round(flat_frac, 3), 'detail': round(detail, 2),
    }

TH = {'range_min': 0.45, 'flat_max': 0.45, 'detail_min': 2.0}

def verdict(c):
    bad = []
    if c['range'] < TH['range_min']: bad.append(f"value range {c['range']} < {TH['range_min']}")
    if c['flat'] > TH['flat_max']: bad.append(f"flat area {c['flat']} > {TH['flat_max']}")
    if c['detail'] < TH['detail_min']: bad.append(f"detail {c['detail']} < {TH['detail_min']}")
    return bad

if __name__ == '__main__':
    files = sys.argv[1:]
    fails = 0
    for f in files:
        c = checks(f)
        bad = verdict(c)
        if bad: fails += 1
        print(json.dumps({'frame': os.path.basename(f), **c, 'fail': bad}))
    print(f"scored {len(files)} frames, {fails} below the bar")
    sys.exit(1 if fails else 0)
