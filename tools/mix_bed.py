#!/usr/bin/env python3
"""Put a music bed under a film's narration and master the result.

The bed is placed against film time from a source offset, faded at both ends, and ducked from the
narration's own envelope, so the words keep the gaps they need. The chain after the mix is the
film's own: a static gain into a peak limiter, no loudnorm (loudnorm pulls the material down just
before a transient, the fault master_audio.sh exists to avoid).

Usage:
  python3 tools/mix_bed.py --voice films/the-rule/voice_mix.wav --music audio/music/escalation.mp3 \
      --out films/the-rule/mix_master.wav --total 96 --src 24 --bed-gain -1.5 --duck 8 \
      --gain 6.0 --limit 0.80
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
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes(pcm.tobytes())


def vol(path, ss, t):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-ss', str(ss), '-t', str(t), '-i', path,
                        '-af', 'volumedetect', '-f', 'null', '/tmp/_mb_z.mp4'],
                       capture_output=True, text=True).stderr
    return (float(re.search(r'mean_volume: ([\-\d.]+)', o).group(1)),
            float(re.search(r'max_volume: ([\-\d.]+)', o).group(1)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', required=True)
    ap.add_argument('--music', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--total', type=float, required=True)
    ap.add_argument('--src', type=float, default=0.0, help='seconds into the music to start')
    ap.add_argument('--bed-gain', type=float, default=-1.5)
    ap.add_argument('--duck', type=float, default=8.0, help='dB the bed drops under a spoken line')
    ap.add_argument('--gain', type=float, default=6.0, help='static gain into the limiter')
    ap.add_argument('--limit', type=float, default=0.80)
    ap.add_argument('--fade-in', type=float, default=2.0)
    ap.add_argument('--fade-out', type=float, default=2.5)
    a = ap.parse_args()

    n = int(a.total * SR)
    v = MX.read_wav(a.voice)[:n]
    music = MX.read_mp3(a.music)
    j0 = int(a.src * SR)
    bed = music[j0:j0 + n].copy()
    bed = np.pad(bed, (0, n - len(bed)))
    bed = bed * 10 ** (a.bed_gain / 20.0)
    fi, fo = int(a.fade_in * SR), int(a.fade_out * SR)
    bed[:fi] *= np.linspace(0, 1, fi)
    bed[-fo:] *= np.linspace(1, 0, fo)

    ve, hop = MX.env_of(v)
    ve = MX.smooth(ve, 15)
    norm = ve / (np.percentile(ve, 90) + 1e-9)
    depth = 1.0 - 10 ** (-a.duck / 20.0)
    duck = MX.smooth(1.0 - depth * np.clip(norm * 3.0, 0, 1), 31)
    bed = bed * MX.resample_env(duck, hop, n)

    write('/tmp/_mb_mix.wav', v + bed)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '/tmp/_mb_mix.wav', '-af',
                    'volume=%.2fdB,alimiter=limit=%.3f:attack=5:release=80:level=false' % (a.gain, a.limit),
                    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', a.out], check=True)
    print('wrote %s  bed %+.1f dB  duck %.0f dB  gain %+.1f dB  limit %.2f'
          % (a.out, a.bed_gain, a.duck, a.gain, a.limit))
    out = subprocess.run(['ffmpeg', '-hide_banner', '-i', a.out, '-af', 'ebur128=peak=true',
                          '-f', 'null', '/tmp/_mb_z2.mp4'], capture_output=True, text=True).stderr
    s = out[out.index('Summary'):]
    print('  %s LUFS  peak %s dBFS' % (re.search(r'I:\s+([\-\d.]+)', s).group(1),
                                       re.search(r'Peak:\s+([\-\d.]+)', s).group(1)))


if __name__ == '__main__':
    main()
