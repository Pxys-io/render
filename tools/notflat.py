#!/usr/bin/env python3
"""Refuse a frame that is one flat colour.

    python3 tools/notflat.py frames/f00000.png [...]

A page that throws before it draws still screenshots: black, white, or one colour. The jobs then go
green on a sequence of blank frames. This decodes the PNG itself and fails if its luminance spans
nothing - the same shape of gate as the font check, applied to the picture instead of the type.

It reads the PNG with zlib rather than shelling out to ffmpeg: the frames job does not install
ffmpeg, and a gate that dies because its decoder is missing is worse than no gate - it fails a shard
that rendered correctly, which is exactly what happened on 21 Dec (FileNotFoundError: ffmpeg, two
shards red, compose skipped, and the frames were fine).
"""
import struct, sys, zlib

def decode(path):
    b = open(path, 'rb').read()
    if b[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('not a PNG')
    i, idat, w = 8, [], None
    while i < len(b):
        ln = struct.unpack('>I', b[i:i + 4])[0]
        typ = b[i + 4:i + 8]
        data = b[i + 8:i + 8 + ln]
        if typ == b'IHDR':
            w, h, depth, ctype, comp, filt, inter = struct.unpack('>IIBBBBB', data)
            if depth != 8 or inter != 0 or ctype not in (2, 6, 0):
                raise ValueError('unsupported PNG: depth %d, colour type %d, interlace %d' % (depth, ctype, inter))
            ch = {0: 1, 2: 3, 6: 4}[ctype]
        elif typ == b'IDAT':
            idat.append(data)
        elif typ == b'IEND':
            break
        i += 12 + ln
    raw = zlib.decompress(b''.join(idat))
    stride = w * ch
    out = bytearray(w * h * ch)
    prev = bytearray(stride)
    pos = 0
    for y in range(h):
        f = raw[pos]; pos += 1
        line = bytearray(raw[pos:pos + stride]); pos += stride
        if f == 1:
            for x in range(ch, stride): line[x] = (line[x] + line[x - ch]) & 255
        elif f == 2:
            for x in range(stride): line[x] = (line[x] + prev[x]) & 255
        elif f == 3:
            for x in range(stride):
                a = line[x - ch] if x >= ch else 0
                line[x] = (line[x] + ((a + prev[x]) >> 1)) & 255
        elif f == 4:
            for x in range(stride):
                a = line[x - ch] if x >= ch else 0
                bb = prev[x]
                c = prev[x - ch] if x >= ch else 0
                p = a + bb - c
                pa, pb, pc = abs(p - a), abs(p - bb), abs(p - c)
                pr = a if (pa <= pb and pa <= pc) else (bb if pb <= pc else c)
                line[x] = (line[x] + pr) & 255
        out[y * stride:(y + 1) * stride] = line
        prev = line
    return out, w, h, ch

def stats(path):
    px, w, h, ch = decode(path)
    lo, hi, tot, n = 255.0, 0.0, 0.0, 0
    # every fourth pixel in both directions: 130k samples is enough to tell a flat frame from a picture
    for y in range(0, h, 4):
        row = y * w * ch
        for x in range(0, w, 4):
            i = row + x * ch
            if ch == 1:
                v = px[i]
            else:
                v = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
            if v < lo: lo = v
            if v > hi: hi = v
            tot += v; n += 1
    return {'lavfi.signalstats.YMIN': lo, 'lavfi.signalstats.YMAX': hi, 'lavfi.signalstats.YAVG': tot / max(1, n)}

bad = 0
for p in sys.argv[1:]:
    try:
        d = stats(p)
    except Exception as e:
        print('FAIL %s: could not decode it (%s)' % (p, e)); bad += 1; continue
    lo, hi, avg = d['lavfi.signalstats.YMIN'], d['lavfi.signalstats.YMAX'], d['lavfi.signalstats.YAVG']
    span = hi - lo
    ok = span >= 40
    print('%s %s  YMIN %d YMAX %d YAVG %d span %d' % ('ok  ' if ok else 'FAIL', p, lo, hi, avg, span))
    if not ok:
        bad += 1
sys.exit(1 if bad else 0)
