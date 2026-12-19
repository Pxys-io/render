#!/usr/bin/env python3
"""Build a film mix: narration + arranged music + procedural sound design.

Music is not looped under the picture. It is placed as segments against film
time, each with its own source offset and gain, crossfaded, and ducked under
the voice by a sidechain built from the narration's own envelope.

Usage:
  python3 tools/mix.py --voice audio/qh.wav --music audio/music/escalation.mp3 \
      --out audio/qh_mix.wav --total 119 --beats beats.json
"""
import argparse, json, math, wave
import numpy as np

SR = 44100


def read_wav(path):
    w = wave.open(path)
    n, ch, sw, sr = w.getnframes(), w.getnchannels(), w.getsampwidth(), w.getframerate()
    raw = w.readframes(n)
    if sw != 2:
        raise SystemExit('only 16-bit wav supported: %s' % path)
    x = np.frombuffer(raw, dtype='<i2').astype(np.float32) / 32768.0
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    if sr != SR:
        t = np.arange(int(len(x) * SR / sr)) * (sr / SR)
        x = np.interp(t, np.arange(len(x)), x).astype(np.float32)
    return x


def read_mp3(path):
    """Decode with ffmpeg to a temp wav, then read it."""
    import subprocess, tempfile, os
    tmp = tempfile.mktemp(suffix='.wav')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), tmp], check=True)
    x = read_wav(tmp)
    os.unlink(tmp)
    return x


def stereo(x):
    return np.stack([x, x], axis=1) if x.ndim == 1 else x


def env_of(x, hop=0.02):
    h = int(SR * hop)
    n = len(x) // h
    e = np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(axis=1) + 1e-12)
    return e, hop


def smooth(a, k=9):
    if len(a) < k:
        return a
    ker = np.hanning(k)
    ker /= ker.sum()
    return np.convolve(a, ker, mode='same')


def resample_env(e, hop, n):
    idx = np.clip((np.arange(n) / SR / hop).astype(int), 0, len(e) - 1)
    return e[idx]


def lowpass(x, k=48):
    ker = np.ones(k) / k
    return np.convolve(x, ker, mode='same')


def highpass(x, k=24):
    return x - lowpass(x, k)


def noise(n, seed=0):
    rng = np.random.default_rng(seed)
    return rng.standard_normal(n).astype(np.float32)


def sea(n, level=0.10):
    x = lowpass(noise(n, 3), 260)
    t = np.arange(n) / SR
    mod = 0.65 + 0.35 * np.sin(2 * np.pi * 0.12 * t + 0.7)
    return (x / (np.abs(x).max() + 1e-9) * mod * level).astype(np.float32)


def rain(n, level=0.05):
    x = highpass(noise(n, 7), 8)
    x = lowpass(x, 6)
    t = np.arange(n) / SR
    mod = 0.8 + 0.2 * np.sin(2 * np.pi * 0.31 * t)
    return (x / (np.abs(x).max() + 1e-9) * mod * level).astype(np.float32)


def bell(n, at, level=0.5, f0=196.0):
    out = np.zeros(n, dtype=np.float32)
    i0 = int(at * SR)
    if i0 >= n:
        return out
    dur = min(int(3.2 * SR), n - i0)
    t = np.arange(dur) / SR
    parts = [(1.0, 1.0, 1.0), (2.02, 0.55, 0.7), (2.98, 0.35, 0.5), (4.1, 0.22, 0.35), (5.4, 0.12, 0.25)]
    sig = np.zeros(dur, dtype=np.float32)
    for mult, amp, dec in parts:
        sig += (amp * np.exp(-t / (dec * 1.1)) * np.sin(2 * np.pi * f0 * mult * t)).astype(np.float32)
    out[i0:i0 + dur] += sig * level
    return out


def footsteps(n, times, level=0.12):
    out = np.zeros(n, dtype=np.float32)
    for k, at in enumerate(times):
        i0 = int(at * SR)
        dur = int(0.11 * SR)
        if i0 + dur >= n:
            continue
        t = np.arange(dur) / SR
        burst = highpass(noise(dur, 100 + k), 4) * np.exp(-t / 0.03)
        out[i0:i0 + dur] += (burst / (np.abs(burst).max() + 1e-9) * level).astype(np.float32)
    return out


def place_music(music, total, segments, xfade=1.6):
    """segments: [{t0,t1,src,gain}] placed against film time."""
    n = int(total * SR)
    out = np.zeros(n, dtype=np.float32)
    for s in segments:
        t0, t1 = float(s['t0']), float(s['t1'])
        src = float(s['src'])
        gain = float(s.get('gain', 1.0))
        i0, i1 = int(t0 * SR), min(int(t1 * SR), n)
        j0 = int(src * SR)
        ln = i1 - i0
        if ln <= 0 or j0 + ln > len(music):
            ln = min(ln, max(0, len(music) - j0))
            i1 = i0 + ln
        if ln <= 0:
            continue
        seg = music[j0:j0 + ln].copy() * gain
        f = int(min(xfade, ln / 2 / SR) * SR)
        if f > 8:
            ramp = np.linspace(0, 1, f, dtype=np.float32)
            seg[:f] *= ramp
            seg[-f:] *= ramp[::-1]
        out[i0:i1] += seg[:i1 - i0]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', required=True)
    ap.add_argument('--music', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--total', type=float, required=True)
    ap.add_argument('--beats', default=None, help='json with segments, bells, footsteps, weather')
    ap.add_argument('--voice-gain', type=float, default=1.0)
    ap.add_argument('--music-gain', type=float, default=0.55)
    ap.add_argument('--duck', type=float, default=0.72)
    a = ap.parse_args()

    total = a.total
    n = int(total * SR)
    voice = read_wav(a.voice)
    v = np.zeros(n, dtype=np.float32)
    m = min(len(voice), n)
    v[:m] = voice[:m] * a.voice_gain

    beats = {}
    if a.beats:
        beats = json.load(open(a.beats))
    music = read_mp3(a.music)
    segs = beats.get('segments') or [{'t0': 0, 't1': total, 'src': 0, 'gain': 1.0}]
    bed = place_music(music, total, segs) * a.music_gain

    # sidechain: duck the music under the voice, measured from the voice itself
    ve, hop = env_of(v)
    ve = smooth(ve, 15)
    norm = ve / (np.percentile(ve, 95) + 1e-9)
    duck_env = np.clip(norm, 0, 1.4)
    duck = 1.0 - a.duck * np.clip(duck_env, 0, 1)
    duck = smooth(duck, 21)
    bed = bed * resample_env(duck, hop, n)

    sfx = np.zeros(n, dtype=np.float32)
    w = beats.get('weather') or {}
    if w.get('sea'):
        sfx += sea(n, w['sea'])
    if w.get('rain'):
        sfx += rain(n, w['rain'])
    for b in beats.get('bells') or []:
        sfx += bell(n, float(b['t']), float(b.get('level', 0.5)), float(b.get('f0', 196.0)))
    if beats.get('footsteps'):
        sfx += footsteps(n, beats['footsteps'])

    mix = v + bed + sfx
    # gentle limiter, then normalise to -1 dBFS
    mix = np.tanh(mix * 1.05)
    peak = float(np.abs(mix).max()) or 1.0
    mix = mix * (0.891 / peak)
    st = stereo(mix)
    pcm = np.clip(st * 32767.0, -32768, 32767).astype('<i2')
    with wave.open(a.out, 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes(pcm.tobytes())
    ve_db = 20 * math.log10(np.sqrt((v ** 2).mean()) + 1e-9)
    be_db = 20 * math.log10(np.sqrt((bed ** 2).mean()) + 1e-9)
    print('wrote %s  %.2fs  voice %.1f dB  music %.1f dB  peak -1.0 dBFS'
          % (a.out, total, ve_db, be_db))


if __name__ == '__main__':
    main()
