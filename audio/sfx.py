"""Original sound effects, synthesized in code (no samples, no license limits).
Used by audio/build_audio.py. Writes 44.1 kHz stereo 16-bit WAV files."""
import math, random, struct, wave

SR = 44100


def _write(path, samples):
    # samples: list of floats in [-1, 1] (mono) -> stereo
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        buf = bytearray()
        for s in samples:
            v = int(max(-1.0, min(1.0, s)) * 32000)
            buf += struct.pack('<hh', v, v)
        w.writeframes(bytes(buf))


def bell(path, dur=1.4, f=1180.0):
    """Classic bus bell: two bright strikes."""
    out = []
    for i in range(int(dur * SR)):
        t = i / SR; s = 0.0
        for st, a in ((0.0, 1.0), (0.17, 0.8)):
            tt = t - st
            if tt >= 0:
                s += a * (0.5 * math.sin(2 * math.pi * f * tt) + 0.25 * math.sin(2 * math.pi * f * 2.76 * tt)
                          + 0.18 * math.sin(2 * math.pi * f * 4.1 * tt)) * math.exp(-tt * 5.0)
        out.append(s * 0.7)
    _write(path, out)


def rumble(path, dur=2.0, f0=48.0, seed=31, mod=7.0):
    """Diesel engine rumble: low tones with a slow pulse."""
    rnd = random.Random(seed); out = []; ph = 0.0; ph2 = 0.0; lp = 0.0
    for i in range(int(dur * SR)):
        t = i / SR
        f = f0 * (1 + 0.10 * math.sin(2 * math.pi * mod * 0.5 * t) + 0.25 * math.exp(-t * 8))
        ph += 2 * math.pi * f / SR; ph2 += 2 * math.pi * f * 2.0 / SR
        n = rnd.random() * 2 - 1; lp += 0.08 * (n - lp)
        s = 0.55 * math.sin(ph) + 0.30 * math.sin(ph2) + 0.5 * lp
        s *= min(1.0, t / 0.15) * min(1.0, (dur - t) / 0.25)
        s *= 0.65 + 0.35 * math.sin(2 * math.pi * mod * t)
        out.append(s * 0.55)
    _write(path, out)


def hiss(path, dur=0.9, seed=41):
    """Air brake release: a sharp puff of air."""
    rnd = random.Random(seed); out = []; hp = 0.0
    for i in range(int(dur * SR)):
        t = i / SR
        n = rnd.random() * 2 - 1
        hp = n - 0.7 * hp
        s = hp * math.exp(-t * 5.5) * min(1.0, t / 0.01)
        out.append(s * 0.45)
    _write(path, out)


def whoosh(path, dur=0.7, seed=51):
    """Soft sweep for scene changes."""
    rnd = random.Random(seed); out = []; lp = 0.0; lp2 = 0.0
    for i in range(int(dur * SR)):
        t = i / SR; k = t / dur
        n = rnd.random() * 2 - 1
        cut = 0.02 + 0.35 * math.sin(math.pi * k)
        lp += cut * (n - lp); lp2 += cut * 0.5 * (lp - lp2)
        out.append((lp - lp2 * 0.4) * math.sin(math.pi * k) * 0.6)
    _write(path, out)


def pop(path, dur=0.22, f=180.0):
    """Short soft click for reveal moments."""
    out = []
    for i in range(int(dur * SR)):
        t = i / SR
        s = math.sin(2 * math.pi * (f + 240 * math.exp(-t * 40)) * t) * math.exp(-t * 22) * min(1.0, t / 0.004)
        out.append(s * 0.6)
    _write(path, out)


def gear(path, dur=1.2, f0=620.0):
    """Gearbox whine: a rising tone with a fast tremolo."""
    out = []
    for i in range(int(dur * SR)):
        t = i / SR; k = t / dur
        f = f0 * (1 + 0.35 * k)
        s = 0.35 * math.sin(2 * math.pi * f * t) + 0.18 * math.sin(2 * math.pi * f * 1.5 * t) + 0.12 * math.sin(2 * math.pi * f * 2.02 * t)
        s *= min(1.0, t / 0.08) * min(1.0, (dur - t) / 0.2) * (0.7 + 0.3 * math.sin(2 * math.pi * 11 * t))
        out.append(s * 0.5)
    _write(path, out)


def chime(path, dur=1.6):
    """Four rising notes for the title card."""
    out = []; notes = [(0.0, 523.25), (0.14, 659.25), (0.28, 783.99), (0.42, 1046.5)]
    for i in range(int(dur * SR)):
        t = i / SR; s = 0.0
        for st, f in notes:
            tt = t - st
            if tt >= 0:
                s += 0.28 * math.sin(2 * math.pi * f * tt) * math.exp(-tt * 3.5) + 0.08 * math.sin(2 * math.pi * f * 2 * tt) * math.exp(-tt * 7)
        out.append(s * min(1.0, t / 0.005))
    _write(path, out)
