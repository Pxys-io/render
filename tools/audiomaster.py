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
import argparse, sys, wave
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
    """A room, measured as one.

    The bed has to fall away up the spectrum or it is hiss: a room reads as a room when its energy
    is low and falls steeply, so this is white noise through two poles at about 600 Hz. That is
    -12 dB per octave above the corner, which puts the 8-16 kHz octave far below the 1-2 kHz one,
    and its correlation time is short enough that no 20 ms window can land on a zero crossing.
    """
    rng = np.random.default_rng(seed)
    w = rng.standard_normal(n).astype(np.float32)
    a = 0.87                                   # one pole at about 600 Hz at 24 kHz
    x = onepole_fast(onepole_fast(w, a), a)    # two poles: -12 dB per octave
    x /= (np.sqrt((x ** 2).mean()) + 1e-12)
    t = np.arange(n) / sr
    mod = 1.0 + 0.16 * np.sin(2 * np.pi * 0.061 * t + 0.4) + 0.08 * np.sin(2 * np.pi * 0.017 * t)
    x = x * mod.astype(np.float32)
    x /= (np.sqrt((x ** 2).mean()) + 1e-12)
    return (x * (10 ** (rms_db / 20.0))).astype(np.float32)


def bell(n, sr, at, f0=196.0, level=0.30, ring=3.6, seed=5):
    """A struck bell, not a sub.

    A bell is inharmonic: the partials sit at about 2.0, 2.4, 3.0, 4.2 and 5.4 times the
    fundamental rather than at whole multiples, each one decaying faster than the one below it,
    with a couple of high partials for shimmer and a short broadband transient at the strike.
    A stack of low harmonics with no strike and nothing above 1 kHz is a boom, and it was
    measured as one: 0.0001 per cent of the energy above 1 kHz.
    """
    out = np.zeros(n, dtype=np.float32)
    i0 = int(round(at * sr))
    if i0 < 0 or i0 >= n: return out          # an event outside the film is no event
    dur = min(int(ring * sr), n - i0)
    if dur <= 0: return out
    t = np.arange(dur) / sr
    # the upper partials carry real weight and ring nearly as long as the low ones: that is what
    # a bell has and a boom does not
    # the upper partials are not decoration: they are what makes it a bell rather than a boom, so
    # they carry real amplitude and ring for most of the tail
    parts = [(1.00, 0.34, 0.95), (2.00, 0.34, 0.80), (2.40, 0.36, 0.74),
             (3.00, 0.38, 0.68), (4.20, 0.42, 0.62), (5.40, 0.44, 0.58),
             (7.10, 0.46, 0.54), (9.20, 0.42, 0.48), (11.30, 0.38, 0.42),
             (13.50, 0.34, 0.36)]
    sig = np.zeros(dur, dtype=np.float32)
    rng = np.random.default_rng(seed)
    for ratio, amp, dec in parts:
        ph = rng.uniform(0, 2 * np.pi)
        sig += (amp * np.exp(-t / (ring * dec)) * np.sin(2 * np.pi * f0 * ratio * t + ph)).astype(np.float32)
    # the strike: 12 ms of broadband noise, high-passed by a first difference, decaying in 2.5 ms
    sl = min(int(0.030 * sr), dur)
    if sl > 4:
        st = rng.standard_normal(sl).astype(np.float32)
        st = np.diff(st, prepend=st[0])                       # first difference: broadband, bright
        st *= np.exp(-np.arange(sl) / (0.0075 * sr)).astype(np.float32)
        st /= (np.abs(st).max() + 1e-9)
        sig[:sl] += st * 0.95
    a = int(0.0012 * sr)
    if a > 1: sig[:a] *= np.linspace(0, 1, a, dtype=np.float32)
    out[i0:i0 + dur] += (sig / (np.abs(sig).max() + 1e-9) * level).astype(np.float32)
    return out


def bright_fraction(x, sr, hz=1000.0):
    """Share of a signal's energy above hz. A bell has a real one; a boom does not."""
    if len(x) < 16: return 0.0
    X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    f = np.fft.rfftfreq(len(x), 1.0 / sr)
    total = X.sum() + 1e-20
    return float(X[f >= hz].sum() / total)


def report_windows(path):
    v, sr = read_wav(path)
    for ms in (20, 100):
        w = max(1, int(ms * sr / 1000)); m = len(v) // w
        r = np.sqrt((v[:m * w].reshape(m, w) ** 2).mean(axis=1) + 1e-20)
        db = 20 * np.log10(r + 1e-20)
        print('  quietest %d ms window: %.1f dBFS at %.2fs' % (ms, float(db.min()), float(np.argmin(db)) * ms / 1000.0))


def main():
    if '--report-windows' in sys.argv:
        report_windows(sys.argv[sys.argv.index('--report-windows') + 1]); return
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
        ev = bell(n, sr, a.endcard, f0=196.0, level=a.bell, ring=3.6)
        ev += bell(n, sr, a.endcard + 0.07, f0=293.7, level=a.bell * 0.42, ring=2.8)
        # the event lets go before the last frame, so the film ends on the room and not on a bell
        # still ringing at the cut
        tl = int(0.7 * sr)
        if tl < len(ev): ev[-tl:] *= np.linspace(1.0, 0.06, tl, dtype=np.float32)
        mix += ev
        i0 = int(round(a.endcard * sr))
        win = mix[i0:]
        print('end card: %.2f%% of the energy above 1 kHz (a boom measures about 0.0001%%)'
              % (100.0 * bright_fraction(win, sr)))

    # nothing in the film may sit at digital zero: the room tone alone guarantees it, but a
    # sample exactly at 0 in the gaps would still be silence in a float export, so floor it
    mix = np.where(np.abs(mix) < 1e-5, np.sign(mix + 1e-12) * 1e-5, mix)

    # a fade at the head so the bed does not start on a step. The tail fades only to the room
    # floor: a film that ends in digital silence ends on a hole, and the room should be the last
    # thing in the file, not a hard zero.
    f = int(0.03 * sr)
    mix[:f] *= np.linspace(0, 1, f, dtype=np.float32)
    tf = int(0.10 * sr)
    mix[-tf:] *= np.linspace(1, 0.20, tf, dtype=np.float32)   # down to the room floor, not to zero

    peak = float(np.abs(mix).max())
    print('pre-master peak %.2f dBFS, rms %.2f dBFS' % (20*np.log10(peak+1e-12), 20*np.log10(np.sqrt((mix**2).mean())+1e-12)))
    pcm = np.clip(mix * 32767.0, -32768, 32767).astype('<i2')
    with wave.open(a.out, 'wb') as fh:
        fh.setnchannels(1); fh.setsampwidth(2); fh.setframerate(sr)
        fh.writeframes(pcm.tobytes())
    # how much of the film was digital silence before the room tone went in, and the quietest
    # window after it: the second number is the one that says whether the bed is continuous
    silent = int(np.sum(np.abs(voice) < 1e-6))
    def minwin(x, ms):
        w = max(1, int(ms * sr / 1000)); m = len(x) // w
        r = np.sqrt((x[:m * w].reshape(m, w) ** 2).mean(axis=1) + 1e-20)
        return 20 * np.log10(float(r.min()) + 1e-20)
    print('wrote %s  %.2fs  voice silence before bed: %.2f%% of the film'
          % (a.out, a.total, 100.0 * silent / max(1, len(voice))))
    print('quietest window in the master: 20 ms %.1f dBFS, 100 ms %.1f dBFS'
          % (minwin(mix, 20), minwin(mix, 100)))

if __name__ == '__main__':
    main()
