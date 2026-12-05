#!/usr/bin/env python3
"""Satu perintah dari proyek.json sampai video jadi (1080x1920, 30 fps).

  python3 buat_video.py proyek/proyek.json --pratinjau        # gambar diam tiap adegan (cepat)
  python3 buat_video.py proyek/proyek.json                    # video lengkap
  python3 buat_video.py proyek/proyek.json --suara narasi.mp3 # pakai rekaman/ElevenLabs
  python3 buat_video.py proyek/proyek.json --suara audio/     # satu file per adegan: 01.mp3, 02.mp3, ...

Suara (urutan bawaan): --suara bila diberi -> edge-tts (gratis, perlu internet)
-> berhenti dengan pesan. "--tts espeak" hanya untuk uji (suara robot),
"--tts tanpa" membuat video tanpa narasi (subtitle tetap ada).

Hasil: <folder proyek>/hasil.mp4, plus kerja/cek.jpg (8 frame untuk diperiksa).
Adegan yang tidak berubah tidak dirender ulang (cache di kerja/klip/).
"""
import argparse
import asyncio
import difflib
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(HERE)
FONTS = os.path.join(SKILL, "assets", "fonts")
sys.path.insert(0, HERE)
import make_captions as cap  # noqa: E402

FPS = 30


def run(cmd, **kw):
    r = subprocess.run(cmd, **kw)
    if r.returncode != 0:
        raise SystemExit(f"GAGAL: {' '.join(map(str, cmd[:6]))} ... (kode {r.returncode})")
    return r


def durasi_media(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True).stdout.strip()
    return float(out)


def norm(w):
    return re.sub(r"[^0-9a-zà-ÿ]", "", w.lower())


# ----------------------------------------------------------------- suara
def tts_edge(teks, out, suara, kecepatan):
    import edge_tts

    async def go():
        try:
            c = edge_tts.Communicate(teks, suara, rate=kecepatan, boundary="WordBoundary")
        except TypeError:
            c = edge_tts.Communicate(teks, suara, rate=kecepatan)
        words = []
        with open(out, "wb") as f:
            async for ch in c.stream():
                if ch["type"] == "audio":
                    f.write(ch["data"])
                elif ch["type"] == "WordBoundary":
                    s = ch["offset"] / 1e7
                    words.append({"word": ch["text"], "start": s, "end": s + ch["duration"] / 1e7})
        return words

    return asyncio.run(go())


def tts_espeak(teks, out):
    exe = shutil.which("espeak-ng") or shutil.which("espeak")
    if not exe:
        raise SystemExit("espeak-ng tidak terpasang")
    run([exe, "-v", "id", "-s", "170", "-w", out, teks], capture_output=True)
    return None


def cari_jeda(path, db=-34, minimal=0.14):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", f"silencedetect=n={db}dB:d={minimal}", "-f", "null", "-"],
                       capture_output=True, text=True)
    s = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    e = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    if len(e) < len(s):
        e.append(durasi_media(path))
    return list(zip(s, e))


def sebar(words, t0, t1):
    """Bagi kata dalam [t0, t1] menurut suku kata dan tanda baca."""
    bobot = [cap.suku_kata(w) for w in words]
    jeda = [cap.jeda_setelah(w) * 0.8 for w in words[:-1]] + [0]
    total = sum(bobot) + sum(jeda)
    unit = max(t1 - t0, 0.05) / max(total, 1)
    t, out = t0, []
    for w, k, p in zip(words, bobot, jeda):
        out.append({"word": w, "start": t, "end": t + k * unit})
        t += (k + p) * unit
    return out


def selaras_dengan_jeda(words, path):
    """Tanpa waktu per kata: perkirakan, lalu kunci tiap tanda baca ke jeda
    yang terdeteksi di audio supaya subtitle tidak melenceng."""
    dur = durasi_media(path)
    jeda = cari_jeda(path)
    mulai, akhir = 0.05, dur
    if jeda and jeda[0][0] < 0.05:
        mulai = jeda[0][1]
    if jeda and jeda[-1][1] >= dur - 0.05:
        akhir = jeda[-1][0]
    dalam = [(s, e) for s, e in jeda if s > mulai + 0.1 and e < akhir - 0.05]
    batas = [k for k, w in enumerate(words[:-1]) if cap.jeda_setelah(w) > 0]
    seg, a, ta = [], 0, mulai
    for s, e in dalam:
        sisa = sebar(words[a:], ta, akhir)
        terbaik, skor = None, None
        for k in batas:
            if k < a or k >= len(words) - 1:
                continue
            perk = sisa[k - a]["end"]
            bonus = 0.35 if re.search(r"[.!?…]$", words[k]) else 0.15
            sk = abs(perk - (s + e) / 2) - bonus
            if abs(perk - (s + e) / 2) < 1.6 and (skor is None or sk < skor):
                terbaik, skor = k, sk
        if terbaik is None:
            continue
        seg.append((a, terbaik, ta, s))
        a, ta = terbaik + 1, e
    seg.append((a, len(words) - 1, ta, akhir))
    out = []
    for i0, i1, t0, t1 in seg:
        if i1 >= i0:
            out += sebar(words[i0:i1 + 1], t0, t1)
    return out


def selaras_dengan_kata(words, waktu):
    """Petakan kata naskah ke waktu per kata (dari TTS/transkripsi)."""
    a = [norm(w) for w in words]
    b = [norm(w["word"]) for w in waktu]
    hasil = [None] * len(words)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            w = waktu[blk.b + k]
            hasil[blk.a + k] = (w["start"], w["end"])
    # isi yang tidak cocok dengan interpolasi
    i = 0
    while i < len(words):
        if hasil[i] is not None:
            i += 1
            continue
        j = i
        while j < len(words) and hasil[j] is None:
            j += 1
        t0 = hasil[i - 1][1] if i > 0 else (waktu[0]["start"] if waktu else 0.05)
        t1 = hasil[j][0] if j < len(words) else (waktu[-1]["end"] if waktu else t0 + 0.4 * (j - i))
        for x in sebar(words[i:j], t0, max(t1, t0 + 0.1 * (j - i))):
            hasil[i] = (x["start"], x["end"])
            i += 1
    return [{"word": w, "start": s, "end": e} for w, (s, e) in zip(words, hasil)]


# ----------------------------------------------------------------- render
_VERSI_RENDER = None


def versi_render():
    """Sidik jari kode renderer: klip lama tidak dipakai lagi bila skill diperbarui."""
    global _VERSI_RENDER
    if _VERSI_RENDER is None:
        h = hashlib.sha1()
        d = os.path.join(HERE, "render3d")
        for f in sorted(os.listdir(d)):
            if f.endswith((".js", ".html")) and f != "three.module.min.js":
                h.update(open(os.path.join(d, f), "rb").read())
        _VERSI_RENDER = h.hexdigest()[:10]
    return _VERSI_RENDER


def hash_adegan(spec, durasi, render):
    h = hashlib.sha1(json.dumps([spec, round(durasi, 4), render, versi_render()], sort_keys=True).encode()).hexdigest()
    return h[:16]


def render_klip(proyek_path, proyek, frames, kerja, opsi):
    klip = os.path.join(kerja, "klip")
    os.makedirs(klip, exist_ok=True)
    render = {"w": opsi.lebar, "h": opsi.tinggi, "aa": 0 if opsi.cepat else 1, "bayang": "biasa" if opsi.cepat else "halus", "maskot": proyek.get("maskot")}
    perlu = []
    for i, (spec, n) in enumerate(zip(proyek["adegan"], frames)):
        nomor = f"{i + 1:02d}"
        h = hash_adegan(spec, n / FPS, render)
        cache = os.path.join(klip, nomor + ".json")
        mp4 = os.path.join(klip, nomor + ".mp4")
        if os.path.exists(mp4) and os.path.exists(cache) and json.load(open(cache)).get("hash") == h and not opsi.render_ulang:
            continue
        perlu.append(i + 1)
        json.dump({"hash": h}, open(cache + ".baru", "w"))
    if perlu:
        timing = os.path.join(kerja, "timing.json")
        json.dump([{"durasi": n / FPS} for n in frames], open(timing, "w"))
        print(f"render {len(perlu)} adegan: {perlu}")
        cmd = ["node", os.path.join(HERE, "render_adegan.js"), "--proyek", proyek_path, "--timing", timing, "--keluar", klip,
               "--adegan", ",".join(map(str, perlu)), "--paralel", str(opsi.paralel), "--lebar", str(opsi.lebar), "--tinggi", str(opsi.tinggi),
               "--aa", str(render["aa"]), "--bayang", render["bayang"]]
        r = subprocess.run(cmd)
        for i in perlu:
            c = os.path.join(klip, f"{i:02d}.json")
            if os.path.exists(os.path.join(klip, f"{i:02d}.mp4")) and os.path.exists(c + ".baru"):
                os.replace(c + ".baru", c)
        if r.returncode != 0:
            raise SystemExit("render gagal pada sebagian adegan (lihat pesan di atas)")
    else:
        print("semua klip sudah ada di cache")
    daftar = os.path.join(kerja, "daftar.txt")
    with open(daftar, "w") as f:
        for i in range(len(frames)):
            f.write(f"file '{os.path.abspath(os.path.join(klip, f'{i + 1:02d}.mp4'))}'\n")
    gabung = os.path.join(kerja, "gabung.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", daftar, "-c", "copy", gabung])
    return gabung


def lembar_kontak(files, d, out, kol=8):
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        print("Pillow tidak ada: lihat gambar satu per satu di", d)
        return
    w, h = 216, 384
    baris = (len(files) + kol - 1) // kol
    lembar = Image.new("RGB", (w * min(kol, len(files)), h * baris), "black")
    try:
        font = ImageFont.truetype(os.path.join(FONTS, "Montserrat-ExtraBold.ttf"), 24)
    except Exception:
        font = ImageFont.load_default()
    for i, f in enumerate(files):
        im = Image.open(os.path.join(d, f)).convert("RGB").resize((w, h))
        dr = ImageDraw.Draw(im)
        dr.text((8, 6), f[:-4].replace("_", " · "), font=font, fill="white", stroke_width=3, stroke_fill="black")
        lembar.paste(im, ((i % kol) * w, (i // kol) * h))
    lembar.save(out, quality=88)


# ----------------------------------------------------------------- utama
def main():
    ap = argparse.ArgumentParser(description="proyek.json -> video Shorts bergaya cerita animasi 3D")
    ap.add_argument("proyek")
    ap.add_argument("--pratinjau", action="store_true", help="hanya gambar diam tiap adegan -> pratinjau.jpg")
    ap.add_argument("--adegan", help="dengan --pratinjau: hanya adegan ini, mis. 2,4-5")
    ap.add_argument("--suara", help="file narasi utuh, atau folder berisi 01.mp3, 02.mp3, ... per adegan")
    ap.add_argument("--kata", help="JSON waktu per kata untuk --suara file utuh (opsional)")
    ap.add_argument("--tts", choices=["edge", "espeak", "tanpa"], help="pembuat suara bila --suara tidak diberi")
    ap.add_argument("--suara-tts", help="nama suara edge-tts (bawaan id-ID-ArdiNeural)")
    ap.add_argument("--kecepatan", help="kecepatan edge-tts, mis. +12%%")
    ap.add_argument("--musik", help="auto | tanpa | path file musik")
    ap.add_argument("--volume-musik", type=float)
    ap.add_argument("--keluar", help="file hasil (bawaan: <folder proyek>/hasil.mp4)")
    ap.add_argument("--paralel", type=int, default=min(4, os.cpu_count() or 2))
    ap.add_argument("--lebar", type=int, default=576, help="lebar render 3D (lalu diperbesar ke 1080)")
    ap.add_argument("--tinggi", type=int, default=1024)
    ap.add_argument("--cepat", action="store_true", help="render draf lebih cepat (tanpa antialias, bayangan biasa)")
    ap.add_argument("--render-ulang", action="store_true", help="abaikan cache klip")
    a = ap.parse_args()

    proyek_path = os.path.abspath(a.proyek)
    folder = os.path.dirname(proyek_path)
    kerja = os.path.join(folder, "kerja")
    os.makedirs(kerja, exist_ok=True)
    proyek = json.load(open(proyek_path, encoding="utf-8"))
    adegan = proyek.get("adegan") or []
    if not adegan:
        raise SystemExit("proyek.json tidak punya daftar 'adegan'")
    for alat in ("ffmpeg", "ffprobe", "node"):
        if not shutil.which(alat):
            raise SystemExit(f"{alat} tidak ditemukan. Pasang dulu (lihat references/teknik.md bagian Persiapan).")

    if a.pratinjau:
        d = os.path.join(kerja, "pratinjau")
        if os.path.isdir(d) and not a.adegan:
            shutil.rmtree(d)
        os.makedirs(d, exist_ok=True)
        cmd = ["node", os.path.join(HERE, "render_adegan.js"), "--proyek", proyek_path, "--pratinjau", d,
               "--paralel", str(a.paralel), "--lebar", str(a.lebar), "--tinggi", str(a.tinggi), "--titik", "0.15,0.85"]
        if a.adegan:
            cmd += ["--adegan", a.adegan]
        run(cmd)
        pilih = set(range(1, len(adegan) + 1))
        if a.adegan:
            pilih = set()
            for bag in a.adegan.split(","):
                x, _, y = bag.partition("-")
                pilih.update(range(int(x), int(y or x) + 1))
        files = sorted(f for f in os.listdir(d) if f.endswith(".jpg") and int(f[:2]) in pilih)
        lembar = os.path.join(folder, "pratinjau.jpg")
        lembar_kontak(files, d, lembar)
        print(f"pratinjau: {lembar}  (dua gambar per adegan: awal & akhir)")
        return

    pengaturan = proyek.get("suara", {}) if isinstance(proyek.get("suara"), dict) else {}
    teks = [str(s.get("teks", "")).strip() for s in adegan]
    kata_adegan = [t.split() for t in teks]
    semua = [w for ks in kata_adegan for w in ks]
    jeda_antar = [float(s.get("jeda", pengaturan.get("jeda", 0.25))) for s in adegan]
    narasi = os.path.join(kerja, "narasi.wav")
    kata_waktu = []      # [{word,start,end}] di linimasa video
    mulai_adegan = []    # detik

    mode = "file" if a.suara and os.path.isfile(a.suara) else ("folder" if a.suara and os.path.isdir(a.suara) else None)
    tts = a.tts or pengaturan.get("tts") or ("tanpa" if not any(teks) else "edge")
    if mode is None and tts == "edge":
        try:
            import edge_tts  # noqa: F401
        except ImportError:
            raise SystemExit("edge-tts belum terpasang: pip install edge-tts  (atau beri --suara file/folder, atau --tts tanpa)")

    if mode == "file":
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", a.suara, "-ac", "1", "-ar", "44100", narasi])
        if a.kata:
            kata_waktu = selaras_dengan_kata(semua, cap.muat_kata(a.kata))
        else:
            kata_waktu = selaras_dengan_jeda(semua, narasi)
        dur_audio = durasi_media(narasi)
        idx = 0
        for i, ks in enumerate(kata_adegan):
            mulai_adegan.append(0.0 if i == 0 else max(0.0, kata_waktu[idx]["start"] - 0.08) if ks else None)
            idx += len(ks)
        for i in range(len(mulai_adegan)):  # adegan tanpa teks: bagi rata dengan tetangga
            if mulai_adegan[i] is None:
                mulai_adegan[i] = mulai_adegan[i - 1] + float(adegan[i].get("durasi", 2.0))
        total = dur_audio + 0.7
    else:
        # satu potong audio per adegan, lalu disambung dengan jeda
        potongan, t = [], 0.0
        for i, (s, ks) in enumerate(zip(adegan, kata_adegan)):
            p_wav = os.path.join(kerja, f"suara_{i + 1:02d}.wav")
            wk = None
            if mode == "folder":
                cand = [f for f in os.listdir(a.suara) if re.match(rf"0*{i + 1}\.(mp3|wav|m4a|ogg)$", f)]
                if not cand:
                    raise SystemExit(f"tidak ada file suara untuk adegan {i + 1} di {a.suara} (nama: {i + 1:02d}.mp3)")
                run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(a.suara, cand[0]), "-ac", "1", "-ar", "44100", p_wav])
            elif ks and tts == "edge":
                mp3 = p_wav[:-4] + ".mp3"
                suara = a.suara_tts or pengaturan.get("suara") or "id-ID-ArdiNeural"
                kecepatan = a.kecepatan or pengaturan.get("kecepatan") or "+12%"
                try:
                    wk = tts_edge(" ".join(ks), mp3, suara, kecepatan)
                except Exception as e:
                    raise SystemExit(f"edge-tts gagal ({e}). Butuh internet ke speech.platform.bing.com. "
                                     "Ganti dengan --suara (ElevenLabs/rekaman) atau --tts tanpa.")
                run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-ac", "1", "-ar", "44100", p_wav])
            elif ks and tts == "espeak":
                tts_espeak(" ".join(ks), p_wav)
            else:
                p_wav = None
            if p_wav:
                d = durasi_media(p_wav)
                ww = selaras_dengan_kata(ks, wk) if wk else (selaras_dengan_jeda(ks, p_wav) if ks else [])
            else:
                d = float(s.get("durasi", max(2.0, len(ks) / 2.7 + 0.3)))
                ww = sebar(ks, 0.15, d - 0.2) if ks else []
            mulai_adegan.append(t)
            kata_waktu += [{"word": w["word"], "start": w["start"] + t, "end": w["end"] + t} for w in ww]
            panjang = max(d + jeda_antar[i], float(s.get("durasiMin", 1.2)))
            potongan.append((p_wav, panjang))
            t += panjang
        total = t + 0.4
        # sambung audio
        daftar = os.path.join(kerja, "suara_daftar.txt")
        with open(daftar, "w") as f:
            for i, (p, panjang) in enumerate(potongan):
                out = os.path.join(kerja, f"suara_pad_{i + 1:02d}.wav")
                if p:
                    run(["ffmpeg", "-y", "-loglevel", "error", "-i", p, "-af", f"apad=whole_dur={panjang}", "-ar", "44100", "-ac", "1", out])
                else:
                    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", f"{panjang}", out])
                f.write(f"file '{out}'\n")
        run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", daftar, "-c:a", "pcm_s16le", narasi])

    # bingkai per adegan (dihitung kumulatif supaya tidak bergeser)
    batas = [round(m * FPS) for m in mulai_adegan] + [round(total * FPS)]
    frames = [max(6, batas[i + 1] - batas[i]) for i in range(len(adegan))]
    total = sum(frames) / FPS
    json.dump({"mulai": mulai_adegan, "frame": frames, "total": total}, open(os.path.join(kerja, "linimasa.json"), "w"), indent=1)
    json.dump(kata_waktu, open(os.path.join(kerja, "kata.json"), "w"), ensure_ascii=False, indent=0)
    print(f"linimasa: {len(adegan)} adegan, {total:.1f} dtk")

    # subtitle
    ass = os.path.join(kerja, "captions.ass")
    if kata_waktu:
        with open(ass, "w", encoding="utf-8") as f:
            f.write(cap.buat_ass(kata_waktu))

    # musik
    musik_cfg = proyek.get("musik", {}) if isinstance(proyek.get("musik"), dict) else {}
    musik = a.musik or musik_cfg.get("file") or ("tanpa" if musik_cfg.get("pakai") is False else "auto")
    vol = a.volume_musik or musik_cfg.get("volume") or 0.13
    musik_wav = None
    if musik == "auto":
        try:
            import musik as msk
            musik_wav = os.path.join(kerja, "musik.wav")
            msk.tulis(musik_wav, msk.buat(total + 0.5, int(musik_cfg.get("seed", 1)), musik_cfg.get("suasana", "misteri")))
        except ImportError:
            print("numpy tidak ada: musik otomatis dilewati")
    elif musik != "tanpa":
        musik_wav = musik

    # video
    gabung = render_klip(proyek_path, proyek, frames, kerja, a)

    # campur audio
    mix = os.path.join(kerja, "audio.m4a")
    ada_narasi = os.path.exists(narasi) and any(teks) and tts != "tanpa" or mode is not None
    if ada_narasi and musik_wav:
        fc = f"[0:a]apad=whole_dur={total}[v];[1:a]volume={vol},atrim=0:{total}[m];[v][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]"
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", narasi, "-stream_loop", "-1", "-i", musik_wav, "-filter_complex", fc, "-map", "[a]", "-t", f"{total}", "-ar", "44100", "-c:a", "aac", "-b:a", "192k", mix])
    elif ada_narasi:
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", narasi, "-af", f"apad=whole_dur={total},loudnorm=I=-14:TP=-1.5:LRA=11", "-t", f"{total}", "-ar", "44100", "-c:a", "aac", "-b:a", "192k", mix])
    elif musik_wav:
        run(["ffmpeg", "-y", "-loglevel", "error", "-stream_loop", "-1", "-i", musik_wav, "-af", f"volume={vol * 3},afade=t=out:st={max(0, total - 2)}:d=2", "-t", f"{total}", "-c:a", "aac", "-b:a", "192k", mix])
    else:
        run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", f"{total}", "-c:a", "aac", mix])

    # akhir: vignette + subtitle + audio
    hasil = os.path.abspath(a.keluar or os.path.join(folder, "hasil.mp4"))
    vf = "vignette=PI/6"
    if kata_waktu:
        vf += f",ass=captions.ass:fontsdir={FONTS}"
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", gabung, "-i", mix, "-map", "0:v", "-map", "1:a", "-vf", vf,
         "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "copy", "-shortest",
         "-movflags", "+faststart", hasil], cwd=kerja)

    # pemeriksaan
    d_hasil = durasi_media(hasil)
    cek = os.path.join(kerja, "cek.jpg")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", hasil, "-vf", f"fps=8/{d_hasil:.3f},scale=270:480,tile=8x1", "-frames:v", "1", cek])
    print(f"\nSELESAI: {hasil}\n  durasi {d_hasil:.1f} dtk (rencana {total:.1f}), {len(adegan)} adegan\n  periksa: {cek}")


if __name__ == "__main__":
    main()
