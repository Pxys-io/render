#!/usr/bin/env python3
"""Measure how far each caption word sits from the sound in a rendered clip.

Method: the clip's audio is decoded to 16 kHz mono. A log-energy envelope is taken at 10 ms hop,
the speech onsets are the rising edges that clear a floor set from the whole file's own energy, and
the caption word starts from the timeline are aligned to those onsets by dynamic time warping inside
each narration line. The offset reported is (caption start - measured onset), so positive means the
caption is late.

Usage: align.py CLIP.mp4 TIMELINE.json
"""
import json, subprocess, sys
import numpy as np

SR = 16000
HOP = 160          # 10 ms


def load_audio(path):
    raw = subprocess.run(
        ['ffmpeg', '-v', 'quiet', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
        check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def envelope(x):
    n = len(x) // HOP
    fr = x[:n * HOP].reshape(n, HOP)
    e = np.sqrt((fr ** 2).mean(axis=1) + 1e-12)
    db = 20 * np.log10(e + 1e-9)
    return db


def onsets(x, min_gap=0.09, k=1.6):
    """Spectral-flux onsets with peak picking. Energy jumps alone fire on every consonant, which
    over-detects by 70% and makes the alignment meaningless."""
    win, hop = 400, HOP
    n = max(0, (len(x) - win) // hop)
    frames = np.lib.stride_tricks.as_strided(x, (n, win), (x.strides[0] * hop, x.strides[0]))
    mag = np.abs(np.fft.rfft(frames * np.hanning(win), axis=1))
    flux = np.maximum(0.0, np.diff(mag, axis=0)).sum(axis=1)
    flux = np.concatenate([[0.0], flux])
    if len(flux) < 5:
        return np.array([])
    med = np.median(flux)
    mad = np.median(np.abs(flux - med)) + 1e-9
    thr = med + k * mad * 1.4826
    out = []
    for i in range(1, len(flux) - 1):
        if flux[i] > thr and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1]:
            t = i * hop / SR
            if not out or t - out[-1] >= min_gap:
                out.append(t)
    return np.array(out)


def dtw_align(word_times, onset_times):
    """Map each word start to the nearest onset that keeps the order, minimising total distance."""
    n, m = len(word_times), len(onset_times)
    if n == 0 or m == 0:
        return [None] * n
    INF = 1e9
    cost = np.full((n + 1, m + 1), INF)
    cost[0, 0] = 0.0
    back = np.zeros((n + 1, m + 1), dtype=np.int8)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            d = abs(word_times[i - 1] - onset_times[j - 1])
            opts = [(cost[i - 1, j - 1] + d, 0), (cost[i - 1, j] + 0.35, 1), (cost[i, j - 1] + 0.35, 2)]
            best = min(opts, key=lambda t: t[0])
            cost[i, j] = best[0]
            back[i, j] = best[1]
    pairs = {}
    i, j = n, m
    while i > 0 and j > 0:
        b = back[i, j]
        if b == 0:
            pairs[i - 1] = onset_times[j - 1]
            i, j = i - 1, j - 1
        elif b == 1:
            i -= 1
        else:
            j -= 1
    return [pairs.get(k) for k in range(n)]


def main():
    clip, tlpath = sys.argv[1], sys.argv[2]
    TL = json.load(open(tlpath))
    x = load_audio(clip)
    ons = onsets(x)
    print(f'audio {len(x)/SR:.2f}s, {len(ons)} onsets')
    rows = []
    for ln in TL['lines']:
        words = ln['words']
        wt = [w['start'] for w in words]
        win = [o for o in ons if ln['start'] - 0.35 <= o <= ln['start'] + ln['dur'] + 0.35]
        got = dtw_align(wt, np.array(win))
        for w, est, meas in zip(words, wt, got):
            if meas is None:
                continue
            rows.append({'line': ln['line'], 'word': w['text'], 'cap': est,
                         'onset': round(meas, 3), 'off': round(est - meas, 3),
                         'len': len(w['text'])})
    offs = np.array([abs(r['off']) for r in rows])
    print(f'{len(rows)} words matched; |offset| median {np.median(offs):.3f}s, '
          f'p90 {np.percentile(offs, 90):.3f}s, max {offs.max():.3f}s')
    bad = [r for r in rows if abs(r['off']) > 0.10]
    print(f'{len(bad)} words more than 0.10 s off')
    for r in sorted(bad, key=lambda r: -abs(r['off']))[:15]:
        print(f"  line {r['line']:2d} {r['word']:<14s} cap {r['cap']:7.2f} onset {r['onset']:7.2f} off {r['off']:+.2f}")
    longest = sorted(rows, key=lambda r: -r['len'])[:8]
    print('longest words:')
    for r in longest:
        print(f"  line {r['line']:2d} {r['word']:<14s} cap {r['cap']:7.2f} onset {r['onset']:7.2f} off {r['off']:+.2f}")


if __name__ == '__main__':
    main()
