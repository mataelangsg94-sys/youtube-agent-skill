#!/usr/bin/env python3
"""Musik latar orisinal (disintesis, bebas hak cipta): suasana "misteri
penasaran" khas video penjelas. Pad lembut + petikan arpeggio + bas + ketukan
halus. Setiap --seed memberi variasi nada dan pola.

  python3 musik.py --durasi 62 -o musik.wav [--seed 3] [--suasana misteri|ceria|tegang]
Butuh numpy.
"""
import argparse
import wave

import numpy as np

SR = 44100
NADA = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def frek(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def selubung(n, serang, lepas):
    e = np.ones(n)
    a = min(n, int(serang * SR))
    r = min(n - a, int(lepas * SR))
    if a:
        e[:a] = np.linspace(0, 1, a)
    if r:
        e[n - r:] = np.linspace(1, 0, r)
    return e


def petik(f, dur, terang=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.35 * terang * np.sin(2 * np.pi * 2 * f * t) + 0.12 * terang * np.sin(2 * np.pi * 3 * f * t + 0.3)
    return s * np.exp(-t * 5.5) * selubung(n, 0.004, 0.05)


def bas(f, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.2 * np.sin(2 * np.pi * 2 * f * t)
    return s * np.exp(-t * 2.2) * selubung(n, 0.01, 0.08)


def pad(freqs, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        for d in (-0.004, 0.0, 0.0045):
            ff = f * (1 + d)
            # gergaji lembut: beberapa harmonik saja
            for h in range(1, 6):
                s += np.sin(2 * np.pi * ff * h * t + h) / (h * 1.4)
    s /= max(1, len(freqs) * 3)
    lfo = 0.85 + 0.15 * np.sin(2 * np.pi * 0.18 * t)
    return s * lfo * selubung(n, dur * 0.35, dur * 0.35)


def ketuk(dur=0.06, seed=0):
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    s = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 70)
    return np.diff(s, prepend=0) * 0.5


def tendang(dur=0.25):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 110 * np.exp(-t * 18) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14)


def buat(durasi, seed=1, suasana="misteri"):
    rng = np.random.default_rng(seed)
    if suasana == "ceria":
        akar = rng.choice(["C", "D", "F", "G"])
        prog = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]  # I vi IV V
        bpm = 104
    elif suasana == "tegang":
        akar = rng.choice(["D", "E", "C#"])
        prog = [[0, 3, 7], [0, 3, 8], [-2, 3, 7], [-1, 2, 7]]
        bpm = 112
    else:
        akar = rng.choice(["A", "D", "E", "C"])
        prog = [[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-5, -1, 2]]  # i VI III VII (minor)
        if rng.random() < 0.5:
            prog = [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-1, 2, 7]]
        bpm = 92
    dasar = 57 + NADA[str(akar)] - (12 if NADA[str(akar)] > 4 else 0)
    ketukan = 60 / bpm
    birama = ketukan * 4
    n = int((durasi + 1.0) * SR)
    L, R = np.zeros(n), np.zeros(n)
    pola = rng.choice([[0, 1, 2, 1, 0, 2, 1, 2], [0, 2, 1, 2, 0, 1, 2, 1], [2, 1, 0, 1, 2, 0, 1, 0]])

    def taruh(sig, t0, gain, pan=0.0):
        i = int(t0 * SR)
        if i >= n:
            return
        s = sig[: n - i] * gain
        L[i:i + len(s)] += s * (1 - pan) * 0.5 * 2 ** 0.5
        R[i:i + len(s)] += s * (1 + pan) * 0.5 * 2 ** 0.5

    t, bar = 0.0, 0
    while t < durasi + 1.0:
        akord = prog[bar % len(prog)]
        nada = [dasar + x for x in akord]
        taruh(pad([frek(m) for m in nada], birama + 0.6), t, 0.20)
        taruh(bas(frek(dasar + akord[0] - 12), ketukan * 2), t, 0.55)
        taruh(bas(frek(dasar + akord[0] - 12), ketukan * 2), t + ketukan * 2, 0.4)
        for k in range(8):
            m = nada[pola[k] % 3] + (12 if (k == 7 and bar % 2) else 0) + 12
            taruh(petik(frek(m), ketukan * 1.5, 0.8), t + k * ketukan / 2, 0.16 if k % 2 == 0 else 0.11, pan=-0.35 if k % 2 else 0.35)
        if bar >= 2:  # ketukan masuk setelah dua birama
            for k in range(4):
                taruh(tendang(), t + k * ketukan, 0.25 if k % 2 == 0 else 0.0)
                taruh(ketuk(seed=bar * 4 + k), t + k * ketukan + ketukan / 2, 0.08)
        t += birama
        bar += 1
    mix = np.stack([L, R], axis=1)
    mix /= max(1e-6, np.abs(mix).max()) / 0.7
    m = int(durasi * SR)
    mix = mix[: m]
    fade_in, fade_out = int(0.8 * SR), int(2.0 * SR)
    mix[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
    mix[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None]
    return mix


def tulis(path, mix):
    data = (np.clip(mix, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--durasi", type=float, required=True)
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--suasana", default="misteri", choices=["misteri", "ceria", "tegang"])
    ap.add_argument("-o", "--out", default="musik.wav")
    a = ap.parse_args()
    tulis(a.out, buat(a.durasi, a.seed, a.suasana))
    print(f"{a.out}: {a.durasi:.1f} dtk, suasana {a.suasana}")
