#!/usr/bin/env python3
"""Refuse frames that are one flat colour.

    python3 tools/notflat.py <dir-or-file> [...] [--spread N]

A page that throws before it draws still screenshots: black, white, or one
colour. The jobs then go green on a sequence of blank frames. This decodes
frames and fails if their luminance spans nothing - the same shape of gate as
the font check, applied to the picture instead of the type.

Given a directory it samples frames spread evenly through it, not just the
ends: a WebGL context lost in the middle of a chunk leaves the first and last
frames fine and the middle blank, and that is the failure a two-frame check
would pass.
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

SPREAD = 5
args = sys.argv[1:]
if '--spread' in args:
    i = args.index('--spread'); SPREAD = int(args[i + 1]); del args[i:i + 2]

paths = []
for a in args:
    if os.path.isdir(a):
        fs = sorted(glob.glob(os.path.join(a, '**', 'f*.*'), recursive=True))
        if not fs:
            sys.exit('no frames in %s' % a)
        n = min(SPREAD, len(fs))
        idx = [round(k * (len(fs) - 1) / max(1, n - 1)) for k in range(n)] if n > 1 else [0]
        paths += [fs[i] for i in sorted(set(idx))]
    else:
        paths.append(a)

bad = 0
for p in paths:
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
