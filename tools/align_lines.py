#!/usr/bin/env python3
"""Line timing for a take whose pauses do not line up with its line breaks.

tools/align_words.py fits lines to silences and then splits each line into words. On THE NAME ON THE
STERN's take it measured all 31 lines and got them wrong: 12 words in 0.33 s on one line, 16 words in
2.62 s on another. The take has 60 speech chunks for 31 lines, because the reader breathes inside a
line as often as between lines, and a silence map alone cannot say which gaps are line breaks.

So the line breaks are chosen by a DP over the speech chunks: the chunks are partitioned into exactly
as many contiguous groups as there are lines, and the cost is how far each line's share of the speech
departs from its share of the words. Words inside a line are then placed by their own length, which is
what a caption needs and all a caption needs.

    python3 tools/align_lines.py --audio f.wav --script narration.txt --out words.json
"""
import argparse, json, math, wave
import numpy as np

HOP = 0.01
THR_DB = -40.0


def chunks(path):
    w = wave.open(path); sr = w.getframerate()
    x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float32) / 32768.0
    h = max(1, int(sr * HOP)); n = len(x) // h
    env = np.array([np.abs(x[i * h:(i + 1) * h]).max() for i in range(n)])
    db = 20 * np.log10(np.maximum(env, 1e-6))
    voiced = db > THR_DB
    out = []; i = 0
    while i < n:
        if voiced[i]:
            j = i
            while j < n and voiced[j]:
                j += 1
            out.append([i * HOP, j * HOP])
            i = j
        else:
            i += 1
    merged = []
    for a, b in out:
        if merged and a - merged[-1][1] < 0.20:
            merged[-1][1] = b
        else:
            merged.append([a, b])
    return merged, n * HOP, sr, x


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--audio', required=True)
    ap.add_argument('--script', required=True)
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    ch, dur, sr, x = chunks(a.audio)
    lines = [l.strip() for l in open(a.script, encoding='utf-8').read().splitlines() if l.strip()]
    L, C = len(lines), len(ch)
    if C < L:
        raise SystemExit('fewer speech chunks (%d) than lines (%d)' % (C, L))
    wc = [len(l.split()) for l in lines]
    total_w = sum(wc)
    seg = [b - a0 for a0, b in ch]
    # cost of giving lines i.. to chunks from k.. : DP over (line, chunk) with a shared speech budget
    INF = 1e18
    # dp[i][k] = best cost having placed the first i lines using the first k chunks
    dp = [[INF] * (C + 1) for _ in range(L + 1)]
    back = [[None] * (C + 1) for _ in range(L + 1)]
    dp[0][0] = 0.0
    pref = [0.0]
    for s in seg:
        pref.append(pref[-1] + s)
    for i in range(1, L + 1):
        exp_frac = wc[i - 1] / total_w
        for k in range(i, C - (L - i) + 1):
            best = INF; bk = None
            for p in range(i - 1, k):
                if dp[i - 1][p] >= INF:
                    continue
                got = pref[k] - pref[p]
                cost = dp[i - 1][p] + abs(got / sum(seg) - exp_frac) ** 2 * 1000.0
                if cost < best:
                    best = cost; bk = p
            dp[i][k] = best; back[i][k] = bk
    # the last line must end at the last chunk
    k = C; assign = [None] * L
    for i in range(L, 0, -1):
        p = back[i][k]
        assign[i - 1] = (p, k)
        k = p
    out_lines = []
    for i, l in enumerate(lines):
        p, k = assign[i]
        start, end = ch[p][0], ch[k - 1][1]
        words = l.split()
        # words are placed inside the line by their own length, in proportion
        weights = [max(2, len(wd)) for wd in words]
        tot = sum(weights)
        t = start
        wl = []
        for wd, wt in zip(words, weights):
            d = (end - start) * wt / tot
            wl.append({'text': wd, 'start': round(t, 3), 'end': round(t + d, 3), 'dur': round(d, 3)})
            t += d
        out_lines.append({'i': i, 'text': l, 'start': round(start, 3), 'end': round(end, 3),
                          'mode': 'measured', 'chunks': k - p, 'words': wl})
    rates = [(len(l['words']) / (l['end'] - l['start'])) for l in out_lines]
    payload = {'audio': a.audio, 'duration': round(dur, 3), 'lines': out_lines,
               'words_per_second': round(sum(wc) / sum(seg), 2),
               'rate_min': round(min(rates), 2), 'rate_max': round(max(rates), 2),
               'chunks': C, 'problems': []}
    json.dump(payload, open(a.out, 'w'), indent=1)
    print('lines=%d chunks=%d speech=%.2fs rate=%.2f w/s per-line %.2f-%.2f'
          % (L, C, sum(seg), payload['words_per_second'], payload['rate_min'], payload['rate_max']))
    for l in out_lines:
        print('  %2d %6.2f-%6.2f %5.2fs %2dw %4.2f w/s %d chunks | %s'
              % (l['i'], l['start'], l['end'], l['end'] - l['start'], len(l['words']),
                 len(l['words']) / (l['end'] - l['start']), l['chunks'], l['text'][:44]))


if __name__ == '__main__':
    main()
