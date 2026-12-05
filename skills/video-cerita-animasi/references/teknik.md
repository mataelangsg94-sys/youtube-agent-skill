# Teknik: persiapan, suara, opsi, masalah

## Daftar isi
1. Persiapan
2. Suara narasi
3. Waktu per kata (`--kata`)
4. Opsi perintah
5. Folder kerja dan cache
6. Kecepatan render
7. Masalah umum
8. Menambah latar atau benda

## 1. Persiapan
Jalankan `sh scripts/siapkan.sh`. Bila ada yang kurang:

| Alat | macOS | Linux (Debian/Ubuntu) | Windows |
|---|---|---|---|
| Node 18+ | `brew install node` | `apt install nodejs npm` atau nodejs.org | `winget install OpenJS.NodeJS` |
| ffmpeg (libass) | `brew install ffmpeg` | `apt install ffmpeg` | `winget install Gyan.FFmpeg` |
| Python 3 | bawaan / `brew install python` | `apt install python3 python3-pip` | `winget install Python.Python.3.12` |

Setelah itu `sh scripts/siapkan.sh --pasang` memasang numpy, Pillow, edge-tts,
Playwright, dan Chromium. Di Windows tanpa `sh`, jalankan manual:
```
pip install numpy pillow edge-tts
npm install -g playwright
npx playwright install chromium
node scripts/render_adegan.js --cek
```
Di Linux tanpa pustaka sistem Chromium: `npx playwright install --with-deps chromium`
(perlu root). Tidak perlu GPU: render memakai SwiftShader (WebGL di CPU).

## 2. Suara narasi

### a. edge-tts (bawaan, gratis)
Butuh internet ke `speech.platform.bing.com`. Suara Bahasa Indonesia:
`id-ID-ArdiNeural` (pria, bawaan) dan `id-ID-GadisNeural` (wanita). Kecepatan
`+12%` mendekati tempo referensi; `+20%` untuk lebih cepat. Waktu per kata
diambil langsung dari edge-tts, jadi subtitle sangat tepat. Atur di proyek.json:
```json
"suara": {"tts": "edge", "suara": "id-ID-GadisNeural", "kecepatan": "+15%"}
```
atau lewat `--suara-tts` dan `--kecepatan`.

### b. ElevenLabs (konektor, memakai kredit)
1. `creative_list_voices`: pilih suara yang energik dan cocok untuk bercerita.
   Bahasa Indonesia butuh model multibahasa (mis. `eleven_multilingual_v2`).
   Sebutkan ke pengguna suara mana yang dipilih.
2. Gabungkan semua `teks` adegan berurutan dengan spasi menjadi satu naskah
   (persis sama dengan isi proyek.json) dan buat **satu** narasi utuh dengan
   `creative_generate_speech`. Jangan mengulang panggilan bila belum selesai:
   pantau dengan `creative_get_flow_run_status` sampai selesai.
3. Unduh berkas audionya (URL dari hasil) ke `video-<topik>/narasi.mp3`. Bila
   jaringan lingkungan ini tidak bisa mengunduhnya, minta pengguna mengunduh
   dari tautan flow dan mengunggahnya.
4. Render: `--suara video-<topik>/narasi.mp3`. Awal tiap adegan dicari dari jeda
   di audio (cukup tepat untuk naskah dengan tanda baca).
5. Opsional, untuk subtitle yang presisi: `creative_transcribe_audio` pada
   narasi itu, simpan waktu per katanya sebagai JSON, lalu tambahkan `--kata`.

Alternatif: satu file per adegan (`01.mp3`, `02.mp3`, …) dalam satu folder,
lalu `--suara folder/`. Lebih banyak panggilan, tetapi pembagian adegan pasti tepat.

### c. Rekaman pengguna
Pengguna membaca teks adegan berurutan, dengan jeda singkat antar kalimat.
Format apa pun yang dibaca ffmpeg (mp3, m4a, wav, ogg). `--suara rekaman.m4a`.
Teks di proyek.json harus sama dengan yang diucapkan; bila pengguna
berimprovisasi, perbarui `teks` dulu.

### d. Tanpa suara
`--tts tanpa`: setiap adegan berlangsung `durasi` detik (atau ±2,7 kata per
detik dari teksnya) dengan subtitle dan musik.

### e. espeak (hanya untuk uji)
`--tts espeak` memakai suara robot lokal, untuk menguji linimasa tanpa internet.
Jangan dipakai untuk hasil akhir.

## 3. Waktu per kata (`--kata`)
Format yang diterima (otomatis dikenali):
- Daftar: `[{"word": "Semua", "start": 0.12, "end": 0.40}, …]`
  (juga `text` sebagai ganti `word`, `start_time`/`end_time`)
- `{"words": [...]}` (mis. hasil transkripsi ElevenLabs; entri `type` selain
  `word` dilewati)
- `{"segments": [{"words": [...]}]}` (Whisper)
- `{"alignment": {"characters": [...], "character_start_times_seconds": [...],
  "character_end_times_seconds": [...]}}` (ElevenLabs TTS with timestamps)

Kata-kata dicocokkan dengan teks proyek.json (toleran terhadap tanda baca,
huruf besar, dan sedikit perbedaan), jadi transkripsi yang sedikit salah tetap
bisa dipakai.

## 4. Opsi perintah

`scripts/buat_video.py proyek.json [opsi]`

| Opsi | Arti |
|---|---|
| `--pratinjau` | Hanya gambar diam (awal & akhir tiap adegan) → `pratinjau.jpg` |
| `--adegan 2,4-5` | Bersama `--pratinjau`: hanya adegan tertentu |
| `--suara FILE\|FOLDER` | Narasi utuh, atau folder `01.mp3`, `02.mp3`, … |
| `--kata JSON` | Waktu per kata untuk narasi utuh |
| `--tts edge\|espeak\|tanpa` | Pembuat suara bila `--suara` tidak diberi |
| `--suara-tts NAMA`, `--kecepatan +12%` | Suara dan kecepatan edge-tts |
| `--musik auto\|tanpa\|FILE` | Musik latar (bawaan: sintesis otomatis) |
| `--volume-musik 0.13` | Keras musik relatif terhadap suara |
| `--keluar FILE` | Nama hasil (bawaan `<proyek>/hasil.mp4`) |
| `--paralel 4` | Jumlah adegan dirender bersamaan (bawaan: jumlah inti, maks 4) |
| `--lebar 576 --tinggi 1024` | Resolusi render 3D sebelum diperbesar ke 1080×1920 (720×1280 = lebih tajam, ±1,6× lebih lama) |
| `--cepat` | Draf: tanpa antialias, bayangan biasa |
| `--render-ulang` | Abaikan cache klip |

Alat terpisah (bisa dipakai sendiri):
- `node scripts/render_adegan.js --proyek p.json --keluar klip/ [--timing t.json] [--adegan 1,3] [--fps 30]`
  atau `--pratinjau dir/ --titik 0.2,0.8`; `--cek` menguji Chromium/WebGL.
- `python3 scripts/make_captions.py --words kata.json -o captions.ass [--size 94 --ypos 0.69]`
  atau `--text naskah.txt --duration 58.2`.
- `python3 scripts/musik.py --durasi 62 --suasana misteri --seed 3 -o musik.wav`.

## 5. Folder kerja dan cache
`<proyek>/kerja/`:
- `klip/NN.mp4` + `NN.json`: klip per adegan dan sidik jarinya (isi adegan,
  durasi, resolusi, maskot, versi kode renderer). Klip dirender ulang hanya bila sidik jarinya berubah.
- `narasi.wav`, `kata.json` (waktu per kata di linimasa video),
  `linimasa.json` (awal dan jumlah frame tiap adegan), `captions.ass`,
  `musik.wav`, `audio.m4a`, `gabung.mp4`, `cek.jpg`, `pratinjau/`.
Folder `kerja/` aman dihapus; akibatnya hanya render ulang penuh.

## 6. Kecepatan render
Satu frame 576×1024 ≈ 0,5–0,8 detik per proses; dengan 4 proses paralel ±5–7
frame per detik. Video 31 detik (5 adegan) ≈ 4 menit, video 48 detik (8 adegan) ≈ 5–6 menit di 4 inti. Rumput lebat
dan ruangan dengan banyak benda paling berat. `--cepat` ±30% lebih cepat.

## 7. Masalah umum
| Gejala | Penyebab dan solusi |
|---|---|
| `Playwright tidak ditemukan` | `npm install -g playwright && npx playwright install chromium` |
| `halaman render gagal dimuat` / `render 3D GAGAL` | Chromium tanpa WebGL. Linux: `npx playwright install --with-deps chromium`. Pastikan tidak ada pemblokir port lokal (server 127.0.0.1). |
| `latar tidak dikenal` / `benda tidak dikenal` | Salah ketik; pesan menampilkan pilihan yang benar. |
| `edge-tts gagal` | Tidak ada internet atau diblokir proxy. Pakai ElevenLabs/rekaman (`--suara`) atau `--tts tanpa`. |
| Subtitle tidak muncul | ffmpeg tanpa libass (`siapkan.sh` memeriksanya). |
| Subtitle bergeser dari suara | Teks proyek.json berbeda dari yang diucapkan, atau narasi tanpa jeda antar kalimat. Samakan teks, atau beri `--kata`. |
| Adegan berganti terlalu cepat/lambat | Durasi mengikuti suara. Pecah/gabung kalimat antar adegan, atau atur `jeda`/`durasiMin`. |
| Tokoh terpotong bingkai | Masukkan ke `fokus`, naikkan `ukuran`, atau dekatkan `x`. |
| Kamera menabrak dinding | Otomatis dibatasi; bila terlalu sempit pakai `ukuran` lebih kecil atau `sudut` lain. |
| Tokoh tertutup rumput | Rumput tinggi ±0,7 m: pakai `tinggi: "bawah"` dengan `ukuran: "sedang"`, atau `opsiLatar.tinggiRumput: 0.4`. |
| Tulisan di papan kecil | Kurangi teks per baris (≤5 kata) atau pakai `ukuran: "lebar"` dengan `fokus` ke papan. |
| Disk penuh | Hapus `kerja/klip/` proyek lama. |

## 8. Menambah latar atau benda
- Benda baru: tambahkan fungsi di `scripts/render3d/props.js` yang mengembalikan
  `{obj: THREE.Group, tinggiAtas?, tinggiDuduk?, update?(t)}`, lalu daftarkan di
  `PROPS`. Pakai `mesh(geo, bahan(warna), tebalTepi)` agar mendapat garis tepi
  hitam, dan `bidangTeks` untuk tulisan.
- Latar baru: fungsi di `scripts/render3d/latar.js` yang mengisi `scene` dan
  mengembalikan `{dalamRuang, ruang?, gelap?, update?, bersihkanRumput?}`; daftarkan
  di `LATAR`. Ruangan paling mudah dibuat dengan `ruang(scene, opsi)`.
- Uji dengan `--pratinjau --adegan N`.
