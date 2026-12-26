#!/usr/bin/env python3
"""Measure caption timing from the narration waveform.

Line boundaries come from the audio (silence map + DP against the script).
Word boundaries inside a line come from the audio too: energy valleys are
detected and matched to the script's words by a DP that respects syllable
weight, so a long word gets a long slice and "the" gets a short one.

Output: JSON with per-line, per-word measured start/end, plus a drift report
against a purely proportional placement (what the old pipeline used).
"""
import argparse, json, math, re, subprocess, sys, wave
import numpy as np

HOP = 0.005  # 5 ms envelope hop


def load_wav(path):
    w = wave.open(path)
    n, sr = w.getnframes(), w.getframerate()
    raw = w.readframes(n)
    x = np.frombuffer(raw, dtype='<i2').astype(np.float32) / 32768.0
    if w.getnchannels() > 1:
        x = x.reshape(-1, w.getnchannels()).mean(axis=1)
    return x, sr


def envelope(x, sr, hop=HOP):
    h = max(1, int(round(sr * hop)))
    n = len(x) // h
    x = x[:n * h].reshape(n, h)
    return np.sqrt((x ** 2).mean(axis=1) + 1e-12), hop


def silence_gaps(path, noise_db, min_dur):
    nd = str(noise_db).replace('dB', '')
    out = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af',
                          f'silencedetect=noise={nd}dB:d={min_dur}', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    gaps, st = [], None
    for line in out.splitlines():
        m = re.search(r'silence_start: ([\d.]+)', line)
        if m:
            st = float(m.group(1))
        m = re.search(r'silence_end: ([\d.]+)', line)
        if m and st is not None:
            gaps.append((st, float(m.group(1))))
            st = None
    return gaps


def syl(w):
    w = re.sub(r'[^a-z]', '', w.lower())
    if not w:
        return 0
    n = len(re.findall(r'[aeiouy]+', w))
    if w.endswith('e') and n > 1:
        n -= 1
    return max(1, n)


def weight(w):
    s = syl(w)
    if re.search(r'[,;:]$', w):
        s += 2.0
    if re.search(r'[.!?]$', w):
        s += 2.5
    return s


def line_bounds(sent, gaps, dur, noise_db=35, verbose=False):
    """DP: assign each script line a span, boundaries at silence gaps."""
    wts = [sum(weight(x) for x in s.split()) for s in sent]
    tot = sum(wts)
    # A TAKE THAT OPENS ON SPEECH HAS NO LEADING GAP TO END. This used to start line 1 at the end of
    # the first silence gap, which is the pause AFTER line 1, so every line was pushed late by the
    # length of line 1. Found on THE TOW's take: line 1 placed at 4.07 s when its words are at
    # 0.10-2.50 s. If the first gap does not begin in the first 0.4 s, the read starts at 0.
    lead = gaps[0][0] if gaps else 0.0
    s0 = gaps[0][1] if (gaps and lead <= 0.40) else 0.0
    s1 = dur - 0.55
    span = s1 - s0
    exp = [s0 + span * sum(wts[:i]) / tot for i in range(len(sent) + 1)]
    exp[-1] = s1
    cands = [((a + b) / 2, b - a) for a, b in gaps if s0 - 0.3 < (a + b) / 2 < s1 + 0.3]
    N, K, INF = len(sent), len(cands), 1e18
    if K < N - 1:
        return None, 'only %d silence gaps for %d lines' % (K, N)

    def gpen(d):
        return 0.0 if d >= 0.55 else (3.0 if d >= 0.40 else 14.0)

    def wcost(i, d):
        nw = len(sent[i].split())
        wps = nw / max(d, 0.01)
        c = 0.0
        if wps > 4.2:
            c += (wps - 4.2) ** 2 * 8
        if wps < 1.5:
            c += (1.5 - wps) ** 2 * 8
        return c

    cost = [[INF] * K for _ in range(N)]
    prev = [[-1] * K for _ in range(N)]
    for j, (c, d) in enumerate(cands):
        if c - s0 < 0.8:
            continue
        cost[1][j] = (c - exp[1]) ** 2 + gpen(d) + wcost(0, c - s0)
    for i in range(2, N):
        for j, (c, d) in enumerate(cands):
            if abs(c - exp[i]) > 5.0:
                continue
            best, bj = INF, -1
            for k in range(j):
                if cost[i - 1][k] >= INF:
                    continue
                seg = c - cands[k][0]
                if seg < 0.7:
                    continue
                v = cost[i - 1][k] + (c - exp[i]) ** 2 + gpen(d) + wcost(i - 1, seg)
                if v < best:
                    best, bj = v, k
            if bj >= 0:
                cost[i][j], prev[i][j] = best, bj
    best, bj = INF, -1
    for j, (c, d) in enumerate(cands):
        if cost[N - 1][j] >= INF:
            continue
        seg = s1 - c
        if seg < 0.7:
            continue
        v = cost[N - 1][j] + (c - exp[N - 1]) ** 2 + wcost(N - 1, seg)
        if v < best:
            best, bj = v, j
    if bj < 0:
        return None, 'no feasible line assignment'
    bounds = [s0] * N + [s1]
    j = bj
    for i in range(N - 1, 0, -1):
        bounds[i] = cands[j][0]
        j = prev[i][j]
    return bounds, None


def voiced_runs(seg, hop, merge=0.02):
    """Runs of voiced frames, as (start_frame, end_frame) pairs."""
    pk = float(np.percentile(seg, 95)) or 1.0
    thr = max(0.15 * pk, 0.006)
    v = seg > thr
    runs, i, n = [], 0, len(v)
    while i < n:
        if v[i]:
            j = i
            while j < n and v[j]:
                j += 1
            runs.append([i, j])
            i = j
        else:
            i += 1
    m = int(merge / hop)
    merged = []
    for r in runs:
        if merged and r[0] - merged[-1][1] <= m:
            merged[-1][1] = r[1]
        else:
            merged.append(r)
    return merged


def refine_bounds(bounds, fine, env, hop, window=1.6, passes=2):
    """Move each line boundary onto the pause that leaves least silence inside
    the two lines it separates. Long pauses inside a line are the usual cause
    of captions drifting into silence."""
    n = len(bounds)
    if n < 3 or not fine:
        return bounds
    mids = sorted((g[0] + g[1]) / 2 for g in fine)
    step = 0.02
    m = int(round((bounds[-1] - bounds[0]) / step)) + 1
    grid = np.array([bounds[0] + i * step for i in range(m)])
    idx = np.clip((grid / hop).astype(int), 0, len(env) - 1)
    loud = env[idx] > 0.012
    for _ in range(passes):
        for i in range(1, n - 1):
            lo, hi = bounds[i] - window, bounds[i] + window
            lo = max(lo, bounds[i - 1] + 0.7)
            hi = min(hi, bounds[i + 1] - 0.7)
            cands = [mids[k] for k in range(len(mids)) if lo <= mids[k] <= hi]
            if not cands:
                continue
            best, bc = None, bounds[i]
            for c in cands:
                s0 = int((bounds[i - 1] - bounds[0]) / step)
                s1 = int((c - bounds[0]) / step)
                s2 = int((bounds[i + 1] - bounds[0]) / step)
                if not (0 <= s0 < s1 < s2 < len(loud)):
                    continue
                sil = (s1 - s0) - loud[s0:s1].sum() + (s2 - s1) - loud[s1:s2].sum()
                if best is None or sil < best:
                    best, bc = sil, c
            bounds[i] = bc
    return bounds


def word_bounds(env, hop, a, b, words, gaps=None, min_word=0.06):
    spans=word_bounds_raw(env, hop, a, b, words, gaps=gaps, min_word=min_word)
    if len(spans)>1:
        spans=snap_boundaries(env, hop, spans, min_word=min_word)
    return spans


def snap_boundaries(env, hop, spans, min_word=0.06, window=0.25, thr=0.01):
    """Move each internal boundary to the cut that leaves the most audio under
    both words it separates.

    The lowest-energy point near a boundary is often a stop consonant inside a
    word, so that criterion splits words. This one scores a candidate cut by the
    smaller of the two voiced fractions it leaves on each side and only moves a
    boundary when that score improves, so it cannot make a boundary worse.
    """
    sp=[list(x) for x in spans]
    for i in range(len(sp)-1):
        a0,b0=sp[i]; a1,b1=sp[i+1]
        lo=max(a0+min_word, b0-window); hi=min(b1-min_word, b0+window)
        if hi<=lo: continue
        def score(t):
            i0,i1=int(a0/hop),int(t/hop); j0,j1=int(t/hop),int(b1/hop)
            if i1<=i0 or j1<=j0: return -1.0
            l=env[i0:i1]; r=env[j0:j1]
            return min(float((l>thr).mean()), float((r>thr).mean()))
        cur=score(b0); best=(cur,b0)
        t=lo
        while t<=hi:
            v=score(t)
            if v>best[0]+1e-4: best=(v,t)
            t+=hop*4
        if best[1]!=b0:
            sp[i][1]=best[1]; sp[i+1][0]=best[1]
    return [tuple(x) for x in sp]


def word_bounds_raw(env, hop, a, b, words, gaps=None, min_word=0.06):
    """Word timing: boundaries only where the audio actually pauses.

    Fine-grained silence gaps inside the line are the only allowed cut
    points. A DP assigns runs of words to the stretches between them, keeping
    each stretch close to its syllable-weighted expected length. Words that
    share a stretch (no pause between them) are split inside it by weight,
    so any error stays local to that stretch instead of accumulating across
    the line.
    """
    n = len(words)
    wts = [max(1.0, weight(w)) for w in words]
    tot = sum(wts)
    span = b - a
    exp = [a + span * sum(wts[:i]) / tot for i in range(n + 1)]

    def proportional(s0, s1, ws):
        t = sum(ws)
        out, acc = [], s0
        for w in ws:
            d = (s1 - s0) * w / t
            out.append((acc, acc + d))
            acc += d
        return out

    if n == 1:
        return [(a, b)]
    cands = sorted(g[0] for g in (gaps or []) if a + 0.08 < g[0] < b - 0.08)
    if not cands:
        return proportional(a, b, wts)

    # candidate stretch boundaries: a, each pause midpoint, b
    cuts = [a] + cands + [b]
    M = len(cuts)
    # DP over words: state = (word index at which a stretch starts, cut index)
    INF = 1e18
    # f[j] = list of (cost, prev_j, prev_word) for stretch starting at cut j with word w
    cost = [[INF] * M for _ in range(n)]
    prev = [[-1] * M for _ in range(n)]
    cum = [0.0] * (n + 1)
    for i, w in enumerate(wts):
        cum[i + 1] = cum[i] + w
    for j in range(1, M):
        d = cuts[j] - a
        want = span * cum[1] / tot
        cost[0][j] = abs(math.log(max(d, 1e-3) / max(want, 1e-3)))
    for w in range(1, n):
        for j in range(w + 1, M):
            best, bj = INF, -1
            for k in range(w, j):
                if cost[w - 1][k] >= INF:
                    continue
                d = cuts[j] - cuts[k]
                if d < min_word:
                    continue
                # stretch k..j holds words w..w (one word) when going word by word;
                # instead allow multi-word stretches below
                pass
            # single-word stretch step
            for k in range(w, j):
                if cost[w - 1][k] >= INF:
                    continue
                d = cuts[j] - cuts[k]
                if d < min_word:
                    continue
                want = span * wts[w] / tot
                v = cost[w - 1][k] + abs(math.log(max(d, 1e-3) / max(want, 1e-3)))
                if v < best:
                    best, bj = v, k
            if bj >= 0:
                cost[w][j], prev[w][j] = best, bj
    best, bj = INF, -1
    for j in range(n, M):
        if cost[n - 1][j] >= INF:
            continue
        d = b - cuts[j]
        if d < min_word:
            continue
        want = span * wts[n - 1] / tot
        v = cost[n - 1][j] + abs(math.log(max(d, 1e-3) / max(want, 1e-3)))
        if v < best:
            best, bj = v, j
    if bj < 0:
        return proportional(a, b, wts)
    word_of_cut = [n - 1] * M
    j = bj
    word_of_cut[j] = n - 1
    for w in range(n - 1, 0, -1):
        j = prev[w][j]
        if j < 0:
            return proportional(a, b, wts)
        word_of_cut[j] = w - 1
    # build spans: a word may share a stretch with neighbours when the DP had
    # to skip cuts; split shared stretches by weight
    spans = [None] * n
    marks = [0] + [j for j in range(1, M) if word_of_cut[j] not in (-1,)] + []
    starts = sorted(set([0] + [j for j in range(1, M) if word_of_cut[j] >= 0] + [bj]))
    # reconstruct the actual word->cut mapping from the DP chain
    chain = []
    j = bj
    w = n - 1
    chain.append((w, j))
    while w > 0:
        j = prev[w][j]
        w -= 1
        chain.append((w, j))
    chain.reverse()
    for i, (w, j) in enumerate(chain):
        s0 = cuts[j]
        s1 = cuts[chain[i + 1][1]] if i + 1 < len(chain) else b
        spans[w] = (s0, s1)
    if any(sp is None for sp in spans):
        return proportional(a, b, wts)
    return spans


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--audio', required=True)
    ap.add_argument('--script', required=True, help='one narration line per line')
    ap.add_argument('--out', required=True)
    ap.add_argument('--noise-db', default='auto')
    ap.add_argument('--min-sil', default=0.20, type=float)
    ap.add_argument('--tolerance', default=0.20, type=float)
    a = ap.parse_args()

    sent = [l.strip() for l in open(a.script) if l.strip()]
    x, sr = load_wav(a.audio)
    env, hop = envelope(x, sr)
    dur = len(x) / sr
    if a.noise_db == 'auto':
        need = len(sent) - 1
        best = None
        for db in ('-40', '-35', '-30', '-28', '-25', '-22', '-20', '-18'):
            g = silence_gaps(a.audio, db, a.min_sil)
            # prefer the quietest threshold that still yields enough gaps
            if len(g) >= need:
                best = (db, g)
                break
        if best is None:
            print('FAIL: no silence threshold yields %d gaps' % need)
            return 2
        print('silence threshold', best[0] + 'dB', 'gaps', len(best[1]))
        gaps = best[1]
    else:
        gaps = silence_gaps(a.audio, a.noise_db, a.min_sil)
    fine = silence_gaps(a.audio, '-30', 0.045)
    bounds, err = line_bounds(sent, gaps, dur, verbose=True)
    if bounds is None:
        print('FAIL line alignment:', err)
        return 2

    bounds = refine_bounds(bounds, fine, env, hop)
    lines = []
    worst = 0.0
    voiced_med = []
    for i, s in enumerate(sent):
        words = s.split()
        a0, b0 = bounds[i], bounds[i + 1]
        # snap the span onto the voiced part of the audio so word 1 does not
        # start inside the silence that separates the lines
        j0, j1 = int(a0 / hop), int(b0 / hop)
        seg = env[j0:j1]
        if len(seg) > 4:
            pk = float(seg.max())
            idx = np.where(seg > 0.12 * pk)[0]
            if len(idx) > 2:
                a0 = a0 + idx[0] * hop
                b0 = a0 + (idx[-1] - idx[0] + 1) * hop
                seg = env[int(a0 / hop):int(b0 / hop)]
        voiced_med.append(float(np.median(seg[seg > 0.12 * max(float(seg.max()), 1e-6)])) if len(seg) else 0.0)
        spans = word_bounds(env, hop, a0, b0, words, fine)
        if spans is None or len(spans) != len(words):
            # proportional fallback, recorded so the check can see it
            wts = [max(1.0, weight(w)) for w in words]
            tot = sum(wts)
            spans, acc = [], a0
            for w in wts:
                d = (b0 - a0) * w / tot
                spans.append((acc, acc + d))
                acc += d
            mode = 'proportional'
        else:
            mode = 'measured'
        ents = []
        for w, (wa, wb) in zip(words, spans):
            ents.append({'text': w, 'start': round(wa, 3), 'end': round(wb, 3),
                         'dur': round(wb - wa, 3)})
        lines.append({'i': i, 'text': s, 'start': round(a0, 3), 'end': round(b0, 3),
                      'mode': mode, 'words': ents})
        # drift against proportional placement inside the line
        wts = [max(1.0, weight(w)) for w in words]
        tot = sum(wts)
        acc = a0
        for w, (wa, wb) in zip(words, spans):
            worst = max(worst, abs(wa - acc))
            acc += (b0 - a0) * weight(w) / tot

    # assertions
    problems = []
    for ln in lines:
        prev_end = ln['start']
        for w in ln['words']:
            if w['start'] < prev_end - 0.001:
                problems.append('overlap in line %d at %r' % (ln['i'], w['text']))
            if w['end'] - w['start'] < 0.05:
                problems.append('word too short: %r (%.3fs)' % (w['text'], w['end'] - w['start']))
            mid = (w['start'] + w['end']) / 2
            i = int(mid / hop)
            floor = 0.25 * (voiced_med[ln['i']] if voiced_med[ln['i']] > 0 else 0.02)
            if i < len(env) and env[max(0, i - 4):i + 4].max() < max(floor, 0.004):
                problems.append('no audio under word %r at %.2fs' % (w['text'], mid))
            prev_end = w['end']
    payload = {'audio': a.audio, 'duration': round(dur, 3), 'lines': lines,
               'max_drift_vs_proportional': round(worst, 3),
               'problems': problems,
               'tolerance': a.tolerance}
    json.dump(payload, open(a.out, 'w'), indent=1)

    measured = sum(1 for ln in lines if ln['mode'] == 'measured')
    print('lines=%d measured=%d proportional=%d max_drift=%.3fs problems=%d'
          % (len(lines), measured, len(lines) - measured, worst, len(problems)))
    for p in problems[:12]:
        print('  !', p)
    return 0 if not problems else 1


if __name__ == '__main__':
    sys.exit(main())
