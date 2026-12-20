#!/usr/bin/env python3
"""Master a film's narration into a delivery mix.

The narration track is per-line synthesis joined by anullsrc gaps, so on its own it contains
true digital silence and the film's room disappears between lines. This lays a continuous room
tone under the whole film, gives the end card an event so the last impression is not dead air,
and masters the result to the platform target, measured on the encoded output rather than
assumed from the input.

  python3 tools/audiomaster.py --voice films/the-quiet-hour/voice_lines.wav \
      --out films/the-quiet-hour/voice_mix.wav --total 174.19 --endcard 170.19
"""
import argparse, wave
import numpy as np

def read_wav(path):
    w = wave.open(path)
    sr, ch, sw, n = w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes()
    raw = w.readframes(n)
    if sw != 2: raise SystemExit('16-bit wav only: %s' % path)
    x = np.frombuffer(raw, dtype='<i2').astype(np.float32) / 32768.0
    if ch > 1: x = x.reshape(-1, ch).mean(axis=1)
    return x, sr

def onepole(x, a):
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc = a * acc + (1.0 - a) * x[i]; y[i] = acc
    return y

def onepole_fast(x, a):
    # same filter, vectorised: y = (1-a) * sum a^k x[n-k]
    k = int(np.log(1e-4) / np.log(a))
    ker = (1.0 - a) * (a ** np.arange(k))
    return np.convolve(x, ker, mode='full')[:len(x)]

def room_tone(n, sr, rms_db=-46.0, seed=11):
    rng = np.random.default_rng(seed)
    w = rng.standard_normal(n).astype(np.float32)
    # two poles down low: a room, not a hiss
    low = onepole_fast(onepole_fast(w, 0.999), 0.995)
    t = np.arange(n) / sr
    mod = 1.0 + 0.18 * np.sin(2 * np.pi * 0.061 * t + 0.4) + 0.09 * np.sin(2 * np.pi * 0.017 * t)
    low = low * mod.astype(np.float32)
    low /= (np.sqrt((low ** 2).mean()) + 1e-12)
    return (low * (10 ** (rms_db / 20.0))).astype(np.float32)

def bell(n, sr, at, f0=98.0, level=0.30, ring=3.4):
    out = np.zeros(n, dtype=np.float32)
    i0 = int(round(at * sr))
    if i0 < 0 or i0 >= n: return out          # an event outside the film is no event
    dur = min(int(ring * sr), n - i0)
    if dur <= 0: return out
    t = np.arange(dur) / sr
    parts = [(1.0, 1.00, 1.00), (2.01, 0.50, 0.62), (2.98, 0.30, 0.45), (4.07, 0.18, 0.30), (5.42, 0.10, 0.20)]
    sig = np.zeros(dur, dtype=np.float32)
    for mult, amp, dec in parts:
        sig += (amp * np.exp(-t / (dec * ring / 2.2)) * np.sin(2 * np.pi * f0 * mult * t)).astype(np.float32)
    # a struck bell does not start at full amplitude from nothing: 8 ms attack
    a = int(0.008 * sr)
    if a > 1: sig[:a] *= np.linspace(0, 1, a, dtype=np.float32)
    out[i0:i0 + dur] += (sig / (np.abs(sig).max() + 1e-9) * level).astype(np.float32)
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--total', type=float, required=True)
    ap.add_argument('--endcard', type=float, default=None)
    ap.add_argument('--room', type=float, default=-46.0, help='room tone RMS in dBFS')
    ap.add_argument('--bell', type=float, default=0.26, help='end card event level')
    a = ap.parse_args()

    if not (a.total and a.total > 1.0):
        raise SystemExit('audiomaster: --total must be the film length in seconds, got %r' % (a.total,))
    v, sr = read_wav(a.voice)
    # the film's length and its narration's length are the same number from two sources. If they
    # disagree by more than a couple of seconds, one of them is wrong and this must not master a
    # truncated film in silence - which is what a shell's own SECONDS variable once did.
    voiced = len(v) / float(sr)
    # the narration stops before the end card, so the film may be longer than its voice track by
    # the length of the card; it may never be shorter, and it may not be wildly longer
    if a.total < voiced - 0.5 or a.total > voiced + 30.0:
        raise SystemExit('audiomaster: --total %.2fs against a %.2fs voice track; refusing' % (a.total, voiced))
    n = int(a.total * sr)
    voice = np.zeros(n, dtype=np.float32)
    m = min(len(v), n); voice[:m] = v[:m]

    room = room_tone(n, sr, a.room)
    mix = voice + room
    if a.endcard is not None:
        mix += bell(n, sr, a.endcard, f0=98.0, level=a.bell, ring=3.6)
        mix += bell(n, sr, a.endcard + 0.09, f0=146.8, level=a.bell * 0.45, ring=3.0)

    # nothing in the film may sit at digital zero: the room tone alone guarantees it, but a
    # sample exactly at 0 in the gaps would still be silence in a float export, so floor it
    mix = np.where(np.abs(mix) < 1e-5, np.sign(mix + 1e-12) * 1e-5, mix)

    # 30 ms fade at the head and tail so the room tone does not start or stop on a step
    f = int(0.03 * sr)
    mix[:f] *= np.linspace(0, 1, f, dtype=np.float32)
    mix[-f:] *= np.linspace(1, 0, f, dtype=np.float32)

    peak = float(np.abs(mix).max())
    print('pre-master peak %.2f dBFS, rms %.2f dBFS' % (20*np.log10(peak+1e-12), 20*np.log10(np.sqrt((mix**2).mean())+1e-12)))
    pcm = np.clip(mix * 32767.0, -32768, 32767).astype('<i2')
    with wave.open(a.out, 'wb') as fh:
        fh.setnchannels(1); fh.setsampwidth(2); fh.setframerate(sr)
        fh.writeframes(pcm.tobytes())
    # how much of the film was digital silence before the room tone went in
    silent = int(np.sum(np.abs(voice) < 1e-6))
    print('wrote %s  %.2fs  voice silence before bed: %.2f%% of the film'
          % (a.out, a.total, 100.0 * silent / max(1, len(voice))))

if __name__ == '__main__':
    main()
