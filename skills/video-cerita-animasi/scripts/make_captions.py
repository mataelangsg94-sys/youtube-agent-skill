#!/usr/bin/env python3
"""Subtitle karaoke (.ass) bergaya video referensi.

Ukuran diukur dari video referensi (576x1024, dikali 1,875 ke 1080x1920):
  HURUF KAPITAL, Montserrat ExtraBold dengan tinggi huruf kapital ±41 px
  (Fontsize ASS 94), isi putih, garis tepi hitam ±5 px + bayangan, kata
  yang sedang diucapkan kuning #F4CD14, maksimal 3 kata per tampilan (putus
  juga di tanda baca), dibungkus jadi 2 baris bila lebih dari ±74% lebar
  layar. Baris bawah berpusat di 69% tinggi layar, baris atas 66 px di atasnya.

Pakai:
  python3 make_captions.py --words kata.json -o captions.ass
  python3 make_captions.py --text naskah.txt --duration 58.2 -o captions.ass
Tempel:  ffmpeg -i video.mp4 -vf "ass=captions.ass:fontsdir=<skill>/assets/fonts" ...
"""
import argparse
import json
import os
import re

W, H = 1080, 1920
KUNING = "&H14CDF4&"   # #F4CD14 dalam urutan BGR milik ASS
PUTIH = "&HFFFFFF&"
FONT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "fonts", "Montserrat-ExtraBold.ttf")
FONT_NAME = "Montserrat ExtraBold"

_font = None
# Dikalibrasi dari hasil render libass: Fontsize 94 = em 60 px (tinggi kapital
# ±42 px). Huruf referensi sedikit lebih ramping, jadi ScaleX 92.
RASIO_EM = 0.64
SKALA_X = 0.92


def lebar_teks(s, size):
    """Lebar teks dalam piksel (pakai Pillow bila ada, kalau tidak perkiraan)."""
    global _font
    try:
        from PIL import ImageFont
        em = max(1, round(size * RASIO_EM))
        if _font is None or _font.size != em:
            _font = ImageFont.truetype(FONT_FILE, em)
        return _font.getlength(s) * SKALA_X
    except Exception:
        return len(s) * size * RASIO_EM * 0.72 * SKALA_X


def suku_kata(word):
    w = word.lower()
    if re.search(r"\d", w):
        return 2 + len(re.sub(r"\D", "", w)) // 2
    w = re.sub(r"[^a-zàâéèêëîïôûü]", "", w)
    w = re.sub(r"(ai|au|oi|ei)", "a", w)
    return max(1, len(re.findall(r"[aiueoéè]+", w)))


def jeda_setelah(word):
    if re.search(r"[.!?…]$", word):
        return 3.0
    if re.search(r"[,;:—–-]$", word):
        return 1.4
    return 0.0


def perkiraan(text, duration, start=0.1):
    """Waktu per kata dari jumlah suku kata (tanpa info audio)."""
    words = text.split()
    bobot = [suku_kata(w) for w in words]
    jeda = [jeda_setelah(w) for w in words]
    total = sum(bobot) + sum(jeda[:-1])
    unit = (duration - start) / max(total, 1)
    t, out = start, []
    for w, k, p in zip(words, bobot, jeda):
        out.append({"word": w, "start": t, "end": t + k * unit})
        t += (k + p) * unit
    return out


def potong(words, ukuran=3):
    chunks, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= ukuran or re.search(r"[.!?,;:…]$", w["word"]):
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)
    return chunks


def bungkus(kata, size, maks):
    """Bagi kata (huruf kapital) jadi 1 atau 2 baris yang seimbang."""
    if lebar_teks(" ".join(kata), size) <= maks or len(kata) == 1:
        return [kata]
    terbaik, skor = None, None
    for i in range(1, len(kata)):
        a, b = " ".join(kata[:i]), " ".join(kata[i:])
        s = max(lebar_teks(a, size), lebar_teks(b, size))
        if skor is None or s < skor:
            terbaik, skor = [kata[:i], kata[i:]], s
    return terbaik


def ts(t):
    t = max(0.0, t)
    return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def bersih(w):
    return w.upper().replace("{", "").replace("}", "").replace("\\", "")


def buat_ass(words, size=94, ypos=0.69, maks_lebar=0.74, font=FONT_NAME):
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{font},{size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H55000000,0,0,0,0,{round(SKALA_X * 100)},100,1,0,1,5.5,3.5,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    baris_ass = []
    chunks = potong(words)
    maks = W * maks_lebar
    for ci, ch in enumerate(chunks):
        nxt = chunks[ci + 1][0]["start"] if ci + 1 < len(chunks) else ch[-1]["end"] + 0.5
        teks = [bersih(w["word"]) for w in ch]
        lines = bungkus(teks, size, maks)
        jarak = round(size * 0.70)          # jarak antarbaris seperti referensi (66 px)
        y_bawah = int(H * ypos)
        ys = [y_bawah] if len(lines) == 1 else [y_bawah - jarak, y_bawah]
        for i, w in enumerate(ch):
            mulai = w["start"]
            akhir = ch[i + 1]["start"] if i + 1 < len(ch) else nxt
            if akhir - mulai < 0.04:
                continue
            k = 0
            for line, y in zip(lines, ys):
                seg = []
                for kata in line:
                    seg.append(f"{{\\c{KUNING if k == i else PUTIH}}}{kata}")
                    k += 1
                text = f"{{\\an5\\pos({W // 2},{y})}}" + " ".join(seg)
                baris_ass.append(f"Dialogue: 0,{ts(mulai)},{ts(akhir)},Cap,,0,0,0,,{text}")
    return head + "\n".join(baris_ass) + "\n"


def muat_kata(path):
    """Terima beberapa format waktu per kata (lihat references/teknik.md)."""
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    if isinstance(d, dict):
        if "words" in d:
            d = d["words"]
        elif "segments" in d:
            d = [w for s in d["segments"] for w in s.get("words", [])]
        elif "alignment" in d:  # ElevenLabs TTS with-timestamps (per huruf)
            d = dari_huruf(d["alignment"])
    out = []
    for w in d:
        if w.get("type") not in (None, "word"):
            continue
        teks = (w.get("word") or w.get("text") or "").strip()
        if not teks:
            continue
        mulai = float(w.get("start", w.get("start_time", 0)))
        akhir = float(w.get("end", w.get("end_time", mulai + 0.2)))
        out.append({"word": teks, "start": mulai, "end": akhir})
    return out


def dari_huruf(al):
    chars = al.get("characters", [])
    st = al.get("character_start_times_seconds", [])
    en = al.get("character_end_times_seconds", [])
    out, cur, s0, e0 = [], "", None, None
    for c, s, e in zip(chars, st, en):
        if c.isspace():
            if cur:
                out.append({"word": cur, "start": s0, "end": e0})
            cur, s0 = "", None
            continue
        if s0 is None:
            s0 = s
        cur += c
        e0 = e
    if cur:
        out.append({"word": cur, "start": s0, "end": e0})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--words", help="JSON waktu per kata")
    ap.add_argument("--text", help="file naskah (teks biasa)")
    ap.add_argument("--duration", type=float, help="durasi audio narasi, detik")
    ap.add_argument("--start", type=float, default=0.1)
    ap.add_argument("--size", type=int, default=94)
    ap.add_argument("--ypos", type=float, default=0.69)
    ap.add_argument("-o", "--out", default="captions.ass")
    a = ap.parse_args()
    if a.words:
        words = muat_kata(a.words)
    elif a.text and a.duration:
        with open(a.text, encoding="utf-8") as f:
            words = perkiraan(f.read(), a.duration, a.start)
    else:
        ap.error("beri --words, atau --text bersama --duration")
    with open(a.out, "w", encoding="utf-8") as f:
        f.write(buat_ass(words, a.size, a.ypos))
    print(f"{a.out}: {len(words)} kata")


if __name__ == "__main__":
    main()
