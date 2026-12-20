#!/usr/bin/env python3
"""Place a film's room tone and its end-card bell, and master to the delivery target.

The room and the bell are recorded assets, not synthesis: a real interior loop for the bed and a
struck bell for the card. This module's only job is to place them - loop the room under the gaps
where a gap actually needs filling, duck it under speech, put the bell on the end card, let the
film fade into the room, and report the spectrum it produced.

  python3 tools/audiomaster.py --voice films/the-quiet-hour/voice_lines.wav \
      --room films/the-quiet-hour/audio/room_quiet_hour_20s_loop.wav \
      --bell films/the-quiet-hour/audio/bell_quiet_hour_5s.wav \
      --out /tmp/raw.wav --total 174.19 --endcard 170.20
"""
import argparse, subprocess, sys, wave
import numpy as np

SR = 48000

def load(path, ch=2):
    """Decode anything ffmpeg reads into float32 at 48 kHz."""
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ar', str(SR), '-ac', str(ch),
                        '-f', 'f32le', '-'], capture_output=True)
    if p.returncode != 0:
        raise SystemExit('audiomaster: cannot decode %s: %s' % (path, p.stderr.decode()[:300]))
    x = np.frombuffer(p.stdout, dtype='<f4').astype(np.float32)
    return x.reshape(-1, ch)

def rms_db(x):
    return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)

def env_db(x, hop=0.02):
    """Mono envelope in dBFS, one value per hop."""
    m = x.mean(axis=1)
    h = int(hop * SR); n = len(m) // h
    e = np.sqrt((m[:n * h].reshape(n, h) ** 2).mean(axis=1) + 1e-20)
    return 20 * np.log10(e + 1e-20), hop

def ramp(n, a, b, sec):
    """A gain curve that starts at a, ends at b, ramps over sec, constant elsewhere."""
    g = np.full(n, a, dtype=np.float32)
    k = min(n, int(sec * SR))
    g[-k:] = np.linspace(a, b, k, dtype=np.float32)
    return g

def smooth_gate(env, hop, n, floor_db=-46.0, duck=0.62, ramp_sec=0.12):
    """1.0 where the voice is silent, duck where it is not, with ramps rather than steps."""
    g = np.where(env < floor_db, 1.0, duck).astype(np.float32)
    k = max(1, int(ramp_sec / hop))
    ker = np.hanning(k * 2 + 1); ker /= ker.sum()
    g = np.convolve(g, ker, mode='same')
    idx = np.clip((np.arange(n) / SR / hop).astype(int), 0, len(g) - 1)
    return g[idx]

def loop_to(x, n):
    """Tile a loop asset to length n. The asset is built to loop - its seam step is smaller than a
    typical sample-to-sample step - so tiling it is exact and a crossfade would only invent a dip
    where the recording has none."""
    reps = int(np.ceil(n / len(x)))
    return np.tile(x, (reps, 1))[:n]


def bright_fraction(x, hz=1000.0):
    """Share of a signal's energy above hz, measured the way the delivery notes ask for it."""
    m = x.mean(axis=1) if x.ndim > 1 else x
    if len(m) < 16: return 0.0
    X = np.abs(np.fft.rfft(m * np.hanning(len(m)))) ** 2
    f = np.fft.rfftfreq(len(m), 1.0 / SR)
    return float(X[f >= hz].sum() / (X.sum() + 1e-20))

def minwin(x, ms):
    m = x.mean(axis=1)
    w = max(1, int(ms * SR / 1000)); k = len(m) // w
    r = np.sqrt((m[:k * w].reshape(k, w) ** 2).mean(axis=1) + 1e-20)
    return 20 * np.log10(float(r.min()) + 1e-20), float(np.argmin(r)) * ms / 1000.0

def main():
    if '--report-windows' in sys.argv:
        x = load(sys.argv[sys.argv.index('--report-windows') + 1])
        for ms in (20, 100):
            d, at = minwin(x, ms)
            print('  quietest %d ms window: %.1f dBFS at %.2fs' % (ms, d, at))
        return
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--total', type=float, required=True)
    ap.add_argument('--room', required=True)
    ap.add_argument('--bell', required=True)
    ap.add_argument('--endcard', type=float, required=True)
    ap.add_argument('--room-gain', type=float, default=1.0)
    ap.add_argument('--bell-gain', type=float, default=0.45)
    ap.add_argument('--extra', type=float, default=0.5,
                    help='seconds of room built past the last picture frame, so -shortest cuts on '
                         'the picture and the file still ends on the room')
    a = ap.parse_args()

    if not (a.total and a.total > 1.0):
        raise SystemExit('audiomaster: --total must be the film length in seconds, got %r' % (a.total,))
    voice = load(a.voice)
    voiced = len(voice) / float(SR)
    if a.total < voiced - 0.5 or a.total > voiced + 30.0:
        raise SystemExit('audiomaster: --total %.2fs against a %.2fs voice track; refusing' % (a.total, voiced))
    n = int(a.total * SR)

    v = np.zeros((n, 2), dtype=np.float32)
    m = min(len(voice), n); v[:m] = voice[:m]

    room = loop_to(load(a.room), n)
    env, hop = env_db(v)
    gate = smooth_gate(env, hop, n)
    bed = room * gate[:, None] * a.room_gain

    bell = load(a.bell)
    ev = np.zeros((n, 2), dtype=np.float32)
    i0 = int(round(a.endcard * SR))
    if 0 <= i0 < n:
        take = min(len(bell), n - i0)
        ev[i0:i0 + take] = bell[:take] * a.bell_gain
    # the film ends on the room: the bell lets go over its last second and the bed settles to the
    # floor rather than to digital zero
    # the bell lets go before the last picture frame, so the delivered file's final hundred
    # milliseconds are the room and nothing else
    extra = int(min(a.extra, a.total / 2) * SR)
    stop = max(int(1.2 * SR), n - extra)
    ev_end = stop - int(0.15 * SR)          # gone a beat before the picture stops
    ev_g = np.ones(n, dtype=np.float32)
    ev_g[ev_end - int(1.2 * SR):ev_end] = np.linspace(1.0, 0.0, int(1.2 * SR), dtype=np.float32)
    ev_g[ev_end:] = 0.0
    ev *= ev_g[:, None]
    # the film fades into the room and then simply stops while the room is still there: the bed
    # crossfades to a held -55 dBFS over the last 1.2 s and never reaches zero
    k = min(n, int(1.2 * SR))
    target = 10 ** ((-55.0 - rms_db(bed)) / 20.0)
    g = np.ones(n, dtype=np.float32)
    stop = max(k, n - extra)
    g[stop - k:stop] = np.linspace(1.0, target, k, dtype=np.float32)
    g[stop:] = target
    bed *= g[:, None]

    mix = v + bed + ev
    pcm = np.clip(mix * 32767.0, -32768, 32767).astype('<i2')
    with wave.open(a.out, 'wb') as fh:
        fh.setnchannels(2); fh.setsampwidth(2); fh.setframerate(SR)
        fh.writeframes(pcm.tobytes())

    silent = float(np.mean(np.abs(v).max(axis=1) < 1e-6))
    print('wrote %s  %.2fs  voice silence before the bed: %.2f%% of the film' % (a.out, a.total, 100 * silent))
    print('room placed: rms %.1f dBFS over the film, %.1f dBFS in the gaps'
          % (rms_db(bed), rms_db(bed[gate > 0.9]) if (gate > 0.9).any() else float('nan')))
    # the strike window and the whole card are different questions: the asset's tail is dark by
    # design, so the share above 1 kHz over the full card says nothing about the strike
    print('bell strike (first 0.5 s): %.2f%% of its energy above 1 kHz; whole card (%.1f s): %.2f%%'
          % (100 * bright_fraction(ev[i0:i0 + int(0.5 * SR)]),
             3.5, 100 * bright_fraction(ev[i0:i0 + int(3.5 * SR)])))
    for ms in (20, 100):
        d, at = minwin(mix, ms)
        print('quietest %d ms window in the master: %.1f dBFS at %.2fs' % (ms, d, at))
    d, at = minwin(mix[-int(0.1 * SR):], 20)
    print('last 100 ms: %.1f dBFS' % rms_db(mix[-int(0.1 * SR):]))

if __name__ == '__main__':
    main()
