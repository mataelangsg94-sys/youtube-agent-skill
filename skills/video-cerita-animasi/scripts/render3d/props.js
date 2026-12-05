// Benda-benda adegan. Setiap fungsi menerima opsi dari JSON adegan dan
// mengembalikan { obj, update? }. Ukuran dalam satuan dunia (orang ±2,05 tinggi).
import * as THREE from 'three';
import {
  bahan, bahanDasar, mesh, kotakBulat, persegiBulat, tabung, kanvas, teksturDari,
  rrect, tulisBaris, acak, rad, bayangKontak, teksturBising, clamp,
} from './lib.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const G = () => new THREE.Group();

function bidangTeks(w, h, gambar, opsi = {}) {
  const pxW = opsi.px || 1024, pxH = Math.round(pxW * h / w);
  const c = kanvas(pxW, pxH), x = c.getContext('2d');
  gambar(x, pxW, pxH);
  const mat = opsi.menyala
    ? new THREE.MeshBasicMaterial({ map: teksturDari(c), toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: teksturDari(c), roughness: opsi.kasar ?? 0.7 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.receiveShadow = !opsi.menyala;
  m.userData.gambarUlang = (fn) => { fn(x, pxW, pxH); mat.map.needsUpdate = true; };
  return m;
}
const baris = (o, cadangan = []) => (o.teks === undefined ? cadangan : (Array.isArray(o.teks) ? o.teks : String(o.teks).split('\n')));

// ---------------------------------------------------------------- perabot
function meja(o) {
  const g = G();
  const p = o.panjang || 1.9, l = o.lebar || 0.9, t = o.tinggi || 0.9;
  const atas = mesh(kotakBulat(p, 0.07, l, 0.025), bahan(o.warna || '#6c7179', { kasar: 0.55 }), 0.012);
  atas.position.y = t; g.add(atas);
  const mk = bahan('#3a3d43', { kasar: 0.4, logam: 0.5 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const k = mesh(new THREE.CylinderGeometry(0.03, 0.03, t, 10), mk, 0.008);
    k.position.set(sx * (p / 2 - 0.1), t / 2, sz * (l / 2 - 0.1)); g.add(k);
  }
  const palang = mesh(new THREE.CylinderGeometry(0.02, 0.02, p - 0.2, 8), mk, 0);
  palang.rotation.z = Math.PI / 2; palang.position.set(0, 0.25, -(l / 2 - 0.1)); g.add(palang);
  g.add(bayangKontak(p * 0.55, l * 0.6, 0.35));
  return { obj: g, tinggiAtas: t + 0.035 };
}
function mejaKayu(o) { return meja({ ...o, warna: o.warna || '#9a6a42' }); }

function kursi(o) {
  const g = G();
  const m = bahan(o.warna || '#20263d', { kasar: 0.8 });
  const dudukan = mesh(kotakBulat(0.55, 0.1, 0.52, 0.045), m, 0.012); dudukan.position.y = 0.52; g.add(dudukan);
  const sandaran = mesh(kotakBulat(0.52, 0.55, 0.09, 0.05), m, 0.012); sandaran.position.set(0, 0.88, -0.24); sandaran.rotation.x = rad(-8); g.add(sandaran);
  const mk = bahan('#2b2c31', { kasar: 0.4, logam: 0.5 });
  const tiang = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.38, 10), mk, 0.006); tiang.position.y = 0.3; g.add(tiang);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    const k = mesh(new THREE.BoxGeometry(0.04, 0.03, 0.3), mk, 0); k.position.set(Math.sin(a) * 0.15, 0.08, Math.cos(a) * 0.15); k.rotation.y = a; g.add(k);
    const r = mesh(new THREE.SphereGeometry(0.035, 8, 6), mk, 0); r.position.set(Math.sin(a) * 0.3, 0.035, Math.cos(a) * 0.3); g.add(r);
  }
  g.add(bayangKontak(0.4, 0.4, 0.3));
  return { obj: g, tinggiDuduk: 0.57 };
}

function laptop(o) {
  const g = G();
  const m = bahan(o.warna || '#c9ccd2', { kasar: 0.35, logam: 0.4 });
  const dasar = mesh(kotakBulat(0.5, 0.025, 0.34, 0.012), m, 0.006); dasar.position.y = 0.0125; g.add(dasar);
  const tutup = G(); tutup.position.set(0, 0.025, -0.16); tutup.rotation.x = rad(-18); g.add(tutup);
  const belakang = mesh(kotakBulat(0.5, 0.34, 0.02, 0.012), m, 0.006); belakang.position.y = 0.17; tutup.add(belakang);
  const layar = bidangTeks(0.46, 0.3, (x, W, H) => {
    x.fillStyle = o.layar || '#2563d6'; x.fillRect(0, 0, W, H);
    const g2 = x.createLinearGradient(0, 0, W, H); g2.addColorStop(0, 'rgba(255,255,255,0.25)'); g2.addColorStop(0.5, 'rgba(255,255,255,0)');
    x.fillStyle = g2; x.fillRect(0, 0, W, H);
    if (o.teks) tulisBaris(x, baris(o), W / 2, H / 2 - (baris(o).length - 1) * H * 0.09, W * 0.85, H * 0.18, { rata: 'center', warna: '#ffffff', berat: 800 });
  }, { menyala: true, px: 512 });
  layar.position.set(0, 0.17, 0.011); tutup.add(layar);
  return { obj: g };
}

function tombolMerah(o) {
  const g = G();
  const c = kanvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#f2c230'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#18181b';
  for (let i = -256; i < 512; i += 48) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 24, 0); x.lineTo(i + 24 + 256, 256); x.lineTo(i + 256, 256); x.fill(); }
  const dasar = mesh(kotakBulat(0.3, 0.07, 0.3, 0.02), new THREE.MeshStandardMaterial({ map: teksturDari(c), roughness: 0.6 }), 0.008);
  dasar.position.y = 0.035; g.add(dasar);
  const kubah = mesh(new THREE.SphereGeometry(0.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), bahan('#e0242c', { kasar: 0.3 }), 0.008);
  kubah.scale.y = 0.55; kubah.position.y = 0.07; g.add(kubah);
  return { obj: g };
}

function cangkir(o) {
  const g = G();
  const m = bahan(o.warna || '#2456c4', { kasar: 0.4 });
  const c = mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.12, 18), m, 0.006); c.position.y = 0.06; g.add(c);
  const p = mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 16, Math.PI), m, 0); p.position.set(0.06, 0.06, 0); p.rotation.z = -Math.PI / 2; g.add(p);
  return { obj: g };
}

function kertas(o) {
  const g = G();
  const r = acak(o.seed || 3);
  for (let i = 0; i < (o.jumlah || 3); i++) {
    const k = mesh(new THREE.BoxGeometry(0.28, 0.006, 0.38), bahan('#f7f7f2'), 0);
    k.position.set((r() - 0.5) * 0.06, 0.004 + i * 0.006, (r() - 0.5) * 0.06); k.rotation.y = (r() - 0.5) * 0.4; g.add(k);
  }
  return { obj: g };
}

// ---------------------------------------------------------------- layar & papan berisi tulisan
function monitorDinding(o) {
  const g = G();
  const w = o.lebar || 2.0, h = o.tinggi || 1.15;
  const bingkai = mesh(kotakBulat(w + 0.1, h + 0.1, 0.08, 0.03), bahan('#1b1c20', { kasar: 0.4 }), 0.01);
  g.add(bingkai);
  const gaya = o.gaya || 'terminal';
  const isi = bidangTeks(w, h, (x, W, H) => {
    x.fillStyle = gaya === 'hitung' ? '#111214' : '#0e1116'; x.fillRect(0, 0, W, H);
    const t = baris(o);
    if (gaya === 'terminal') {
      x.font = `600 ${H * 0.07}px "DejaVu Sans Mono", monospace`; x.textBaseline = 'top';
      (t.length ? t : ['$ ./jalankan.sh', '> memuat...', '> selesai']).forEach((b, i) => {
        let s = String(b), col = '#cfe8d8';
        if (s.startsWith('!')) { col = '#ff5c5c'; s = s.slice(1); }
        if (s.startsWith('#')) col = '#8fa1b3';
        if (s.startsWith('>')) col = '#7ee787';
        x.fillStyle = col; x.fillText(s, W * 0.04, H * 0.08 + i * H * 0.1);
      });
    } else if (gaya === 'grafik') {
      x.fillStyle = '#d6dde6'; x.font = `600 ${H * 0.07}px "DejaVu Sans Mono", monospace`; x.textBaseline = 'top';
      x.fillText(t[0] || 'grafik', W * 0.04, H * 0.06);
      const nilai = o.nilai || [0.2, 0.25, 0.3, 0.45, 0.42, 0.6, 0.72, 0.7, 0.85, 0.9];
      x.strokeStyle = o.warnaGaris || '#6ee7b7'; x.lineWidth = H * 0.012; x.beginPath();
      nilai.forEach((v, i) => { const px = W * 0.06 + i / (nilai.length - 1) * W * 0.88, py = H * 0.9 - v * H * 0.68; i ? x.lineTo(px, py) : x.moveTo(px, py); });
      x.stroke();
    } else if (gaya === 'hitung') {
      gambarHitung(x, W, H, t[0] || '00:10');
    } else {
      tulisBaris(x, t, W / 2, H / 2 - (t.length - 1) * H * 0.09, W * 0.88, H * 0.18, { rata: 'center', warna: '#f4f4f4', berat: 800 });
    }
    x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(0, 0, W, H * 0.45);
  }, { menyala: true });
  isi.position.z = 0.045; g.add(isi);
  let update;
  if (gaya === 'hitung' && o.hitungDari !== undefined) {
    let terakhir = null;
    update = (tt) => {
      const sisa = Math.max(0, Math.ceil(o.hitungDari - tt));
      if (sisa === terakhir) return;
      terakhir = sisa;
      isi.userData.gambarUlang((x, W, H) => gambarHitung(x, W, H, '00:' + String(sisa).padStart(2, '0')));
    };
  }
  function gambarHitung(x, W, H, angka) {
    x.shadowBlur = 0; x.fillStyle = '#111214'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ff5050'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 ${H * 0.09}px Inter, sans-serif`; x.fillText(o.judul || 'SISTEM DIMATIKAN DALAM', W / 2, H * 0.2);
    x.font = `700 ${H * 0.42}px "DejaVu Sans Mono", monospace`;
    x.shadowColor = '#ff2020'; x.shadowBlur = 20;
    x.fillText(angka, W / 2, H * 0.6);
    x.shadowBlur = 0;
  }
  if (o.berdiri) {
    const tiang = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 10), bahan('#2b2c31'), 0.006); tiang.position.set(0, -h / 2 - 0.6, -0.05); g.add(tiang);
    const kaki = mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.05, 20), bahan('#2b2c31'), 0.006); kaki.position.set(0, -h / 2 - 1.2, -0.05); g.add(kaki);
    g.position.y = h / 2 + 1.2;
  }
  if (o.peringatan) {
    const p = papanPeringatan({ teks: o.peringatan }).obj; p.position.set(0, h / 2 + 0.25, 0.02); g.add(p);
  }
  return { obj: g, diDinding: !o.berdiri, update };
}

function papanPeringatan(o) {
  const g = G();
  const t = baris(o, ['PERINGATAN']);
  const w = o.lebar || 1.1, h = o.tinggi || 0.32;
  const p = bidangTeks(w, h, (x, W, H) => {
    x.fillStyle = '#f2c230'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#141417'; x.lineWidth = H * 0.06; x.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
    tulisBaris(x, t, W / 2, H / 2 - (t.length - 1) * H * 0.2, W * 0.86, H * 0.4, { rata: 'center', warna: '#141417', berat: 900 });
  }, { px: 768 });
  g.add(p);
  return { obj: g, diDinding: true };
}

function papanTulis(o) {
  const g = G();
  const w = o.lebar || 2.6, h = o.tinggi || 1.5;
  const bingkai = mesh(kotakBulat(w + 0.08, h + 0.08, 0.05, 0.02), bahan('#b9bcc2', { kasar: 0.4, logam: 0.5 }), 0.008);
  g.add(bingkai);
  const t = baris(o, ['ide → hasil']);
  const isi = bidangTeks(w, h, (x, W, H) => {
    x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, W, H);
    const gl = x.createLinearGradient(0, 0, W, H); gl.addColorStop(0, 'rgba(0,0,0,0.0)'); gl.addColorStop(1, 'rgba(0,0,0,0.05)');
    x.fillStyle = gl; x.fillRect(0, 0, W, H);
    if (o.judul) { x.fillStyle = '#333'; x.font = `500 ${H * 0.06}px Inter, sans-serif`; x.textBaseline = 'top'; x.fillText(o.judul, W * 0.05, H * 0.06); }
    // baris yang diawali [kotak] digambar dalam kotak biru
    const tb = H * 0.17, y0 = H * 0.32;
    t.forEach((b, i) => {
      const yy = y0 + i * tb;
      let s = String(b);
      const kotak = /^\[(.+?)\](.*)$/.exec(s);
      let xx = W * 0.06;
      x.font = `500 ${tb * 0.5}px Inter, sans-serif`; x.textBaseline = 'middle';
      if (kotak) {
        const k = kotak[1]; const lw = x.measureText(k).width + tb * 0.5;
        x.strokeStyle = '#1d4fc4'; x.lineWidth = tb * 0.05; x.strokeRect(xx, yy - tb * 0.38, lw, tb * 0.76);
        x.fillStyle = '#1d4fc4'; x.fillText(k, xx + tb * 0.25, yy);
        xx += lw + tb * 0.15; s = kotak[2];
      }
      // potong per segmen merah/coret
      const seg = s.split(/(~~.+?~~|!\S.*$)/);
      for (const sgm of seg) {
        if (!sgm) continue;
        let col = '#1d3fa8', teks = sgm, coret = false;
        if (sgm.startsWith('~~')) { teks = sgm.slice(2, -2); col = '#c8202a'; coret = true; }
        else if (sgm.startsWith('!')) { teks = sgm.slice(1); col = '#c8202a'; }
        x.fillStyle = col; x.fillText(teks, xx, yy);
        const lw = x.measureText(teks).width;
        if (coret) {
          x.strokeStyle = '#c8202a'; x.lineWidth = tb * 0.05;
          x.beginPath(); x.moveTo(xx - 6, yy - tb * 0.3); x.lineTo(xx + lw + 6, yy + tb * 0.3); x.stroke();
          x.beginPath(); x.moveTo(xx - 6, yy + tb * 0.3); x.lineTo(xx + lw + 6, yy - tb * 0.3); x.stroke();
        }
        xx += lw;
      }
    });
  }, { kasar: 0.35 });
  isi.position.z = 0.03; g.add(isi);
  const baki = mesh(new THREE.BoxGeometry(w * 0.5, 0.03, 0.08), bahan('#b9bcc2'), 0.004); baki.position.set(0, -h / 2 - 0.03, 0.05); g.add(baki);
  ['#1d4fc4', '#c8202a', '#1b1b1f'].forEach((c, i) => {
    const s = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), bahan(c), 0); s.rotation.z = Math.PI / 2; s.position.set(-0.2 + i * 0.16, -h / 2 - 0.005, 0.06); g.add(s);
  });
  return { obj: g, diDinding: true };
}

function papanGabus(o) {
  const g = G();
  const w = o.lebar || 2.6, h = o.tinggi || 1.6;
  const bingkai = mesh(kotakBulat(w + 0.12, h + 0.12, 0.06, 0.02), bahan('#6b4325', { kasar: 0.7 }), 0.01);
  g.add(bingkai);
  const kartu = o.kartu || o.teks || ['?', '?', '?'];
  const isi = bidangTeks(w, h, (x, W, H) => {
    const c = teksturBising(256, 256, '#b97a45', 40, 5, { titik: 5000, ukuran: 2 });
    x.fillStyle = x.createPattern(c, 'repeat'); x.fillRect(0, 0, W, H);
    const r = acak(o.seed || 9);
    const pos = kartu.map((_, i) => {
      const n = kartu.length, kol = Math.min(3, n);
      const cx = W * (0.18 + (i % kol) * (0.64 / Math.max(1, kol - 1 || 1))) + (r() - 0.5) * W * 0.05;
      const cy = H * (0.25 + Math.floor(i / kol) * 0.42) + (r() - 0.5) * H * 0.06 + (i % 2) * H * 0.1;
      return [cx, cy];
    });
    // benang merah dulu (di bawah kartu)
    x.strokeStyle = '#d0202a'; x.lineWidth = W * 0.004;
    for (let i = 0; i < pos.length - 1; i++) { x.beginPath(); x.moveTo(...pos[i]); x.lineTo(...pos[i + 1]); x.stroke(); }
    if (pos.length > 2) { x.beginPath(); x.moveTo(...pos[0]); x.lineTo(...pos[pos.length - 1]); x.stroke(); }
    kartu.forEach((k, i) => {
      const [cx, cy] = pos[i];
      const kw = W * 0.2, kh = H * 0.3;
      x.save(); x.translate(cx, cy); x.rotate((r() - 0.5) * 0.12);
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(-kw / 2 + 8, -kh / 2 + 10, kw, kh);
      x.fillStyle = '#f7f5ef'; x.fillRect(-kw / 2, -kh / 2, kw, kh);
      const pal = ['#2b4c9b', '#3c8d5a', '#c9452f', '#7a3fb0', '#d98d1f'];
      x.fillStyle = pal[i % pal.length]; x.fillRect(-kw / 2 + kw * 0.08, -kh / 2 + kh * 0.07, kw * 0.84, kh * 0.62);
      x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = `900 ${kh * 0.34}px Inter, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      const s = String(k);
      x.fillText(s.length <= 3 ? s : (o.ikon?.[i] || '★'), 0, -kh / 2 + kh * 0.38);
      x.fillStyle = '#333'; x.font = `600 ${kh * 0.11}px Inter, sans-serif`;
      x.fillText(s.length <= 3 ? '' : s, 0, kh * 0.36);
      x.restore();
      x.fillStyle = '#d0202a'; x.beginPath(); x.arc(cx, cy - kh / 2 + 6, W * 0.008, 0, Math.PI * 2); x.fill();
    });
  });
  isi.position.z = 0.032; g.add(isi);
  return { obj: g, diDinding: true };
}

function jamDinding(o) {
  const g = G();
  const r = o.ukuran || 0.28;
  const bingkai = mesh(new THREE.CylinderGeometry(r, r, 0.05, 40), bahan('#1b1c20'), 0.008);
  bingkai.rotation.x = Math.PI / 2; g.add(bingkai);
  const muka = bidangTeks(r * 1.8, r * 1.8, (x, W, H) => {
    x.fillStyle = '#f7f7f5'; x.beginPath(); x.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#222'; x.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.lineWidth = W * 0.02; x.beginPath(); x.moveTo(W / 2 + Math.sin(a) * W * 0.4, H / 2 - Math.cos(a) * W * 0.4); x.lineTo(W / 2 + Math.sin(a) * W * 0.46, H / 2 - Math.cos(a) * W * 0.46); x.stroke(); }
    const jam = o.jam ?? 10.2, a1 = jam / 12 * Math.PI * 2, a2 = (jam % 1) * Math.PI * 2;
    x.lineWidth = W * 0.035; x.beginPath(); x.moveTo(W / 2, H / 2); x.lineTo(W / 2 + Math.sin(a1) * W * 0.25, H / 2 - Math.cos(a1) * W * 0.25); x.stroke();
    x.lineWidth = W * 0.025; x.beginPath(); x.moveTo(W / 2, H / 2); x.lineTo(W / 2 + Math.sin(a2) * W * 0.38, H / 2 - Math.cos(a2) * W * 0.38); x.stroke();
  }, { px: 256 });
  muka.position.z = 0.027;
  muka.material.transparent = true; muka.material.alphaTest = 0.5;
  g.add(muka);
  return { obj: g, diDinding: true };
}

function poster(o) {
  const w = o.lebar || 0.8, h = o.tinggi || 1.0;
  const t = baris(o, ['IDE']);
  const p = bidangTeks(w, h, (x, W, H) => {
    x.fillStyle = o.warna || '#2b4c9b'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffffff'; x.fillRect(W * 0.06, H * 0.05, W * 0.88, H * 0.6);
    x.fillStyle = o.warna || '#2b4c9b'; x.font = `900 ${H * 0.3}px Inter, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(o.ikon || '★', W / 2, H * 0.36);
    tulisBaris(x, t, W / 2, H * 0.8 - (t.length - 1) * H * 0.05, W * 0.86, H * 0.1, { rata: 'center', warna: '#ffffff', berat: 800 });
  }, { px: 512 });
  const g = G(); g.add(p);
  return { obj: g, diDinding: true };
}

function papanTanda(o) { // papan bertiang yang bisa ditancap/dipegang
  const g = G();
  const t = baris(o, ['?']);
  const w = o.lebar || 0.9, h = o.tinggi || 0.55;
  const tiang = mesh(new THREE.CylinderGeometry(0.025, 0.025, o.tinggiTiang ?? 1.2, 8), bahan('#7a5230'), 0.008); tiang.position.y = (o.tinggiTiang ?? 1.2) / 2; g.add(tiang);
  const papan = mesh(kotakBulat(w, h, 0.04, 0.02), bahan('#f4efe2'), 0.012); papan.position.y = (o.tinggiTiang ?? 1.2) + h / 2 - 0.05; g.add(papan);
  const isi = bidangTeks(w * 0.94, h * 0.9, (x, W, H) => {
    x.fillStyle = '#f4efe2'; x.fillRect(0, 0, W, H);
    tulisBaris(x, t, W / 2, H / 2 - (t.length - 1) * H * 0.18, W * 0.9, H * 0.36, { rata: 'center', warna: o.warnaTeks || '#141417', berat: 900 });
  }, { px: 512 });
  isi.position.set(0, papan.position.y, 0.022); g.add(isi);
  return { obj: g };
}

function papanSkor(o) {
  const g = G();
  const rows = o.baris || [['AI', '2096'], ['BIRU', '1000'], ['MERAH', '850']];
  const w = o.lebar || 1.8, h = o.tinggi || 1.1;
  for (const s of [-1, 1]) { const t = mesh(new THREE.BoxGeometry(0.1, 1.3, 0.1), bahan('#6b4325'), 0.008); t.position.set(s * (w / 2 - 0.15), 0.65, -0.02); g.add(t); }
  const bingkai = mesh(kotakBulat(w + 0.12, h + 0.12, 0.08, 0.02), bahan('#5a3a20'), 0.01); bingkai.position.y = 1.3 + h / 2; g.add(bingkai);
  const isi = bidangTeks(w, h, (x, W, H) => {
    x.fillStyle = '#151820'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#e7e7e7'; x.font = `700 ${H * 0.1}px "DejaVu Sans Mono", monospace`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(o.judul || 'SKOR', W / 2, H * 0.13);
    const pal = ['#ffd34d', '#58a6ff', '#ff6b6b', '#7ee787', '#d2a8ff'];
    rows.forEach((r, i) => {
      const y = H * (0.33 + i * 0.2);
      x.textAlign = 'left'; x.fillStyle = pal[i % pal.length]; x.font = `700 ${H * 0.11}px "DejaVu Sans Mono", monospace`;
      x.fillText(String(r[0]), W * 0.08, y);
      x.textAlign = 'right'; x.fillStyle = '#f2f2f2'; x.fillText(String(r[1]), W * 0.92, y);
    });
  }, { menyala: true });
  isi.position.set(0, 1.3 + h / 2, 0.045); g.add(isi);
  return { obj: g };
}

function grafikBatang(o) {
  const g = G();
  const nilai = o.nilai || [0.3, 0.6, 1.0];
  const label = o.label || [];
  const pal = o.warna || ['#58a6ff', '#ffd34d', '#ff6b6b', '#7ee787', '#d2a8ff'];
  const tinggiMaks = o.tinggiMaks || 1.8, lebar = 0.36, jarak = 0.55;
  const maks = Math.max(...nilai);
  nilai.forEach((v, i) => {
    const hh = Math.max(0.05, v / maks * tinggiMaks);
    const b = mesh(kotakBulat(lebar, hh, lebar, 0.04), bahan(pal[i % pal.length], { kasar: 0.5 }), 0.014);
    b.position.set((i - (nilai.length - 1) / 2) * jarak, hh / 2, 0);
    b.userData.tinggiAkhir = hh;
    g.add(b);
    if (label[i] !== undefined) {
      const l = bidangTeks(0.6, 0.22, (x, W, H) => {
        x.clearRect(0, 0, W, H); x.font = `900 ${H * 0.56}px Montserrat, Inter, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
        let u = H * 0.56; while (x.measureText(String(label[i])).width > W * 0.92 && u > 10) { u *= 0.92; x.font = `900 ${u}px Montserrat, Inter, sans-serif`; }
        x.lineJoin = 'round'; x.lineWidth = H * 0.14; x.strokeStyle = '#141417'; x.strokeText(String(label[i]), W / 2, H / 2);
        x.fillStyle = o.warnaLabel || '#ffffff'; x.fillText(String(label[i]), W / 2, H / 2);
      }, { px: 256 });
      l.material.transparent = true;
      l.position.set(b.position.x, hh + 0.16, 0); l.userData.ikut = b; g.add(l);
    }
  });
  // batang tumbuh di awal adegan
  const update = (t) => {
    const u = clamp(t / (o.lamaTumbuh ?? 1.2), 0, 1), e = 1 - Math.pow(1 - u, 3);
    g.children.forEach(c => {
      if (c.userData.tinggiAkhir) { c.scale.y = Math.max(0.02, e); c.position.y = c.userData.tinggiAkhir * e / 2; }
      if (c.userData.ikut) c.position.y = c.userData.ikut.userData.tinggiAkhir * e + 0.16;
    });
  };
  return { obj: g, update };
}

// ---------------------------------------------------------------- ruangan
function rakBuku(o) {
  const g = G();
  const w = o.lebar || 1.4, h = o.tinggi || 2.2, d = 0.4;
  const kayu = bahan('#7a4a26', { kasar: 0.7 });
  for (const s of [-1, 1]) { const p = mesh(new THREE.BoxGeometry(0.05, h, d), kayu, 0.008); p.position.set(s * w / 2, h / 2, 0); g.add(p); }
  const bk = mesh(new THREE.BoxGeometry(w, h, 0.03), kayu, 0); bk.position.set(0, h / 2, -d / 2); g.add(bk);
  const r = acak(o.seed || 4);
  const pal = ['#c0392b', '#2e5aa8', '#e1b12c', '#27845a', '#8e44ad', '#d35400', '#2c3e50', '#16a085'];
  const rak = 5;
  for (let i = 0; i <= rak; i++) {
    const y = i * (h - 0.05) / rak + 0.025;
    const p = mesh(new THREE.BoxGeometry(w, 0.04, d), kayu, 0.006); p.position.set(0, y, 0); g.add(p);
    if (i === rak) continue;
    let x = -w / 2 + 0.06;
    while (x < w / 2 - 0.1) {
      const bw = 0.05 + r() * 0.05, bh = 0.26 + r() * 0.12;
      const b = mesh(new THREE.BoxGeometry(bw, bh, d * 0.75), bahan(pal[(r() * pal.length) | 0]), 0);
      b.position.set(x + bw / 2, y + 0.02 + bh / 2, 0.02); b.rotation.z = r() < 0.08 ? 0.2 : 0;
      g.add(b); x += bw + 0.008;
    }
  }
  return { obj: g };
}

function dispenser() {
  const g = G();
  const badan = mesh(kotakBulat(0.4, 1.0, 0.4, 0.05), bahan('#f2f2f0'), 0.01); badan.position.y = 0.5; g.add(badan);
  const galon = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.45, 20), new THREE.MeshStandardMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.55, roughness: 0.1 }), 0.006);
  galon.position.y = 1.25; g.add(galon);
  return { obj: g };
}

function server(o) {
  const g = G();
  const b = mesh(kotakBulat(0.65, 2.0, 0.6, 0.03), bahan('#202227', { kasar: 0.45 }), 0.01); b.position.y = 1.0; g.add(b);
  const r = acak(o.seed || 2);
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.008, 0.01), bahan('#3a3c44')); s.position.set(0, 0.2 + i * 0.12, 0.305); g.add(s);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: r() < 0.6 ? 0x5dff8a : 0xffb23e }));
    l.position.set(0.22, 0.25 + i * 0.12, 0.31); g.add(l);
  }
  return { obj: g };
}

function arcade(o) {
  const g = G();
  const m = bahan(o.warna || '#1a1c2c', { kasar: 0.5 });
  const badan = mesh(kotakBulat(0.85, 2.0, 0.8, 0.03), m, 0.012); badan.position.y = 1.0; g.add(badan);
  const layar = bidangTeks(0.62, 0.5, (x, W, H) => {
    x.fillStyle = '#05060a'; x.fillRect(0, 0, W, H);
    const pal = ['#ff4d6d', '#ffd34d', '#4dd2ff', '#7ee787', '#b18cff'];
    const r = acak(7); const s = W / 10;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) if (j > 3 + r() * 3) { x.fillStyle = pal[(r() * 5) | 0]; x.fillRect(i * s + 1, j * s * 0.8 + 1, s - 2, s * 0.8 - 2); }
  }, { menyala: true, px: 512 });
  layar.position.set(0, 1.35, 0.401); layar.rotation.x = rad(-8); g.add(layar);
  const judul = bidangTeks(0.8, 0.2, (x, W, H) => {
    x.fillStyle = '#0d0f1a'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffd34d'; x.font = `900 ${H * 0.55}px Montserrat, Inter, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = '#ffb000'; x.shadowBlur = 14; x.fillText(o.teks || 'BLOK MANIA', W / 2, H / 2);
  }, { menyala: true, px: 512 });
  judul.position.set(0, 1.88, 0.401); g.add(judul);
  const panel = mesh(new THREE.BoxGeometry(0.85, 0.06, 0.35), m, 0.008); panel.position.set(0, 1.0, 0.5); panel.rotation.x = rad(12); g.add(panel);
  [['#e0242c', -0.15], ['#2b7de9', 0.05], ['#f2c230', 0.17]].forEach(([c, x]) => { const t = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), bahan(c)); t.position.set(x, 1.05, 0.52); g.add(t); });
  return { obj: g };
}

function papanCatur(o) {
  const g = G();
  const meja = mesh(kotakBulat(0.9, 0.08, 0.9, 0.02), bahan('#7a4a2a'), 0.01); meja.position.y = 0.78; g.add(meja);
  const kaki = mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.78, 12), bahan('#5c3820'), 0.008); kaki.position.y = 0.39; g.add(kaki);
  const papan = bidangTeks(0.72, 0.72, (x, W) => { const s = W / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#d9a066' : '#f3dfbf'; x.fillRect(i * s, j * s, s, s); } }, { px: 512 });
  papan.rotation.x = -Math.PI / 2; papan.position.y = 0.821; g.add(papan);
  const r = acak(o.seed || 5);
  const prof = [V3(0, 0, 0)].concat([[0.035, 0], [0.035, 0.01], [0.018, 0.03], [0.014, 0.06], [0.026, 0.075], [0.0, 0.1]].map(([a, b]) => new THREE.Vector2(a, b)));
  const geo = new THREE.LatheGeometry(prof.slice(1), 16);
  for (let i = 0; i < 14; i++) {
    const p = mesh(geo, bahan(i % 2 ? '#1c1c20' : '#f1ece0', { kasar: 0.3 }), 0.004);
    p.position.set(((r() * 8 | 0) - 3.5) * 0.09, 0.822, ((r() * 8 | 0) - 3.5) * 0.09); p.scale.setScalar(1 + r() * 0.6); g.add(p);
  }
  return { obj: g, tinggiAtas: 0.82 };
}

function ranjang(o) {
  const g = G();
  const kayu = bahan('#b07a44', { kasar: 0.6 });
  const rangka = mesh(kotakBulat(1.5, 0.3, 2.4, 0.04), kayu, 0.01); rangka.position.y = 0.35; g.add(rangka);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const k = mesh(new THREE.BoxGeometry(0.1, 0.35, 0.1), kayu, 0.006); k.position.set(sx * 0.68, 0.17, sz * 1.13); g.add(k); }
  const kepalaRanjang = mesh(kotakBulat(1.55, 0.8, 0.1, 0.04), kayu, 0.01); kepalaRanjang.position.set(0, 0.75, -1.2); g.add(kepalaRanjang);
  const c = kanvas(256, 256), x = c.getContext('2d');
  x.fillStyle = o.warna || '#2f6fd0'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#f2c230';
  const r = acak(3); for (let i = 0; i < 50; i++) { x.beginPath(); x.arc(r() * 256, r() * 256, 4 + r() * 3, 0, 7); x.fill(); }
  const selimut = mesh(kotakBulat(1.55, 0.16, 1.9, 0.07), new THREE.MeshStandardMaterial({ map: teksturDari(c, { ulang: [2, 2] }), roughness: 0.9 }), 0.012);
  selimut.position.set(0, 0.56, 0.22); g.add(selimut);
  const bantal = mesh(kotakBulat(0.9, 0.16, 0.42, 0.07), bahan('#f4f4f0'), 0.01); bantal.position.set(0, 0.6, -0.92); g.add(bantal);
  g.add(bayangKontak(0.9, 1.4, 0.35));
  return { obj: g };
}

function mainan(o) {
  const g = G();
  const r = acak(o.seed || 12);
  const pal = ['#e0242c', '#2b7de9', '#f2c230', '#27a35a', '#ff7a1a'];
  for (let i = 0; i < (o.jumlah || 9); i++) {
    const c = pal[(r() * pal.length) | 0];
    const x = (r() - 0.5) * (o.sebar || 2.4), z = (r() - 0.5) * (o.sebar || 2.4);
    const jenis = r();
    let m;
    if (jenis < 0.35) { m = mesh(new THREE.SphereGeometry(0.1 + r() * 0.08, 16, 12), bahan(c, { kasar: 0.4 }), 0.008); m.position.set(x, 0.14, z); }
    else if (jenis < 0.75) { const s = 0.12 + r() * 0.06; m = mesh(kotakBulat(s, s, s, 0.015), bahan(c), 0.008); m.position.set(x, s / 2, z); m.rotation.y = r() * 3; }
    else {
      m = G(); const b = mesh(kotakBulat(0.3, 0.12, 0.17, 0.04), bahan(c, { kasar: 0.4 }), 0.008); b.position.y = 0.1; m.add(b);
      const k = mesh(kotakBulat(0.15, 0.08, 0.15, 0.03), bahan('#d8eef7', { kasar: 0.2 }), 0.006); k.position.set(-0.02, 0.19, 0); m.add(k);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), bahan('#1b1b1f'), 0); w.rotation.x = Math.PI / 2; w.position.set(sx * 0.09, 0.045, sz * 0.09); m.add(w); }
      m.position.set(x, 0, z); m.rotation.y = r() * 3;
    }
    g.add(m);
  }
  return { obj: g };
}

function karpet(o) {
  const g = G();
  const w = o.lebar || 3, d = o.panjang || 2.2;
  let mat;
  if (o.gaya === 'spiral') {
    const c = kanvas(1024, 1024), x = c.getContext('2d');
    x.fillStyle = o.warna2 || '#4a2a6b'; x.fillRect(0, 0, 1024, 1024);
    x.strokeStyle = o.warna || '#e0b43a'; x.lineWidth = 46;
    for (let r = 40; r < 520; r += 92) { x.beginPath(); x.arc(512, 512, r, 0, Math.PI * 2); x.stroke(); }
    mat = new THREE.MeshStandardMaterial({ map: teksturDari(c), roughness: 0.95, transparent: true });
    const m = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 64), mat);
    m.rotation.x = -Math.PI / 2; m.position.y = 0.006; m.receiveShadow = true; g.add(m);
    // potong lingkaran
    return { obj: g };
  }
  mat = bahan(o.warna || '#d6443f', { kasar: 0.95 });
  const m = mesh(kotakBulat(w, 0.02, d, 0.01), mat, 0); m.position.y = 0.01; m.castShadow = false; g.add(m);
  return { obj: g };
}

function jendela(o) {
  const g = G();
  const w = o.lebar || 1.6, h = o.tinggi || 1.2;
  const malam = o.malam ?? true;
  const pemandangan = bidangTeks(w, h, (x, W, H) => {
    const gr = x.createLinearGradient(0, 0, 0, H);
    if (malam) { gr.addColorStop(0, '#0b1030'); gr.addColorStop(1, '#283a6a'); } else { gr.addColorStop(0, '#6aa7e8'); gr.addColorStop(1, '#cfe6f7'); }
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    if (malam) { x.fillStyle = '#fff8d0'; x.beginPath(); x.arc(W * 0.72, H * 0.25, H * 0.08, 0, 7); x.fill(); const r = acak(2); x.fillStyle = '#fff'; for (let i = 0; i < 40; i++) x.fillRect(r() * W, r() * H * 0.5, 2, 2); }
    x.fillStyle = malam ? '#122014' : '#3c7a3a';
    for (let i = 0; i < 9; i++) { const cx = W * (i / 8), cy = H * 0.78; x.beginPath(); x.arc(cx, cy, H * 0.16, 0, 7); x.fill(); }
    x.fillRect(0, H * 0.8, W, H * 0.2);
  }, { menyala: true, px: 512 });
  pemandangan.position.z = 0.01; g.add(pemandangan);
  const kayu = bahan(o.warna || '#f2f2ef');
  const t = 0.07;
  [[0, h / 2, w + t, t], [0, -h / 2, w + t, t], [-w / 2, 0, t, h], [w / 2, 0, t, h], [0, 0, t * 0.6, h], [0, 0, w, t * 0.6]].forEach(([x, y, ww, hh]) => {
    const b = mesh(new THREE.BoxGeometry(ww, hh, 0.08), kayu, 0.006); b.position.set(x, y, 0.04); g.add(b);
  });
  return { obj: g, diDinding: true };
}

function lampuMeja(o) {
  const g = G();
  const m = bahan('#2b2c31', { kasar: 0.4 });
  const d = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.03, 16), m, 0.006); d.position.y = 0.015; g.add(d);
  const l1 = new THREE.Mesh(tabung([V3(0, 0, 0), V3(0.02, 0.25, -0.03), V3(0.08, 0.42, 0.04)], 0.012, 10), m); g.add(l1);
  const kap = mesh(new THREE.ConeGeometry(0.1, 0.13, 16, 1, true), bahan('#e9c46a', { duaSisi: true }), 0.006); kap.position.set(0.12, 0.42, 0.08); kap.rotation.z = rad(-50); g.add(kap);
  const cahaya = new THREE.PointLight(0xffc27a, o.kuat ?? 2.5, 3.5, 1.5); cahaya.position.set(0.15, 0.35, 0.12); g.add(cahaya);
  return { obj: g };
}

function stopkontak() {
  const g = G();
  const p = mesh(kotakBulat(0.14, 0.2, 0.03, 0.02), bahan('#f4f4f0'), 0.006); g.add(p);
  for (const y of [0.04, -0.04]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), bahanDasar('#333')); l.position.set(0, y, 0.016); g.add(l); }
  return { obj: g, diDinding: true };
}

function tanaman(o) {
  const g = G();
  const pot = mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.32, 18), bahan(o.warna || '#c8643b'), 0.008); pot.position.y = 0.16; g.add(pot);
  const r = acak(o.seed || 6);
  for (let i = 0; i < 9; i++) {
    const d = mesh(new THREE.SphereGeometry(0.1, 10, 8), bahan('#3f8f45'), 0.008);
    d.scale.set(0.6, 1.6, 0.3); const a = r() * Math.PI * 2;
    d.position.set(Math.sin(a) * 0.08, 0.5 + r() * 0.2, Math.cos(a) * 0.08); d.rotation.set((r() - 0.5) * 0.8, a, (r() - 0.5) * 0.8); g.add(d);
  }
  return { obj: g };
}

function piala() {
  const g = G();
  const m = bahan('#f2c230', { kasar: 0.25, logam: 0.7 });
  const prof = [[0.12, 0], [0.12, 0.05], [0.04, 0.08], [0.03, 0.2], [0.06, 0.24], [0.16, 0.32], [0.19, 0.5], [0.17, 0.5]].map(([a, b]) => new THREE.Vector2(a, b));
  const p = mesh(new THREE.LatheGeometry(prof, 24), m, 0.008); g.add(p);
  return { obj: g };
}

function kotak(o) {
  const g = G();
  const s = o.ukuran || [0.5, 0.5, 0.5];
  const b = mesh(kotakBulat(s[0], s[1], s[2], Math.min(...s) * 0.08), bahan(o.warna || '#c9a46b'), 0.01); b.position.y = s[1] / 2; g.add(b);
  if (o.teks) {
    const t = baris(o);
    const l = bidangTeks(s[0] * 0.9, s[1] * 0.6, (x, W, H) => { x.fillStyle = o.warna || '#c9a46b'; x.fillRect(0, 0, W, H); tulisBaris(x, t, W / 2, H / 2 - (t.length - 1) * H * 0.2, W * 0.9, H * 0.4, { rata: 'center', warna: '#141417', berat: 900 }); }, { px: 512 });
    l.position.set(0, s[1] / 2, s[2] / 2 + 0.003); g.add(l);
  }
  return { obj: g };
}

// ---------------------------------------------------------------- luar ruangan
function pohon(o) {
  const g = G();
  const s = o.skala || 1;
  const m = bahan(o.warna || '#2f5a35', { kasar: 0.9 });
  const b = mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.6, 8), bahan('#5a3a22'), 0); b.position.y = 0.3; g.add(b);
  [[1.0, 1.3, 0.9], [0.8, 1.1, 1.6], [0.55, 0.9, 2.2]].forEach(([r, h, y]) => { const k = mesh(new THREE.ConeGeometry(r, h, 10), m, 0.014); k.position.y = y; g.add(k); });
  g.scale.setScalar(s);
  return { obj: g };
}

function tiangListrik(o) {
  const g = G();
  const m = bahan('#4a3a2c', { kasar: 0.9 });
  const t = mesh(new THREE.CylinderGeometry(0.07, 0.09, 7, 8), m, 0.01); t.position.y = 3.5; g.add(t);
  const p = mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), m, 0.008); p.position.y = 6.6; g.add(p);
  return { obj: g, ujungKabel: [V3(-0.7, 6.65, 0), V3(0.7, 6.65, 0), V3(0, 6.95, 0)] };
}

function bulan(o) {
  const g = G();
  const m = new THREE.Mesh(new THREE.SphereGeometry(o.ukuran || 2.2, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfdf6dc, toneMapped: false }));
  g.add(m);
  const c = kanvas(256, 256), x = c.getContext('2d');
  const gr = x.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(255,250,220,0.55)'); gr.addColorStop(1, 'rgba(255,250,220,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: teksturDari(c), transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.setScalar((o.ukuran || 2.2) * 7); g.add(s);
  return { obj: g, langit: true };
}

function perahu(o) {
  const g = G();
  const s = new THREE.Shape();
  s.moveTo(-0.45, -0.9); s.lineTo(0.45, -0.9); s.quadraticCurveTo(0.55, 0.2, 0, 1.0); s.quadraticCurveTo(-0.55, 0.2, -0.45, -0.9);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 16 });
  geo.rotateX(Math.PI / 2); geo.translate(0, 0.28, 0);
  geo.computeVertexNormals();
  const lambung = mesh(geo, bahan(o.warna || '#ff8a2a', { kasar: 0.5 }), 0.014);
  g.add(lambung);
  const dek = mesh(new THREE.BoxGeometry(0.6, 0.04, 1.0), bahan('#e9d3a8', { kasar: 0.8 }), 0.006); dek.position.set(0, 0.31, -0.15); g.add(dek);
  const mesin = mesh(kotakBulat(0.22, 0.3, 0.2, 0.04), bahan('#1b1c20', { kasar: 0.4 }), 0.008); mesin.position.set(0, 0.3, -1.0); g.add(mesin);
  return { obj: g, tinggiDuduk: 0.34 };
}

function garisFinis(o) {
  const g = G();
  const w = o.lebar || 4.5;
  const pal = ['#e0242c', '#2b7de9', '#f2c230', '#27a35a', '#ffffff'];
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 12; i++) { const b = mesh(new THREE.SphereGeometry(0.13, 12, 10), bahan(pal[(i + (sx > 0 ? 2 : 0)) % pal.length], { kasar: 0.35 }), 0.006); b.position.set(sx * w / 2 + Math.sin(i) * 0.05, 0.2 + i * 0.22, Math.cos(i * 2) * 0.05); g.add(b); }
  }
  const spanduk = bidangTeks(w, 0.55, (x, W, H) => {
    x.fillStyle = '#c8202a'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffffff'; x.font = `900 ${H * 0.6}px Montserrat, Inter, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.teks || 'FINISH', W / 2, H / 2 + 2);
  }, { px: 1024 });
  spanduk.material.side = THREE.DoubleSide;
  spanduk.position.y = 2.75; g.add(spanduk);
  return { obj: g };
}

function podium() {
  const g = G();
  [[0, 0.6, '1'], [-0.75, 0.4, '2'], [0.75, 0.25, '3']].forEach(([x, h, n]) => {
    const b = mesh(kotakBulat(0.7, h, 0.6, 0.03), bahan('#f2f2ef'), 0.01); b.position.set(x, h / 2, 0); g.add(b);
    const l = bidangTeks(0.3, 0.2, (c, W, H) => { c.fillStyle = '#f2f2ef'; c.fillRect(0, 0, W, H); c.fillStyle = '#c8202a'; c.font = `900 ${H * 0.8}px Inter`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, W / 2, H / 2); }, { px: 128 });
    l.position.set(x, h / 2, 0.302); g.add(l);
  });
  return { obj: g };
}

function kabel(o) {
  // kabel dari titik "dari" ke "ke" (koordinat dunia), melendut ke lantai
  const a = V3(...o.dari), b = V3(...o.ke);
  const mid = a.clone().lerp(b, 0.5); mid.y = Math.min(a.y, b.y, 0.04);
  const pts = [a, a.clone().lerp(mid, 0.6).setY(Math.max(0.03, (a.y + mid.y) * 0.3)), mid, b.clone().lerp(mid, 0.6).setY(Math.max(0.03, (b.y + mid.y) * 0.3)), b];
  const m = new THREE.Mesh(tabung(pts, o.tebal || 0.025, 40), bahan('#18181b', { kasar: 0.5 }));
  m.castShadow = true;
  const g = G(); g.add(m);
  if (o.colokan !== false) { const c = mesh(kotakBulat(0.08, 0.12, 0.06, 0.015), bahan('#f0f0ea'), 0.006); c.position.copy(b); g.add(c); }
  return { obj: g, absolut: true };
}

export const PROPS = {
  meja, meja_kayu: mejaKayu, kursi, laptop, tombol_merah: tombolMerah, cangkir, kertas,
  monitor_dinding: monitorDinding, layar: monitorDinding, papan_peringatan: papanPeringatan,
  papan_tulis: papanTulis, papan_gabus: papanGabus, jam_dinding: jamDinding, poster,
  papan_tanda: papanTanda, papan_skor: papanSkor, grafik_batang: grafikBatang,
  rak_buku: rakBuku, dispenser, server, arcade, papan_catur: papanCatur, ranjang, mainan,
  karpet, jendela, lampu_meja: lampuMeja, stopkontak, tanaman, piala, kotak,
  pohon, tiang_listrik: tiangListrik, bulan, perahu, garis_finis: garisFinis, podium, kabel,
};
