---
name: video-cerita-animasi
description: Membuat video pendek vertikal 9:16 (YouTube Shorts, Reels, TikTok) bergaya cerita animasi 3D, yaitu tokoh stik berkepala bulat putih, robot berkepala TV, narasi Bahasa Indonesia yang cepat, subtitle karaoke kuning, dan musik latar orisinal. Satu perintah mengubah naskah + daftar adegan (proyek.json) menjadi MP4 jadi, termasuk suara, subtitle dan musik. Pakai saat pengguna minta video penjelas, edukasi, fakta unik, atau promosi dengan gaya ini, "video cerita animasi", atau Shorts dengan karakter stik dan robot TV.
---

# Video Cerita Animasi 3D

Skill ini menghasilkan video Shorts penjelas yang dibawakan seperti cerita:
dunia 3D sederhana yang bersih, tokoh stik bergaris tepi hitam, robot berkepala
TV, narator yang cepat, dan subtitle kapital dengan kata yang sedang diucapkan
berwarna kuning. Semuanya digambar dengan kode (Three.js di Chromium tanpa
layar), jadi gratis, konsisten dari adegan ke adegan, dan bisa diulang.

Yang ditiru dari video referensi hanyalah **gaya dan struktur**. Maskot, naskah,
logo, dan musiknya selalu dibuat sendiri. Jangan pernah membuat maskot berbadan
hijau bertopi pet dengan logo telapak kaki (itu maskot kanal aslinya).

Isi skill:

| Berkas | Isi |
|---|---|
| `scripts/buat_video.py` | Satu perintah: proyek.json → suara → linimasa → render 3D → subtitle → musik → `hasil.mp4` |
| `scripts/siapkan.sh` | Memeriksa (dan memasang) alat yang dibutuhkan |
| `references/gaya.md` | Ciri gaya yang wajib dipatuhi, struktur naskah, contoh pemetaan naskah ke adegan |
| `references/adegan.md` | Kamus lengkap proyek.json: latar, benda, tokoh, aksi, ekspresi, kamera, efek |
| `references/teknik.md` | Pilihan suara (edge-tts, ElevenLabs, rekaman), format waktu kata, opsi perintah, kecepatan, masalah umum |
| `assets/contoh_proyek.json` | Contoh lengkap 8 adegan (±48 detik), sudah diuji |
| `assets/contoh_fitur.json` | Contoh fitur khusus: perahu berputar, asap, api, jejak air, kabel, papan tulis |

Semua perintah di bawah dijalankan dari folder skill ini (`<skill>`), dengan
folder proyek di tempat kerja pengguna.

## Langkah 0: pastikan alat siap (sekali per komputer)

```bash
sh <skill>/scripts/siapkan.sh          # periksa
sh <skill>/scripts/siapkan.sh --pasang # pasang yang kurang (pip + npm + Chromium)
```
Wajib: Node 18+, ffmpeg dengan libass, Python 3 + numpy + Pillow, Playwright +
Chromium. Bila Node/ffmpeg/Python sendiri belum ada, beri tahu pengguna perintah
pemasangannya (lihat `references/teknik.md`) dan berhenti di sini.

## Langkah 1: tanya sekali, singkat

Kalau belum disebut pengguna, tanyakan dalam **satu** pesan:
1. **Topik** dan pesan akhirnya (edukasi, fakta unik, promosi produk).
2. **Durasi**: ±30, ±60 (bawaan), atau ±120 detik.
3. **Suara narasi**:
   - (a) suara AI gratis edge-tts (bawaan, perlu internet),
   - (b) suara ElevenLabs bila konektornya tersedia (memakai kredit, lebih natural),
   - (c) rekaman suara pengguna sendiri,
   - (d) tanpa suara (subtitle saja).
4. Maskot: punya ide warna/aksesori? Kalau tidak, buatkan.

Bila pengguna tidak menjawab atau bilang "terserah", pakai bawaan dan jalan
terus. Jangan bertanya lagi setelah itu.

## Langkah 2: tulis naskah dan proyek.json

Baca `references/gaya.md` (gaya dan struktur naskah) dan `references/adegan.md`
(kamus adegan) dulu. Lalu buat folder proyek, mis. `video-<topik>/`, berisi
`proyek.json`:

```json
{
  "judul": "…",
  "maskot": {"badan": "#e8742a", "topi": "bucket", "warnaTopi": "#2a5bd7", "lambang": "★"},
  "suara": {"tts": "edge", "suara": "id-ID-ArdiNeural", "kecepatan": "+12%"},
  "musik": {"suasana": "misteri", "seed": 3},
  "adegan": [
    {"teks": "Kalimat yang diucapkan di adegan ini.",
     "latar": "padang",
     "tokoh": [{"id": "maskot", "aksi": "bicara"}, {"id": "robot", "jenis": "robot", "x": -1.5, "z": -1}],
     "kamera": {"fokus": "maskot", "ukuran": "sedang", "gerak": "dorong"}}
  ]
}
```

Aturan menulis:
- Satu adegan = 1–2 kalimat pendek = 2–7 detik. Durasi adegan **mengikuti
  suaranya**, jadi tidak perlu mengisi `durasi` kecuali adegan tanpa teks.
- `teks` berisi persis kata yang diucapkan. Angka ditulis seperti diucapkan
  bila penting ("tiga puluh persen"), karena subtitle mengikuti teks ini.
- Setiap adegan punya latar, susunan tokoh dan gerak kamera yang berbeda dari
  adegan sebelumnya. Tokoh utama dekat kamera (`z` 0 sampai 0,6), pendukung di
  belakang (`z` −1 sampai −3).
- Pakai benda bertulisan (papan tulis, layar, papan skor, grafik batang) untuk
  memperjelas cerita; tulisannya singkat, maksimal ±5 kata per baris.
- Mulai dari `assets/contoh_proyek.json` bila ragu bentuknya, tetapi tulis
  cerita, latar, dan maskot baru untuk topik pengguna.

Bila pengguna sedang mengikuti, tampilkan naskahnya (teks tiap adegan) dalam
satu daftar bernomor sebelum render penuh.

## Langkah 3: pratinjau (±1 menit)

```bash
python3 <skill>/scripts/buat_video.py video-<topik>/proyek.json --pratinjau
```
Hasil: `video-<topik>/pratinjau.jpg`, dua gambar per adegan (awal dan akhir).
**Lihat gambarnya** (buka dengan alat baca gambar) dan perbaiki sebelum lanjut:
tokoh saling tumpang tindih, tokoh terpotong bingkai, wajah tertutup benda,
kamera menembus dinding, tulisan terlalu kecil, atau area subtitle (±60–75%
tinggi layar) tertutup benda penting. Ulangi sampai rapi; untuk mengecek ulang adegan
tertentu saja tambahkan `--adegan 3,5-6` (lembar kontak lalu hanya memuat adegan itu).

## Langkah 4: suara

| Pilihan | Cara |
|---|---|
| edge-tts (bawaan) | Tidak perlu apa-apa: `suara.tts = "edge"`. Suara: `id-ID-ArdiNeural` (pria) atau `id-ID-GadisNeural` (wanita). |
| ElevenLabs | Buat satu file narasi utuh dari gabungan semua `teks` (lihat `references/teknik.md` §2), unduh ke `video-<topik>/narasi.mp3`, lalu tambahkan `--suara video-<topik>/narasi.mp3`. |
| Rekaman pengguna | Simpan sebagai file lalu `--suara rekaman.mp3`. Pengguna harus membaca persis teks adegan, berurutan. |
| Per adegan | Folder berisi `01.mp3`, `02.mp3`, …: `--suara folder/`. |
| Tanpa suara | `--tts tanpa` (durasi adegan dari `durasi`, atau ±2,7 kata per detik). |

Dengan file utuh, awal tiap adegan dicari otomatis dari jeda di audio. Untuk
ketepatan maksimal berikan juga JSON waktu per kata: `--kata kata.json`.

## Langkah 5: render

```bash
python3 <skill>/scripts/buat_video.py video-<topik>/proyek.json [--suara narasi.mp3]
```
Kira-kira 6–8 detik kerja per detik video di komputer 4 inti (video 60 detik
≈ 6–8 menit). Jalankan di latar belakang bila alatnya mendukung, dan beri kabar
singkat ke pengguna. Untuk draf cepat tambahkan `--cepat`.

Hasil: `video-<topik>/hasil.mp4` (1080×1920, 30 fps, H.264 + AAC, −14 LUFS) dan
`video-<topik>/kerja/cek.jpg` (8 cuplikan). Adegan yang tidak diubah tidak
dirender ulang, jadi perbaikan berikutnya cepat.

## Langkah 6: periksa dan serahkan

1. Lihat `kerja/cek.jpg`: subtitle terbaca, tidak menutupi wajah, adegan
   berganti sesuai cerita.
2. Pastikan durasi yang dicetak di akhir sesuai rencana (±0,3 detik).
3. Serahkan `hasil.mp4` (kirim berkasnya bila bisa), dengan satu kalimat
   tentang isinya dan suara yang dipakai. Tawarkan satu perbaikan yang paling
   mungkin diinginkan (ganti suara, percepat tempo, ubah satu adegan).

## Perbaikan cepat

- Ubah satu adegan di proyek.json → jalankan perintah yang sama; hanya adegan
  itu yang dirender ulang. Mengubah `teks` mengubah suara dan linimasa, jadi
  adegan yang durasinya bergeser ikut dirender ulang.
- Subtitle terlalu besar/kecil: `make_captions.py --size` (bawaan 94) atau ubah
  di `buat_ass`. Posisi: `--ypos` (bawaan 0,69).
- Musik terlalu keras: `"musik": {"volume": 0.09}`. Tanpa musik:
  `"pakai": false` atau `--musik tanpa`. Musik sendiri: `--musik lagu.mp3`.
- Opsi lain dan pemecahan masalah: `references/teknik.md`.

## Batasan yang perlu disampaikan bila relevan

- edge-tts butuh internet ke layanan suara Microsoft; bila diblokir, pakai
  ElevenLabs, rekaman, atau `--tts tanpa`.
- ElevenLabs memakai kredit pengguna; sebutkan sebelum membuat narasi panjang.
- Render memakai CPU (tanpa GPU), jadi video 2 menit butuh ±12–15 menit.
- Tokoh hanya bergerak dengan pose yang tersedia (lihat `references/adegan.md`);
  tidak ada gerak bibir yang sinkron per suku kata (mulut bergerak saat `bicara`).
