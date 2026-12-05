# Kamus proyek.json

Satuan jarak = meter. Tokoh orang tingginya ±1,6 m (kepala di ±1,35 m).
Sumbu: `x` kiri(−)/kanan(+), `z` belakang(−)/depan(+, ke arah kamera bawaan),
`y` atas. Sudut dalam derajat. Warna dalam `#rrggbb`.

Kesalahan ketik (latar atau benda tak dikenal) menghentikan render dan
menampilkan daftar pilihan yang benar.

## Daftar isi
1. Bentuk proyek
2. Adegan
3. Latar (`latar`, `opsiLatar`)
4. Tokoh orang
5. Robot
6. Aksi dan ekspresi
7. Benda (`props`)
8. Kamera
9. Efek
10. Gerak benda
11. Lebar bingkai: berapa yang terlihat

## 1. Bentuk proyek
```json
{
  "judul": "teks bebas",
  "maskot": { …opsi tokoh orang… },
  "suara": {"tts": "edge|espeak|tanpa", "suara": "id-ID-ArdiNeural", "kecepatan": "+12%", "jeda": 0.25},
  "musik": {"suasana": "misteri|ceria|tegang", "seed": 1, "volume": 0.13, "file": "lagu.mp3", "pakai": true},
  "adegan": [ … ]
}
```
- `maskot`: tampilan maskot, dipakai oleh setiap tokoh ber-`id` `"maskot"`.
  Opsi di adegan menimpa yang di sini (mis. ekspresi).
- `suara.jeda`: diam setelah tiap adegan (detik) bila suara dibuat per adegan.
- `musik.seed`: angka lain = melodi lain.

## 2. Adegan
| Kunci | Arti |
|---|---|
| `teks` | Kalimat yang diucapkan (juga sumber subtitle). |
| `durasi` | Hanya untuk adegan tanpa suara/teks, atau `--tts tanpa`. |
| `durasiMin` | Panjang minimal adegan (detik), bawaan 1,2. |
| `jeda` | Diam setelah adegan ini (menimpa `suara.jeda`). |
| `latar`, `opsiLatar` | Tempat (bagian 3). |
| `tokoh` | Daftar tokoh (bagian 4–6). |
| `props` | Daftar benda (bagian 7). |
| `kamera` | Pembingkaian dan gerak (bagian 8). |
| `efek` | Asap, api, tanda "!", gelembung kata, dst. (bagian 9). |

Tokoh dan benda bisa muncul/hilang di tengah adegan dengan pop kecil:
`"muncul": 1.2` dan/atau `"hilang": 3.0` (detik sejak awal adegan).

## 3. Latar
| `latar` | Isi | `opsiLatar` |
|---|---|---|
| `padang` / `padang_siang` | Rumput tinggi, bukit, cemara, tiang listrik, awan | `waktu` (`siang`/`sore`/`malam`), `rumput` (false = tanpa rumput), `jumlahRumput` (18000), `tinggiRumput` (0,7), `pohon` (false), `tiang` (false), `zTiang` (−12) |
| `padang_sore` | Sama, langit jingga | sama |
| `malam` | Sama, malam biru dengan bulan dan bintang; robot otomatis bercahaya | sama |
| `danau` | Air luas, tepi dan bukit | `radius` (16) |
| `lab` | Ruang putih: monitor dinding, jam, papan tulis kecil, rak buku, dispenser, server, tanaman | `gayaMonitor` (`terminal`/`grafik`/`hitung`/`teks`), `teksMonitor` [baris], `judulMonitor`, `peringatan` (papan kuning di atas monitor), `xMonitor` (0,6), `papanTulis` (false), `teksPapan`, `judulPapan`, `isi` (false = ruang kosong) |
| `kelas` / `papan_tulis` | Ruang dengan papan tulis besar di dinding belakang | `teksPapan` [baris], `judulPapan`, `xPapan` (0,4) |
| `kamar_gelap` | Kamar ungu temaram, karpet spiral, jendela malam, jam, mesin arcade | `arcade` (false), `teksArcade`, `isi` (false) |
| `kamar_tidur` | Dinding berbintik, lantai kayu, ranjang, karpet merah, mainan, jendela | `isi` (false) |
| `ruang_catur` | Ruang gelap, lantai papan catur, lampu ungu | – |
| `studio` | Latar polos bergradasi untuk grafik/fokus tokoh | `warna`, `warna2`, `warnaLantai` |

Ruangan (`lab`, `kelas`, `kamar_*`, `ruang_catur`) berukuran lebar 13 m,
dinding belakang di `z = −4.5`, dinding depan di `z = 9`, tinggi 4,2 m.
Opsi ruang yang berlaku untuk semuanya: `warnaDinding`, `warnaLantai`,
`lantai` (`kayu`/`catur`), `dinding` (`bintik`), `lebar`, `belakang`, `depan`,
`tinggi`, `warnaLampu`. Kamera tidak bisa menembus dinding: bila mentok, sudut
pandangnya otomatis melebar.

Ruang gelap (`kamar_gelap`, `ruang_catur`) otomatis membuat layar robot bercahaya.

## 4. Tokoh orang
```json
{"id": "budi", "x": 0, "z": 0.4, "badan": "#6b3fa0", "rambut": "jabrik", "aksi": "ketik", "ekspresi": "senang"}
```
| Kunci | Pilihan |
|---|---|
| `id` | Nama unik (dipakai kamera, efek, `hadap`). `"maskot"` = pakai tampilan maskot. |
| `jenis` | `orang` (bawaan), `anak` (skala 0,72), `robot` (bagian 5) |
| `x`, `z`, `y` | Posisi. `y` untuk berdiri di atas sesuatu (podium ±0,5). |
| `hadap` | Derajat (0 = menghadap +z/kamera bawaan, 90 = ke kanan layar, 180 = membelakangi), `"kamera"`, atau `id` tokoh/benda lain. Bawaan: hampir menghadap kamera. |
| `badan` | Warna badan (bawaan putih) |
| `pakaian` | `jas_lab` (jas putih + kemeja + dasi), `garis` (kaus bergaris) |
| `warnaKemeja`, `warnaDasi`, `warnaGaris` | Detail pakaian |
| `rambut` | `pendek`, `jabrik`, `keriting`, `afro`, `uban`, `sanggul`, `botak` |
| `warnaRambut` | Bawaan coklat (`uban` abu-abu) |
| `topi` | `pet`, `kupluk`, `bucket`, `helm`, `baret`, `mahkota` |
| `warnaTopi`, `lambang`, `warnaLambang`, `warnaSimbol` | Warna topi dan lambang kecil di depan topi (★, ⚡, huruf) |
| `kacamata` | `true` |
| `syal` | Warna syal, mis. `"#d0202a"` |
| `lambangBadan` | Lambang di dada |
| `kulit` | Warna kepala (bawaan putih) |
| `skala` | Perbesar/perkecil tokoh |
| `tangan` | Tangan yang beraksi: `kanan` (bawaan) atau `kiri`, dilihat **dari kamera** saat tokoh menghadap kamera. `tunjuk` menunjuk ke sisi layar itu: benda di kanan layar → `kanan`. |
| `ekspresiBerubah` | `{"pada": 1.5, "jadi": "kaget"}` |
| `bicara` | `true` = mulut bergerak dengan aksi lain |
| `ke`, `mulaiJalan`, `selesaiJalan` | Dengan aksi `jalan`/`lari`: berjalan dari (x,z) ke `[x, z]` antara dua waktu |
| `duduk_di` | `id` kursi: duduk di kursi itu |
| `naik` | `id` perahu/benda: ikut bergerak bersamanya, posisi `x,z` relatif terhadap benda |

## 5. Robot
```json
{"id": "robot", "jenis": "robot", "x": -1.5, "z": -1, "wajah": "senyum", "layar": "#5fe3ff"}
```
| Kunci | Pilihan |
|---|---|
| `wajah` | `datar`, `senyum`, `senang`, `marah`, `kaget`, `sinis`, `sedih`, `fokus`, `statis` (layar semut), `kosong` (layar mati) |
| `teksLayar` | Tulisan pendek di layar menggantikan wajah, mis. `"ERROR"`, `"?"`, `"100%"` |
| `layar` | Warna layar: `#5fe3ff` biru muda (bawaan), `#ffd84a` kuning, `#b18cff` ungu, `#7ee787` hijau, `#ff6b6b` merah |
| `badan`, `warnaTV` | Warna badan (hitam) dan kotak TV (krem) |
| `cahaya` | `true` = layar memancarkan cahaya ke sekitar (otomatis di ruang gelap) |
| `wajahBerubah` | `{"pada": 2.0, "jadi": "marah"}` atau `{"pada": 2.0, "teks": "MATI"}` |
| lainnya | `x`, `z`, `hadap`, `aksi`, `skala`, `ke`, `duduk_di`, `naik`, `tangan`, `muncul`, `hilang` sama seperti orang |

## 6. Aksi dan ekspresi
**`aksi`** (orang dan robot):
`diam`, `bicara` (mulut + tangan bergerak), `lambai`, `tunjuk` (ke samping),
`tunjuk_depan` (ke kamera), `pikir` (tangan di dagu, kepala miring), `garuk`
(menggaruk kepala), `angkat` / `sorak` (kedua tangan ke atas, melompat kecil),
`lompat`, `kaget` (tersentak), `pinggang` (tangan di pinggang), `ketik`
(mengetik, badan condong), `pegang` (tangan di depan memegang sesuatu),
`silang` (tangan bersilang), `tarik` (menarik kabel/benda ke samping), `jalan`,
`lari`, `duduk`, `putar` (berputar di tempat), `angguk`, `geleng`.

**`ekspresi`** (orang): `datar`, `senyum`, `senang` (mata ^^), `kaget`,
`takut`, `sedih`, `marah`, `sinis`, `bingung`, `serius`.

Padanan kalimat → aksi: "menjelaskan" `bicara`/`tunjuk`; "bingung" `garuk` +
`bingung`; "berpikir" `pikir`; "panik" `kaget` + `takut`; "menolak" `silang` +
`sinis`; "berhasil" `sorak` + `senang`; "marah" `pinggang` + `marah`;
"bekerja di komputer" `ketik` (duduk di kursi bila ada meja).

## 7. Benda (`props`)
Setiap benda: `{"id": "…", "jenis": "…", "x": 0, "z": 0, "rot": 0, "skala": 1, …opsi}`.
- `di`: `id` meja/benda alas → diletakkan di atasnya (`x`,`z` relatif terhadap alas).
- `dinding`: `belakang`/`kiri`/`kanan` (hanya di latar ruangan) → menempel di
  dinding pada ketinggian `y` (bawaan 2,2); untuk dinding samping, `x` menjadi
  posisi sepanjang dinding.
- `gerak`: lihat bagian 10. `muncul`/`hilang`: lihat bagian 2.

**Tulisan di benda** (`teks` = string atau daftar baris). Markah:
`!teks` merah, `~~teks~~` dicoret merah, `*teks*` biru. Di papan tulis,
baris berawalan `[kata]` membuat kotak biru di sekitar kata itu.

| `jenis` | Kegunaan dan opsi |
|---|---|
| `meja`, `meja_kayu` | Meja kerja abu/kayu. `lebar` (0,9), `panjang` (1,9), `tinggi` (0,9), `warna`. Alas untuk `di`. |
| `kursi` | Kursi kantor. `warna`. Pakai dengan `duduk_di`. |
| `laptop` | `layar` (warna), `teks`. Taruh `di` meja. |
| `tombol_merah` | Tombol darurat merah di alas bergaris. |
| `cangkir`, `kertas` | Kecil, untuk di atas meja. `kertas.jumlah`. |
| `monitor_dinding` / `layar` | Layar besar. `gaya`: `terminal` (baris kode; `!` merah, `>` hijau, `#` abu), `grafik` (garis naik; `nilai` [0..1]), `hitung` (hitung mundur merah; `hitungDari` detik, `judul`), `teks` (tulisan besar). `teks`, `judul`, `lebar` (2), `tinggi` (1,15), `berdiri` (true = bertiang di lantai), `peringatan`. |
| `papan_peringatan` | Papan kuning bergaris hitam. `teks`. |
| `papan_tulis` | Papan tulis putih. `teks` [baris], `judul`, `lebar` (2,6), `tinggi` (1,5). Di ruangan pakai `dinding`. |
| `papan_gabus` | Papan investigasi: kartu dengan benang merah. `kartu` (teks ≤3 huruf jadi ikon besar, lebih panjang jadi keterangan), `ikon` [per kartu]. |
| `jam_dinding` | `jam` (10,2 = pukul 10.12), `ukuran`. |
| `poster` | Poster berwarna dengan ikon. `ikon`, `teks`, `warna`. |
| `papan_tanda` | Papan bertiang. `teks`, `warnaTeks`, `tinggiTiang` (1,2). |
| `papan_skor` | Papan skor bertiang. `judul`, `baris` [["AI","2096"],["BIRU","1000"]]. |
| `grafik_batang` | Batang 3D yang tumbuh di awal adegan. `nilai` [angka], `label` [teks], `warna` [warna], `tinggiMaks` (1,8), `lamaTumbuh` (1,2). |
| `rak_buku`, `dispenser`, `server`, `tanaman`, `piala`, `podium`, `lampu_meja` | Pengisi ruangan. `lampu_meja.kuat` = terang lampu. |
| `arcade` | Mesin game. `teks` (judul bercahaya), `warna`. |
| `papan_catur` | Papan dan bidak. |
| `ranjang`, `mainan`, `karpet`, `jendela` | Kamar. `mainan.sebar`/`jumlah`; `karpet.gaya`=`spiral`, `warna`, `warna2`; `jendela.malam`. |
| `stopkontak` + `kabel` | `kabel`: `dari` [x,y,z] → `ke` [x,y,z] (koordinat dunia), `colokan` (false), `tebal`. |
| `kotak` | Kardus. `ukuran` [w,h,d], `teks`, `warna`. |
| `pohon`, `tiang_listrik` | Luar ruangan. `pohon.skala`, `warna`. |
| `bulan` | Bulan bercahaya di langit (posisi bawaan jauh di belakang). `ukuran`. |
| `perahu` | Perahu motor. `warna`. Bisa dinaiki (`naik`). |
| `garis_finis` | Spanduk finis. `teks` (FINISH), `lebar`. |

## 8. Kamera
**Otomatis** (dianjurkan):
```json
"kamera": {"fokus": ["maskot", "robot"], "ukuran": "sedang", "gerak": "dorong", "tinggi": "mata", "sudut": 0}
```
| Kunci | Pilihan |
|---|---|
| `fokus` | `id`, daftar `id` (dibingkai bersama), atau titik `[x, y, z]` |
| `ukuran` | `dekat` (wajah dan bahu), `sedang` (seluruh badan), `lebar` (ruang/grup), `sangat_lebar` |
| `gerak` | `diam` (dorongan sangat pelan), `dorong`, `tarik`, `orbit`, `orbit_kiri`, `geser_kanan`, `geser_kiri`, `naik`, `turun`, `ikut` (mengikuti tokoh yang berjalan) |
| `tinggi` | `mata` (bawaan), `atas` (dari atas), `bawah` (dari bawah) |
| `sudut` | Derajat mengitari fokus: 0 = dari depan (+z), 90 = dari kanan, 180 = dari belakang |
| `kekuatan` | Besar gerak (1 bawaan; 1,5 lebih dramatis) |
| `jarak` | Pengali jarak (0,8 = lebih dekat) |
| `goyang` | 1 = goyang tangan halus (kamera genggam) |
| `miring` | Derajat kemiringan (dutch angle) untuk suasana aneh/tegang |
| `fov` | Sudut lensa (38 bawaan) |
| `ruangRumput` | Radius rumput yang dibersihkan di sekitar kamera (1,6) |

**Manual**: `{"dari": [x,y,z], "ke": [x,y,z], "lihat": [x,y,z], "lihatKe": [x,y,z]}`
bergerak halus dari `dari` ke `ke` sambil melihat `lihat` → `lihatKe`.
Pakai untuk bidikan khusus (dari atas danau, dari balik benda).

## 9. Efek
```json
"efek": [{"jenis": "tanda", "ikut": "budi", "teks": "!", "mulai": 0.4}]
```
| `jenis` | Opsi |
|---|---|
| `tanda` | Tanda besar di atas kepala (`!`, `?`, `!!`, `$`). `ikut` (id), `teks`, `warna` (`merah`; bawaan kuning), `mulai`, `selesai`, `ukuran` (0,5), `geser` [x,y,z] |
| `gelembung` | Gelembung kata berisi tulisan pendek. Opsi sama seperti `tanda`; `ukuran` 0,95. |
| `asap` | Asap gelap mengepul. `ikut` atau `posisi` [x,y,z], `geser`, `warna`, `besar`, `tinggi` (3,2), `jumlah`, `angin` [x,z] |
| `api` | Api kecil + cahaya berkedip. `ikut`/`posisi`, `geser` |
| `percikan` | Percikan bunga api. `ikut`/`posisi`, `warna` |
| `konfeti` | Konfeti jatuh (rayakan keberhasilan). `posisi` [x,y,z] pusatnya |
| `jejak` | Jejak air putih di belakang benda yang bergerak (perahu). `ikut`, `lebar`, `panjang` |

`ikut` pada benda yang bergerak membuat efek ikut bergerak; `geser` = posisi
relatif terhadap benda itu (untuk perahu bawaannya di buritan).

## 10. Gerak benda (`gerak` pada props)
| `jenis` | Opsi |
|---|---|
| `lingkaran` | Berputar-putar: `pusat` [x,z], `radius` (3), `putaran` (1 per adegan), `arah` (1/−1), `sudutAwal` |
| `ke` | Pindah ke `ke` [x,z] atau [x,z,y] antara `mulai` dan `selesai` |
| `maju` | Maju lurus ke arah hadapnya: `kecepatan` (m/detik, negatif = mundur) |
| `putar` | Berputar di tempat: `kecepatan` (derajat/detik) |
| `apung` | Terapung naik-turun (otomatis juga dengan `"apung": true`) |

## 11. Lebar bingkai: berapa yang terlihat
Layar vertikal hanya memperlihatkan selebar ±0,56 × tinggi bingkai:

| `ukuran` | Tinggi terlihat | Lebar terlihat | Cocok untuk |
|---|---|---|---|
| `dekat` | ±1,25 m | ±0,7 m | 1 wajah |
| `sedang` | ±3 m | ±1,7 m | 1–2 tokoh berdampingan (jarak x ≤ 1,5) |
| `lebar` | ±5,6 m | ±3,1 m | 3–4 tokoh, papan tulis, grafik |
| `sangat_lebar` | ±11 m | ±6 m | Danau, lapangan |

Bila `fokus` berisi beberapa tokoh yang berjauhan, bingkai otomatis melebar
agar semuanya muat. Tokoh di luar `fokus` bisa terpotong: periksa pratinjau.
Tokoh yang lebih jauh (`z` lebih kecil) tampak lebih kecil dan lebih ke tengah.
