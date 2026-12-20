#!/usr/bin/env python3
"""Refuse a frame that is one flat colour.

    python3 tools/notflat.py frames/a_gl/f00000.jpg [...]

A page that throws before it draws still screenshots: black, white, or one
colour. The jobs then go green on a sequence of blank frames. This decodes the
frame and fails if its luminance spans nothing - the same shape of gate as the
font check, applied to the picture instead of the type.
"""
import glob, os, shutil, subprocess, sys

def ffmpeg():
    """A runner is not guaranteed a system ffmpeg. Playwright leaves one in its
    cache; take whichever exists rather than assuming PATH."""
    cand = [os.environ.get('FFMPEG'), shutil.which('ffmpeg')]
    cand += sorted(glob.glob(os.path.expanduser('~/.cache/ms-playwright/ffmpeg-*/ffmpeg-linux')))
    for c in cand:
        if c and os.path.exists(c):
            return c
    return None

BIN = ffmpeg()
if not BIN:
    sys.exit('no ffmpeg found: install it in the job before this step')

def stats(path):
    out = subprocess.run(
        [BIN, '-hide_banner', '-nostats', '-i', path, '-vf',
         'signalstats,metadata=print:file=-', '-f', 'null', '-'],
        capture_output=True, text=True)
    d = {}
    for line in out.stdout.splitlines():
        if '=' in line:
            k, _, v = line.partition('=')
            d[k.strip()] = v.strip()
    return d

bad = 0
for p in sys.argv[1:]:
    d = stats(p)
    try:
        lo, hi, avg = float(d['lavfi.signalstats.YMIN']), float(d['lavfi.signalstats.YMAX']), float(d['lavfi.signalstats.YAVG'])
    except KeyError:
        print('FAIL %s: no luminance readback (ffmpeg could not decode it)' % p); bad += 1; continue
    span = hi - lo
    ok = span >= 40
    print('%s %s  YMIN %d YMAX %d YAVG %d span %d' % ('ok  ' if ok else 'FAIL', p, lo, hi, avg, span))
    if not ok:
        bad += 1
if bad:
    sys.exit('%d frame(s) are flat: the render did not draw' % bad)
