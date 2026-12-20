#!/usr/bin/env python3
"""Report a file's spectrum the way the delivery notes ask for it: octave bands, not adjectives."""
import sys, wave
import numpy as np

BANDS = [(20, 60), (60, 125), (125, 250), (250, 500), (500, 1000),
         (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000)]

def read(path):
    w = wave.open(path)
    sr, ch, n = w.getframerate(), w.getnchannels(), w.getnframes()
    x = np.frombuffer(w.readframes(n), dtype='<i2').astype(np.float32) / 32768.0
    if ch > 1: x = x.reshape(-1, ch).mean(axis=1)
    return x, sr

def bands(x, sr):
    if len(x) < 64: return {}
    X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    f = np.fft.rfftfreq(len(x), 1.0 / sr)
    out = {}
    for lo, hi in BANDS:
        out[(lo, hi)] = 10 * np.log10(float(X[(f >= lo) & (f < hi)].sum()) + 1e-30)
    return out

def db(x):
    return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)

path = sys.argv[1]
x, sr = read(path)
print(path, 'sr', sr, 'len %.3f s' % (len(x) / sr))

def show(label, seg):
    if len(seg) < 64:
        print(label, 'too short'); return
    b = bands(seg, sr)
    tot = 10 * np.log10(sum(10 ** (v / 10) for v in b.values()) + 1e-30)
    line = '  '.join('%d-%d:%+.1f' % (k[0], k[1], v - tot) for k, v in b.items())
    above = 10 * np.log10(sum(10 ** (b[k] / 10) for k in b if k[0] >= 1000) + 1e-30) - tot
    fall = b[(8000, 16000)] - b[(1000, 2000)]
    print('%s  rms %.1f dBFS  rel bands %s' % (label, db(seg), line))
    print('     energy above 1 kHz: %.2f%%   fall 1-2k -> 8-16k: %.1f dB' % (100 * 10 ** (above / 10), fall))

show('tail 100 ms      ', x[-int(0.1 * sr):])
show('quiet 44.0-44.4  ', x[int(44.0 * sr):int(44.4 * sr)])
show('quiet 115.0-115.4', x[int(115.0 * sr):int(115.4 * sr)])
show('end card 170.19+ ', x[int(170.19 * sr):])
show('strike 170.19-170.40', x[int(170.19 * sr):int(170.40 * sr)])
