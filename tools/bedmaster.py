#!/usr/bin/env python3
"""Raise a film's loudness by compressing the music bed, never the voice.

The voice is passed through untouched. The bed is compressed on its own bus (a real bus compressor,
not a gain), which raises its density, and because the bed is what fills the gaps it lifts the
programme's integrated loudness without the words getting louder. Then a static gain into the peak
limiter brings the mix to the target, and the windows are measured: bed-only windows have to sit
about 12 dB under the voice peaks or the music is crowding the words.

  python3 tools/bedmaster.py --voice films/x/voice_mix.wav --music audio/music/escalation.mp3 \
      --out films/x/voice_mix.wav --total 134.84 --src 0 --bed-gain -20 --duck 8 \
      --target -16 --peak -1.0 --compress 4
"""
import argparse, re, subprocess, sys, wave
import numpy as np
sys.path.insert(0, 'tools')
import mix as MX
SR = MX.SR


def write(path, x):
    st = MX.stereo(x)
    pcm = np.clip(st * 32767.0, -32768, 32767).astype('<i2')
    with wave.open(path, 'wb') as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())


def ebur(path):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true',
                        '-f', 'null', '/tmp/_bm_z.mp4'], capture_output=True, text=True).stderr
    s = o[o.index('Summary'):]
    return float(re.search(r'I:\s+([\-\d.]+)', s).group(1)), float(re.search(r'Peak:\s+([\-\d.]+)', s).group(1))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', required=True); ap.add_argument('--music', required=True)
    ap.add_argument('--out', required=True); ap.add_argument('--total', type=float, required=True)
    ap.add_argument('--src', type=float, default=0.0); ap.add_argument('--bed-gain', type=float, default=-20)
    ap.add_argument('--duck', type=float, default=8.0); ap.add_argument('--target', type=float, default=-16.0)
    ap.add_argument('--peak', type=float, default=-1.0); ap.add_argument('--compress', type=float, default=4.0)
    ap.add_argument('--fade-in', type=float, default=2.0); ap.add_argument('--fade-out', type=float, default=2.5)
    a = ap.parse_args()

    n = int(a.total * SR)
    v = MX.read_wav(a.voice)[:n]
    # the bed, compressed on its own bus before it ever meets the voice
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(a.src), '-t', str(a.total), '-i', a.music,
                    '-af', 'acompressor=threshold=0.09:ratio=%.2f:attack=8:release=220:makeup=6,'
                           'alimiter=limit=0.9:attack=5:release=60:level=false' % a.compress,
                    '-ar', str(SR), '-ac', '2', '/tmp/_bm_bed.wav'], check=True)
    bed = MX.read_wav('/tmp/_bm_bed.wav')[:n]
    bed = np.pad(bed, (0, max(0, n - len(bed))))[:n]
    bed = bed * 10 ** (a.bed_gain / 20.0)
    fi, fo = int(a.fade_in * SR), int(a.fade_out * SR)
    bed[:fi] *= np.linspace(0, 1, fi); bed[-fo:] *= np.linspace(1, 0, fo)

    ve, hop = MX.env_of(v); ve = MX.smooth(ve, 15)
    norm = ve / (np.percentile(ve, 90) + 1e-9)
    depth = 1.0 - 10 ** (-a.duck / 20.0)
    duck = MX.smooth(1.0 - depth * np.clip(norm * 3.0, 0, 1), 31)
    bed_d = bed * MX.resample_env(duck, hop, n)
    write('/tmp/_bm_mix.wav', v + bed_d)

    # static gain into the limiter, repeated until the measured output lands on the target
    lim = 10 ** ((a.peak - 0.2) / 20.0)
    G = 0.0
    for i in range(8):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '/tmp/_bm_mix.wav', '-af',
                        'volume=%.2fdB,alimiter=limit=%.3f:attack=1:release=80:level=false' % (G, lim),
                        '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', a.out], check=True)
        I, P = ebur(a.out)
        D = a.target - I
        print('pass %d: gain %+.2f dB -> %.2f LUFS, peak %.2f dBFS (correction %+.2f)' % (i + 1, G, I, P, D))
        if abs(D) < 0.15 and P <= a.peak + 0.05:
            break
        G += D
    I, P = ebur(a.out)

    # windows: where the voice is speaking, and where only the bed is
    m = MX.read_wav(a.out)[:n]
    win = int(0.5 * SR)
    vr = []; br = []; br_peak = -99.0
    for k in range(0, n - win, win):
        vseg = v[k:k + win]; mseg = m[k:k + win]
        vrms = float(np.sqrt(np.mean(vseg ** 2)) + 1e-12)
        mrms = float(np.sqrt(np.mean(mseg ** 2)) + 1e-12)
        if vrms > 0.02:
            vr.append(20 * np.log10(mrms))
        elif vrms < 0.0015:
            br.append(20 * np.log10(mrms)); br_peak = max(br_peak, 20 * np.log10(float(np.max(np.abs(mseg))) + 1e-12))
    vr = np.array(vr) if vr else np.array([-99.0]); br = np.array(br) if br else np.array([-99.0])
    print('integrated %.2f LUFS  true peak %.2f dBTP' % (I, P))
    print('voice windows: %d, mean %.1f dBFS, max %.1f' % (len(vr), float(np.mean(vr)), float(np.max(vr))))
    print('bed-only windows: %d, mean %.1f dBFS, peak %.1f' % (len(br), float(np.mean(br)), br_peak))
    print('bed-only mean is %.1f dB under the voice windows\' mean, %.1f dB under the voice peak'
          % (float(np.mean(vr)) - float(np.mean(br)), float(np.max(vr)) - float(np.mean(br))))
    print('wrote', a.out)


if __name__ == '__main__':
    main()
