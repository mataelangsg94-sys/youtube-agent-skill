# Panduan gaya

Angka di sini diukur dari video referensi (576×1024, dikali 1,875 ke
1080×1920). Renderer dan pembuat subtitle sudah memakai angka ini secara bawaan,
jadi bagian ini terutama untuk **menulis naskah dan menyusun adegan**.

## Daftar isi
1. Format dan tempo
2. Tokoh
3. Dunia dan cahaya
4. Kamera
5. Subtitle
6. Suara dan musik
7. Struktur naskah
8. Dari naskah ke adegan (contoh)
9. Merancang maskot orisinal
10. Kesalahan yang sering terjadi

## 1. Format dan tempo
- Vertikal 1080×1920, 30 fps, H.264 + AAC.
- Ganti adegan tiap 2–7 detik (rata-rata ±4–5 detik). Potongan langsung (hard
  cut), tanpa transisi.
- Tidak ada adegan yang benar-benar diam: kamera selalu bergerak pelan
  (dorong, tarik, orbit, geser) dan tokoh bernapas, berkedip, menggerakkan tangan.
- Dua adegan berurutan tidak memakai latar + ukuran bingkai + gerak kamera yang
  sama. Ganti minimal dua dari tiga.

## 2. Tokoh
- **Orang**: kepala bulat putih besar, mata oval hitam kecil, alis, mulut garis;
  badan kapsul berwarna polos; tangan dan kaki garis hitam tebal; garis tepi
  hitam tebal di semua bagian. Ekspresi dibawa alis dan mulut.
- **Robot / AI / teknologi**: badan kotak hitam dengan tiga titik, kepala TV
  tabung krem, layar menyala (biru muda bawaan; kuning, ungu, hijau untuk variasi)
  dengan wajah sederhana. Pakai robot setiap kali cerita menyebut AI, mesin,
  aplikasi, algoritma, atau sistem.
- **Maskot narator**: satu orang stik dengan warna badan khas dan satu aksesori
  khas (topi, syal, kacamata, lambang di topi). Muncul di adegan pembuka dan
  penutup, sesekali di tengah sebagai "pengamat".
- **Pendukung**: ilmuwan (jas lab, rambut uban, kacamata), programmer (kupluk),
  anak kecil (`jenis: anak`), orang tua (sanggul), penonton dengan rambut dan
  warna badan berbeda-beda.
- Satu adegan berisi 1–4 tokoh. Lebih dari itu terlihat ramai di layar vertikal.

## 3. Dunia dan cahaya
- Latar 3D sederhana dan bersih: padang rumput tinggi dengan bukit, cemara, dan
  tiang listrik; laboratorium putih; ruang kelas dengan papan tulis; kamar gelap
  berlampu temaram; kamar tidur; danau; studio berwarna untuk grafik.
- Cahaya lembut, bayangan halus, vignette tipis (otomatis).
- Waktu menceritakan suasana: siang (biasa), sore (refleksi, penutup), malam
  (rahasia, bahaya, akhir yang tenang).
- Tulisan di dalam dunia (papan tulis, layar, papan skor, grafik, papan
  peringatan) memperjelas cerita: angka, panah, label singkat. Tulisan merah
  untuk bahaya atau hasil buruk, biru untuk hal netral.

## 4. Kamera
- Bingkai `sedang` (seluruh badan, 1–2 tokoh) paling sering dipakai.
- `dekat` (wajah dan bahu) untuk reaksi: kaget, takut, marah, sadar.
- `lebar` untuk memperkenalkan tempat atau memperlihatkan papan tulis/grafik.
- `sangat_lebar` untuk penutup atau skala besar (lapangan, danau).
- Sudut `atas` untuk suasana diamati/diselidiki, `bawah` untuk tokoh yang
  terasa penting atau mengancam, `mata` untuk percakapan.
- Gerak: `dorong` (masuk pelan, menegangkan), `tarik` (keluar, memperlihatkan
  konteks), `orbit` (mengitari, dinamis), `geser_kanan/kiri` (mengikuti sesuatu),
  `naik/turun` (membuka atau menutup cerita).

## 5. Subtitle (ciri terkuat, otomatis)
- HURUF KAPITAL, Montserrat ExtraBold, tinggi huruf kapital ±42 px, isi putih,
  garis tepi hitam ±5,5 px dan bayangan tipis.
- Maksimal 3 kata per tampilan, dan selalu putus di tanda baca.
- Kata yang sedang diucapkan kuning `#F4CD14`, sisanya putih.
- Satu baris bila muat dalam ±74% lebar layar; bila tidak, dua baris yang
  seimbang. Baris bawah berpusat di 69% tinggi layar.
- Tanpa animasi muncul. Kata berganti tepat saat diucapkan.
- Akibatnya: jangan taruh wajah atau tulisan penting di pita 60–75% tinggi layar.
  Dengan kamera bawaan, wajah ada di sepertiga atas, jadi biasanya aman.

## 6. Suara dan musik
- Satu narator, Bahasa Indonesia santai, cepat dan bersemangat: ±2,6–2,9 kata
  per detik (edge-tts dengan `+12%`).
- Musik latar "misteri penasaran" yang pelan, jauh di bawah suara (volume 0,13,
  ±18 dB di bawah narasi). Disintesis sendiri, bebas hak cipta. Suasana lain:
  `ceria` (promosi, tips), `tegang` (bahaya, kegagalan).
- Keras akhir −14 LUFS (standar YouTube/TikTok).

## 7. Struktur naskah
Panjang: ±75 kata untuk 30 detik, ±150 kata untuk 60 detik, ±300 kata untuk
2 menit. Kalimat pendek. Banyak koma dan tanda tanya supaya ritmenya hidup.

1. **Hook (0–5 dtk)**: anggapan umum lalu dibantah.
   "Semua orang bilang, kalau [X], tinggal [solusi mudah]. Tapi…"
   Adegan: maskot di luar ruangan bersama beberapa tokoh.
2. **Pemicu penasaran (5–15 dtk)**: satu fakta mengejutkan, lalu
   "Untuk paham, kita mulai dari awal." Adegan: lab, papan gabus berbenang merah.
3. **Kasus 1–3 (10–20 dtk masing-masing)**: contoh nyata yang makin lama makin
   mengejutkan. Tiap kasus punya latar sendiri dan **satu momen visual yang lucu
   atau tak terduga** (robot berputar-putar di danau mengumpulkan poin, tokoh
   kaget dengan tanda "!" di atas kepala, grafik yang tiba-tiba melonjak).
4. **Analogi sehari-hari (5–10 dtk)**: "Ibarat anak kecil yang disuruh…", adegan
   rumah atau kamar.
5. **Penjelasan "kenapa" (10–15 dtk)**: ilmuwan di depan papan tulis berisi
   diagram sederhana (`[A] → B → !hasil buruk`).
6. **Penutup (5–10 dtk)**: kembali ke maskot di luar saat sore atau malam,
   kalimat reflektif atau ajakan. Gambar terakhir tenang supaya enak diputar ulang.

Untuk promosi: kasus diganti masalah yang dialami penonton, analogi tetap ada,
penutup berupa solusi (produk) + ajakan singkat ("cek link di bio"). Nama
produk boleh tampil di papan tanda, layar, atau poster.

## 8. Dari naskah ke adegan (contoh)

| Teks | Latar | Tokoh dan aksi | Kamera |
|---|---|---|---|
| "Semua orang bilang, kalau malas, tinggal paksa diri saja. Tapi kenyataannya?" | `padang` | maskot `bicara`, robot `senyum`, 2 teman di belakang | sedang, dorong, bawah |
| "Para peneliti menemukan hal aneh." | `lab` + monitor grafik | ilmuwan `kaget` + tanda "!", peneliti `garuk` `bingung` | sedang, orbit, atas |
| "Paginya? Panik." | `kamar_gelap` + meja, laptop, lampu | budi `kaget` `takut` + tanda "!!" merah | dekat, dorong |
| "Ibarat kamar berantakan…" | `kamar_tidur` + `mainan` | anak `garuk`, ibu `pinggang` `marah` | sedang, tarik |
| "Otak memilih nyaman sekarang…" | `kelas` + papan tulis | ilmuwan `tunjuk` ke papan | lebar, dorong |
| "Semakin berat tugasnya…" | `studio` + `grafik_batang` | maskot `tunjuk` ke grafik | lebar, naik |
| "Mulai saja lima menit." | `padang_sore` | maskot `lambai`, robot `senang` | sedang, tarik, bawah |

Proyek lengkapnya: `assets/contoh_proyek.json`.

## 9. Merancang maskot orisinal
Pilih **satu warna badan** yang kuat (oranye, merah, ungu, biru tua, merah muda,
toska) dan **satu aksesori** yang terbaca dari jauh: topi bucket/kupluk/baret/
helm/mahkota dengan lambang sederhana (★, ⚡, ♥, huruf inisial kanal), syal,
kacamata, atau lambang di dada (`lambangBadan`). Simpan di `maskot` proyek.json
supaya sama di setiap adegan. Hindari: badan hijau + topi pet + logo telapak kaki
(maskot video referensi), dan logo atau karakter milik merek lain.

## 10. Kesalahan yang sering terjadi
- Naskah terlalu padat: satu adegan berisi 3–4 kalimat. Pecah jadi beberapa adegan.
- Semua adegan di latar yang sama. Pindah tempat minimal tiap 2 adegan.
- Tokoh semua menghadap kamera dan diam. Beri aksi yang sesuai kalimat
  (`tunjuk`, `garuk`, `kaget`, `pikir`, `jalan`).
- Tulisan papan terlalu panjang sehingga kecil dan tak terbaca di ponsel.
- Robot dipakai sebagai manusia biasa. Robot = AI/mesin/sistem dalam cerita.
