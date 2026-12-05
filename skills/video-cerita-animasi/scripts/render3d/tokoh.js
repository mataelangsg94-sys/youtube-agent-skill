// Tokoh: orang stik (kepala bulat putih, badan kapsul, tangan/kaki garis hitam)
// dan robot berkepala TV tabung. Semua gerak dihitung dari waktu t (detik),
// jadi setiap frame bisa dirender ulang dengan hasil yang sama persis.
import * as THREE from 'three';
import {
  HITAM, bahan, bahanDasar, mesh, kotakBulat, persegiBulat, tabung, kanvas,
  teksturDari, acak, clamp, lerp, halus, halus2, rad, bayangKontak, warna,
} from './lib.js';

const R = 0.3;            // jari-jari kepala orang
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ======================= WAJAH ORANG (tekstur kanvas) =======================
const cacheWajah = new Map();
function wajahOrang(eks, buka, kedip) {
  const key = eks + '|' + buka + '|' + kedip;
  if (cacheWajah.has(key)) return cacheWajah.get(key);
  const S = 512, c = kanvas(S, S), x = c.getContext('2d');
  const k = S / 256;           // semua ukuran ditulis untuk kanvas 256
  x.scale(k, k);
  x.lineCap = 'round'; x.lineJoin = 'round';
  x.strokeStyle = '#141417'; x.fillStyle = '#141417';
  const ex = 44, ey = 116, mx = 128, my = 160;   // mata di 128±44, mulut di 160

  const mataOval = (cx, cy, rx = 8.5, ry = 13) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); };
  const mataBulat = (cx, cy) => {
    x.fillStyle = '#ffffff'; x.lineWidth = 3.5;
    x.beginPath(); x.ellipse(cx, cy, 17, 19, 0, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = '#141417'; x.beginPath(); x.ellipse(cx, cy + 2, 7.5, 9, 0, 0, Math.PI * 2); x.fill();
  };
  const garis = (pts, w = 5) => { x.lineWidth = w; x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.stroke(); };
  const lengkung = (x0, y0, cx, cy, x1, y1, w = 5) => { x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(cx, cy, x1, y1); x.stroke(); };
  const alis = (kiriTurun, kananTurun, tinggi = 0) => {
    // kiriTurun>0 berarti ujung dalam alis turun (marah), <0 naik (sedih/khawatir)
    garis([128 - ex - 15, ey - 26 - tinggi, 128 - ex + 13, ey - 26 - tinggi + kiriTurun], 5);
    garis([128 + ex + 15, ey - 26 - tinggi, 128 + ex - 13, ey - 26 - tinggi + kananTurun], 5);
  };
  const mataNormal = () => {
    if (kedip) { garis([128 - ex - 9, ey + 2, 128 - ex + 9, ey + 2], 5); garis([128 + ex - 9, ey + 2, 128 + ex + 9, ey + 2], 5); }
    else { mataOval(128 - ex, ey); mataOval(128 + ex, ey); }
  };
  const mulutBuka = (w = 15, h = 11) => {
    x.fillStyle = '#3a1418'; x.lineWidth = 4;
    x.beginPath(); x.ellipse(mx, my + 2, w, h, 0, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = '#141417';
  };

  switch (eks) {
    case 'senyum':
      mataNormal();
      if (buka) mulutBuka(14, 9); else lengkung(mx - 20, my - 4, mx, my + 12, mx + 20, my - 4);
      break;
    case 'senang': // mata ^^ dan mulut tertawa
      lengkung(128 - ex - 11, ey + 4, 128 - ex, ey - 12, 128 - ex + 11, ey + 4, 5);
      lengkung(128 + ex - 11, ey + 4, 128 + ex, ey - 12, 128 + ex + 11, ey + 4, 5);
      x.fillStyle = '#3a1418'; x.lineWidth = 4;
      x.beginPath(); x.moveTo(mx - 22, my - 6); x.quadraticCurveTo(mx, my + (buka ? 30 : 24), mx + 22, my - 6); x.closePath(); x.fill(); x.stroke();
      break;
    case 'kaget':
      mataBulat(128 - ex, ey); mataBulat(128 + ex, ey);
      x.fillStyle = '#141417';
      alis(-4, -4, 10);
      mulutBuka(11, buka ? 15 : 12);
      break;
    case 'takut':
      mataBulat(128 - ex, ey); mataBulat(128 + ex, ey);
      x.fillStyle = '#141417';
      alis(-8, -8, 6);
      garis([mx - 20, my, mx - 10, my - 5, mx, my, mx + 10, my - 5, mx + 20, my], 4.5);
      break;
    case 'sedih':
      mataNormal(); alis(-9, -9);
      lengkung(mx - 18, my + 6, mx, my - 8, mx + 18, my + 6);
      break;
    case 'marah':
      mataNormal(); alis(10, 10, -2);
      if (buka) mulutBuka(14, 8); else lengkung(mx - 18, my + 6, mx, my - 6, mx + 18, my + 6);
      break;
    case 'sinis': // kelopak setengah turun, satu alis naik
      x.save();
      x.beginPath(); x.rect(0, ey - 3, 256, 60); x.clip();
      mataOval(128 - ex, ey, 9, 13); mataOval(128 + ex, ey, 9, 13);
      x.restore();
      garis([128 - ex - 12, ey - 3, 128 - ex + 12, ey - 3], 4.5);
      garis([128 + ex - 12, ey - 3, 128 + ex + 12, ey - 3], 4.5);
      garis([128 - ex - 14, ey - 24, 128 - ex + 12, ey - 21], 5);
      lengkung(128 + ex - 14, ey - 24, 128 + ex, ey - 36, 128 + ex + 14, ey - 26, 5);
      garis([mx - 16, my, mx + 14, my - 3], 5);
      break;
    case 'bingung':
      mataNormal();
      garis([128 - ex - 14, ey - 24, 128 - ex + 12, ey - 24], 5);
      lengkung(128 + ex - 14, ey - 28, 128 + ex, ey - 40, 128 + ex + 14, ey - 30, 5);
      garis([mx - 18, my, mx - 8, my - 4, mx + 2, my + 2, mx + 12, my - 3, mx + 18, my], 4.5);
      break;
    case 'serius':
      mataNormal(); alis(5, 5);
      garis([mx - 16, my, mx + 16, my], 5);
      break;
    case 'datar':
    default:
      mataNormal();
      if (buka) mulutBuka(12, 8); else garis([mx - 16, my, mx + 16, my], 5);
  }
  const t = teksturDari(c);
  cacheWajah.set(key, t);
  return t;
}

// Bagian depan bola kepala, UV diproyeksikan datar dari depan.
let _geoWajah = null;
function geoWajah() {
  if (_geoWajah) return _geoWajah;
  const a = rad(75);
  const g = new THREE.SphereGeometry(R * 1.004, 48, 36, Math.PI / 2 - a, 2 * a, rad(12), rad(156));
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + 0.5, p.getY(i) / (2 * R) + 0.5);
  _geoWajah = g;
  return g;
}

// ======================= RAMBUT, TOPI, AKSESORI =======================
function titikDiKepala(teta, phi, r = R) {
  // teta: sudut dari puncak (0 = atas), phi: 0 = depan (+z), naik ke kiri tokoh
  return V3(r * Math.sin(teta) * Math.sin(phi), r * Math.cos(teta), r * Math.sin(teta) * Math.cos(phi));
}

function buatRambut(jenis, col, seed = 7) {
  const g = new THREE.Group();
  if (!jenis || jenis === 'botak') return g;
  const m = bahan(col, { kasar: 0.9 });
  const rnd = acak(seed);
  if (jenis === 'keriting' || jenis === 'uban' || jenis === 'afro') {
    const n = jenis === 'afro' ? 46 : 30;
    const besar = jenis === 'afro' ? 0.13 : (jenis === 'uban' ? 0.075 : 0.092);
    for (let i = 0; i < n; i++) {
      const teta = Math.acos(1 - rnd() * (jenis === 'afro' ? 1.35 : 1.15));
      const phi = rnd() * Math.PI * 2;
      // jangan menutupi dahi/wajah
      const depan = Math.cos(phi) > 0.35 && teta > rad(38);
      if (depan) continue;
      const p = titikDiKepala(teta, phi, R * (jenis === 'afro' ? 1.05 : 0.98));
      const s = mesh(new THREE.SphereGeometry(besar * (0.8 + rnd() * 0.45), 14, 10), m, 0.011);
      s.position.copy(p);
      g.add(s);
    }
  } else if (jenis === 'jabrik') {
    for (let i = 0; i < 16; i++) {
      const teta = rad(5 + rnd() * 60), phi = rnd() * Math.PI * 2;
      if (Math.cos(phi) > 0.5 && teta > rad(40)) continue;
      const p = titikDiKepala(teta, phi, R * 0.92);
      const k = mesh(new THREE.ConeGeometry(0.07, 0.2, 10), m, 0.01);
      k.position.copy(p);
      k.quaternion.setFromUnitVectors(V3(0, 1, 0), p.clone().normalize());
      g.add(k);
    }
  } else { // pendek / sanggul / poni
    const tutup = mesh(new THREE.SphereGeometry(R * 1.035, 36, 20, 0, Math.PI * 2, 0, rad(62)), m, 0.012);
    tutup.rotation.x = rad(-14);
    g.add(tutup);
    if (jenis === 'sanggul') {
      const b = mesh(new THREE.SphereGeometry(0.12, 18, 14), m, 0.012);
      b.position.set(0, R * 1.05, -R * 0.35); g.add(b);
    }
  }
  return g;
}

const cacheLambang = new Map();
function teksturLambang(simbol, latar, depan) {
  const key = simbol + latar + depan;
  if (cacheLambang.has(key)) return cacheLambang.get(key);
  const c = kanvas(128, 128), x = c.getContext('2d');
  x.fillStyle = depan || '#f2c230';
  x.strokeStyle = '#141417'; x.lineWidth = 7;
  x.beginPath(); x.arc(64, 64, 52, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = latar || '#141417';
  x.font = '900 70px Montserrat, Inter, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(simbol, 64, 69);
  const t = teksturDari(c);
  cacheLambang.set(key, t);
  return t;
}
function lambangMesh(simbol, ukuran, warnaDasar, warnaSimbol) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(ukuran, 32),
    new THREE.MeshStandardMaterial({ map: teksturLambang(simbol, warnaSimbol, warnaDasar), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
  return m;
}

function buatTopi(jenis, col, o = {}) {
  const g = new THREE.Group();
  if (!jenis) return g;
  const m = bahan(col, { kasar: 0.85 });
  const gelap = bahan(new THREE.Color(col).multiplyScalar(0.72), { kasar: 0.85 });
  if (jenis === 'pet' || jenis === 'topi') {
    const kubah = mesh(new THREE.SphereGeometry(R * 1.07, 36, 20, 0, Math.PI * 2, 0, rad(70)), m, 0.016);
    kubah.scale.set(1.06, 0.92, 1.06); kubah.rotation.x = rad(-8);
    g.add(kubah);
    const lidah = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 32, 1, false, -Math.PI / 2, Math.PI), gelap, 0.012);
    lidah.scale.set(1.25, 1, 0.9); lidah.position.set(0, R * 0.42, R * 0.78); lidah.rotation.x = rad(10);
    g.add(lidah);
    const kancing = mesh(new THREE.SphereGeometry(0.03, 12, 8), gelap, 0.008);
    kancing.position.set(0, R * 1.0, -0.02); g.add(kancing);
    if (o.lambang) { const l = lambangMesh(o.lambang, 0.07, o.warnaLambang, o.warnaSimbol); l.position.set(0, R * 0.78, R * 0.79); l.rotation.x = rad(-33); g.add(l); }
  } else if (jenis === 'kupluk') {
    const kubah = mesh(new THREE.SphereGeometry(R * 1.08, 36, 20, 0, Math.PI * 2, 0, rad(74)), m, 0.016);
    kubah.scale.set(1.02, 1.1, 1.02); kubah.rotation.x = rad(-12);
    g.add(kubah);
    const lipat = mesh(new THREE.CylinderGeometry(R * 1.1, R * 1.13, 0.11, 36, 1, true), gelap, 0.014);
    lipat.position.set(0, R * 0.36, -0.01); lipat.rotation.x = rad(-12);
    g.add(lipat);
    if (o.lambang) { const l = lambangMesh(o.lambang, 0.055, o.warnaLambang, o.warnaSimbol); l.position.set(0, R * 0.37, R * 1.13); l.rotation.x = rad(-12); g.add(l); }
  } else if (jenis === 'bucket') {
    const kubah = mesh(new THREE.CylinderGeometry(R * 0.78, R * 1.02, R * 0.62, 32, 1, false), m, 0.016);
    kubah.position.set(0, R * 0.78, 0); kubah.rotation.x = rad(-10);
    g.add(kubah);
    const tutup = mesh(new THREE.SphereGeometry(R * 0.78, 28, 10, 0, Math.PI * 2, 0, rad(40)), m, 0.012);
    tutup.position.set(0, R * 0.98, -0.035); tutup.rotation.x = rad(-10); tutup.scale.y = 0.6;
    g.add(tutup);
    const pinggir = mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.45, 0.07, 40, 1, true), gelap, 0.014);
    pinggir.material = gelap.clone(); pinggir.material.side = THREE.DoubleSide;
    pinggir.position.set(0, R * 0.45, 0.02); pinggir.rotation.x = rad(-10);
    g.add(pinggir);
    if (o.lambang) { const l = lambangMesh(o.lambang, 0.06, o.warnaLambang, o.warnaSimbol); l.position.set(0, R * 0.78, R * 0.97); l.rotation.x = rad(-18); g.add(l); }
  } else if (jenis === 'helm') {
    const kubah = mesh(new THREE.SphereGeometry(R * 1.1, 36, 20, 0, Math.PI * 2, 0, rad(80)), bahan(col, { kasar: 0.35 }), 0.016);
    kubah.rotation.x = rad(-10); g.add(kubah);
  } else if (jenis === 'baret') {
    const b = mesh(new THREE.SphereGeometry(R * 1.05, 28, 14), m, 0.014);
    b.scale.set(1.15, 0.38, 1.1); b.position.set(-0.04, R * 0.86, -0.02); b.rotation.z = rad(12);
    g.add(b);
  } else if (jenis === 'mahkota') {
    const b = mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.16, 6, 1, true), bahan('#f2c230', { kasar: 0.3, logam: 0.6 }), 0.012);
    b.material.side = THREE.DoubleSide; b.position.y = R * 1.02; g.add(b);
  }
  return g;
}

function buatKacamata() {
  const g = new THREE.Group();
  const m = bahanDasar('#1b1b1f');
  const lensa = new THREE.MeshStandardMaterial({ color: 0xd8eef7, transparent: true, opacity: 0.25, roughness: 0.1 });
  for (const s of [-1, 1]) {
    const cincin = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 8, 28), m);
    cincin.position.set(s * 0.1, 0.03, R * 0.985); g.add(cincin);
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.066, 24), lensa);
    l.position.set(s * 0.1, 0.03, R * 0.98); g.add(l);
  }
  const jembatan = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 6), m);
  jembatan.rotation.z = Math.PI / 2; jembatan.position.set(0, 0.045, R * 1.0); g.add(jembatan);
  return g;
}

// ======================= POSE TANGAN & KAKI =======================
// Posisi tangan (di ruang badan), per sisi s = +1 (kanan tokoh) / -1 (kiri).
function poseTangan(aksi, s, t, bahu, o) {
  const ayun = Math.sin(t * 2.2 + s) * 0.015;
  const jadi = (h, siku) => ({ h, siku });
  const sisi = o.sisiAksi || 1; // tangan mana yang "aktif"
  const aktif = s === sisi;
  switch (aksi) {
    case 'lambai':
      if (aktif) return jadi(V3(s * 0.46 + Math.sin(t * 9) * 0.09, 1.3, 0.08), V3(s * 0.4, 0.92, 0.04));
      break;
    case 'tunjuk':
      if (aktif) return jadi(V3(s * 0.92, 0.95 + Math.sin(t * 1.5) * 0.02, 0.32), null);
      break;
    case 'tunjuk_depan':
      if (aktif) return jadi(V3(s * 0.3, 0.92, 0.85), null);
      break;
    case 'pikir':
      if (aktif) return jadi(V3(s * 0.06, 0.83, 0.3), V3(s * 0.34, 0.55, 0.3));
      return jadi(V3(s * 0.05, 0.55, 0.27), V3(s * 0.3, 0.5, 0.18));
    case 'garuk':
      if (aktif) return jadi(V3(s * 0.24, 1.42 + Math.sin(t * 12) * 0.03, 0.02), V3(s * 0.48, 1.02, 0.05));
      break;
    case 'angkat':
    case 'sorak':
      return jadi(V3(s * 0.5 + Math.sin(t * 7 + s) * 0.04, 1.42 + Math.sin(t * 7 + s) * 0.04, 0.05), V3(s * 0.45, 0.98, 0.02));
    case 'kaget':
      return jadi(V3(s * 0.42, 1.05 + Math.sin(t * 25) * 0.01, 0.28), V3(s * 0.45, 0.62, 0.12));
    case 'pinggang':
      return jadi(V3(s * 0.2, 0.36, 0.09), V3(s * 0.46, 0.5, -0.02));
    case 'ketik':
      return jadi(V3(s * 0.15, 0.42 + Math.abs(Math.sin(t * 11 + s * 1.7)) * 0.04, 0.55), V3(s * 0.3, 0.38, 0.25));
    case 'pegang':
      return jadi(V3(s * 0.13, 0.52, 0.45), V3(s * 0.3, 0.42, 0.2));
    case 'silang':
      return jadi(V3(-s * 0.16, 0.52, 0.27), V3(s * 0.26, 0.48, 0.24));
    case 'bicara': {
      const f = Math.sin(t * 3.1 + s * 1.3);
      if (aktif) return jadi(V3(s * 0.42, 0.55 + f * 0.08, 0.32), V3(s * 0.36, 0.38, 0.12));
      break;
    }
    case 'tarik': // menarik kabel/benda ke samping
      return jadi(V3(s * 0.25 + 0.55, 0.62, 0.3), V3(s * 0.2 + 0.3, 0.5, 0.25));
    case 'jalan':
    case 'lari': {
      const k = aksi === 'lari' ? 1.8 : 1;
      const f = Math.sin(o.langkah * Math.PI * 2 + (s > 0 ? 0 : Math.PI));
      return jadi(V3(s * 0.32, 0.25 + Math.abs(f) * 0.05 * k, f * 0.25 * k), null);
    }
  }
  return jadi(V3(s * (0.33 + ayun), 0.2, 0.05), V3(s * 0.31, 0.5, 0.0));
}

// ======================= ORANG STIK =======================
export function buatOrang(o = {}) {
  const grup = new THREE.Group();
  const tubuh = new THREE.Group();
  const anak = o.jenis === 'anak';
  const skala = (o.skala || 1) * (anak ? 0.72 : 1);
  grup.scale.setScalar(skala);
  const hipY = 0.62;
  tubuh.position.y = hipY;
  grup.add(tubuh);

  const warnaBadan = o.badan || (o.pakaian === 'jas_lab' ? '#f2f2f0' : '#f2f2f0');
  const mBadan = bahan(warnaBadan, { kasar: 0.75 });
  const badan = mesh(new THREE.CapsuleGeometry(0.2, 0.56, 10, 28), mBadan, 0.017);
  badan.position.y = 0.475;
  tubuh.add(badan);

  // pakaian/aksesori badan
  if (o.pakaian === 'jas_lab') {
    const kemeja = mesh(kotakBulat(0.14, 0.4, 0.06, 0.025), bahan(o.warnaKemeja || '#6f93c9'), 0.008);
    kemeja.position.set(0, 0.62, 0.17); kemeja.rotation.x = rad(-4); tubuh.add(kemeja);
    const dasi = mesh(kotakBulat(0.05, 0.24, 0.03, 0.012), bahan(o.warnaDasi || '#33406b'), 0.006);
    dasi.position.set(0, 0.62, 0.205); tubuh.add(dasi);
    const kerah = new THREE.Mesh(tabung([V3(-0.11, 0.88, 0.13), V3(-0.035, 0.56, 0.2), V3(0, 0.42, 0.205)], 0.008, 10), bahanDasar('#141417'));
    tubuh.add(kerah);
    const kerah2 = kerah.clone(); kerah2.scale.x = -1; tubuh.add(kerah2);
    const saku = mesh(kotakBulat(0.08, 0.05, 0.02, 0.008), bahan('#e4e4e0'), 0.005);
    saku.position.set(-0.1, 0.72, 0.19); tubuh.add(saku);
  } else if (o.pakaian === 'garis') {
    const c = kanvas(64, 128), x = c.getContext('2d');
    x.fillStyle = warnaBadan; x.fillRect(0, 0, 64, 128);
    x.fillStyle = o.warnaGaris || '#2f2f2f';
    for (let i = 0; i < 64; i += 14) x.fillRect(i, 0, 6, 128);
    badan.material = new THREE.MeshStandardMaterial({ map: teksturDari(c), roughness: 0.8 });
  }
  if (o.syal) {
    const s = mesh(new THREE.TorusGeometry(0.17, 0.05, 12, 28), bahan(o.syal), 0.012);
    s.rotation.x = Math.PI / 2; s.position.y = 0.94; tubuh.add(s);
    const ekor = mesh(kotakBulat(0.09, 0.28, 0.04, 0.02), bahan(o.syal), 0.01);
    ekor.position.set(0.08, 0.78, 0.19); ekor.rotation.z = rad(8); tubuh.add(ekor);
  }
  if (o.lambangBadan) {
    const l = lambangMesh(o.lambangBadan, 0.07, o.warnaLambang, o.warnaSimbol);
    l.position.set(0.0, 0.66, 0.205); tubuh.add(l);
  }

  // kepala
  const kepala = new THREE.Group();
  kepala.position.y = 1.12;
  tubuh.add(kepala);
  const bola = mesh(new THREE.SphereGeometry(R, 40, 28), bahan(o.kulit || '#f4f4f2', { kasar: 0.7, pancar: '#ffffff', kuatPancar: 0.16 }), 0.018);
  kepala.add(bola);
  const matWajah = new THREE.MeshStandardMaterial({ map: wajahOrang('datar', false, false), transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, emissive: 0xffffff, emissiveIntensity: 0.16 });
  matWajah.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;'); };
  const wajah = new THREE.Mesh(geoWajah(), matWajah);
  wajah.renderOrder = 2;
  kepala.add(wajah);
  const hiasan = [buatRambut(o.rambut, o.warnaRambut || (o.rambut === 'uban' ? '#a9a9ae' : '#6b4224'), o.seed || 7), buatTopi(o.topi, o.warnaTopi || '#2c6bd6', o)];
  hiasan.forEach(h => { h.traverse(m => { m.castShadow = false; }); kepala.add(h); });
  if (o.kacamata) kepala.add(buatKacamata());

  const mGaris = new THREE.MeshStandardMaterial({ color: 0x151518, roughness: 0.6 });
  const anggota = { tanganKa: null, tanganKi: null, kakiKa: null, kakiKi: null };
  const ujung = {};
  for (const k of Object.keys(anggota)) {
    const u = new THREE.Mesh(new THREE.SphereGeometry(k.startsWith('kaki') ? 0.034 : 0.03, 10, 8), mGaris);
    u.castShadow = true;
    ujung[k] = u;
    (k.startsWith('kaki') ? grup : tubuh).add(u);
  }
  const bayang = bayangKontak(0.42, 0.3, 0.42);
  grup.add(bayang);

  function setTabung(nama, induk, titik, r) {
    if (anggota[nama]) { induk.remove(anggota[nama]); anggota[nama].geometry.dispose(); }
    const m = new THREE.Mesh(tabung(titik, r, 14), mGaris);
    m.castShadow = true;
    induk.add(m);
    anggota[nama] = m;
    ujung[nama].position.copy(titik[titik.length - 1]);
  }

  const st = {
    aksi: o.aksi || 'diam', ekspresi: o.ekspresi || 'datar', bicara: !!o.bicara || o.aksi === 'bicara',
    x0: o.x || 0, z0: o.z || 0, ke: o.ke, putar0: 0,
  };

  function update(t, dur) {
    const aksi = st.aksi;
    let langkah = 0, angkat = 0, condong = 0, putar = 0;
    // posisi (jalan/lari dari x,z ke "ke")
    if ((aksi === 'jalan' || aksi === 'lari') && st.ke) {
      const mulai = o.mulaiJalan ?? 0, selesai = o.selesaiJalan ?? dur;
      const u = clamp((t - mulai) / Math.max(0.1, selesai - mulai), 0, 1);
      const x = lerp(st.x0, st.ke[0], u), z = lerp(st.z0, st.ke[1], u);
      grup.position.x = x; grup.position.z = z;
      const jarak = Math.hypot(st.ke[0] - st.x0, st.ke[1] - st.z0);
      langkah = (u * jarak) / (aksi === 'lari' ? 0.9 : 0.6);
      if (u <= 0 || u >= 1) langkah = 0;
      grup.rotation.y = Math.atan2(st.ke[0] - st.x0, st.ke[1] - st.z0);
      angkat = Math.abs(Math.sin(langkah * Math.PI * 2)) * 0.04;
    } else if (aksi === 'jalan' || aksi === 'lari') {
      langkah = t * (aksi === 'lari' ? 2.6 : 1.6);   // jalan di tempat (kamera ikut)
      angkat = Math.abs(Math.sin(langkah * Math.PI * 2)) * 0.04;
    }
    if (aksi === 'lompat' || aksi === 'sorak') angkat = Math.max(0, Math.sin(t * 6)) * 0.22;
    if (aksi === 'kaget') { const u = clamp(t / 0.35, 0, 1); angkat = Math.sin(u * Math.PI) * 0.18; condong = -0.08 * halus(t / 0.3); }
    if (aksi === 'putar') putar = t * 4;
    if (aksi === 'angguk') kepala.rotation.x = Math.max(0, Math.sin(t * 5)) * 0.25;
    else if (aksi === 'geleng') kepala.rotation.y = Math.sin(t * 7) * 0.3;
    else if (aksi === 'pikir') { kepala.rotation.z = 0.12; kepala.rotation.x = -0.05; }
    else { kepala.rotation.set(Math.sin(t * 0.9) * 0.03, Math.sin(t * 0.6 + 1) * 0.05, Math.sin(t * 0.7) * 0.03); }
    if (aksi === 'putar') grup.rotation.y = st.putar0 + putar;

    // napas & goyang kecil supaya tidak pernah diam total
    const napas = Math.sin(t * 2.0) * 0.008;
    const duduk = aksi === 'duduk' || o.duduk;
    const tinggiDuduk = o.tinggiDuduk ?? 0.5;
    tubuh.position.y = (duduk ? tinggiDuduk : hipY) + angkat + napas;
    tubuh.rotation.x = condong + (aksi === 'ketik' ? 0.08 : 0) + (duduk ? -0.04 : 0);
    tubuh.rotation.z = Math.sin(t * 1.1) * 0.015;

    // tangan
    const ref = { langkah, sisiAksi: o.tangan === 'kiri' ? -1 : 1 };
    for (const s of [1, -1]) {
      const bahu = V3(s * 0.15, 0.74, 0.0);
      const { h, siku } = poseTangan(duduk && aksi === 'duduk' ? 'diam' : aksi, s, t, bahu, ref);
      const tengah = siku || bahu.clone().lerp(h, 0.5).add(V3(s * 0.08, -0.06, 0.02));
      setTabung(s > 0 ? 'tanganKa' : 'tanganKi', tubuh, [bahu, tengah, h], 0.024);
    }
    // kaki (ruang grup)
    for (const s of [1, -1]) {
      const pinggul = V3(s * 0.085, tubuh.position.y + 0.06, 0.0);
      let kaki, lutut;
      if (duduk) {
        lutut = V3(s * 0.11, tinggiDuduk + 0.06, 0.42);
        kaki = V3(s * 0.12, 0.03, 0.5);
      } else {
        const f = Math.sin(langkah * Math.PI * 2 + (s > 0 ? Math.PI : 0));
        const angkatKaki = Math.max(0, -Math.cos(langkah * Math.PI * 2 + (s > 0 ? Math.PI : 0))) * 0.1 * (langkah ? 1 : 0);
        kaki = V3(s * 0.12, 0.03 + angkatKaki, f * 0.22 * (aksi === 'lari' ? 1.4 : 1));
        lutut = pinggul.clone().lerp(kaki, 0.5).add(V3(s * 0.025, 0, 0.04 + angkatKaki * 0.5));
      }
      setTabung(s > 0 ? 'kakiKa' : 'kakiKi', grup, [pinggul, lutut, kaki], 0.026);
    }
    // wajah
    let buka = false;
    if (st.bicara) buka = Math.sin(t * 14) + Math.sin(t * 9.3) > 0.3;
    const siklus = (t + (o.seed || 0) * 0.37) % 3.7;
    const kedip = st.ekspresi !== 'senang' && siklus > 3.55;
    let eks = st.ekspresi;
    if (o.ekspresiBerubah && t >= o.ekspresiBerubah.pada) eks = o.ekspresiBerubah.jadi;
    matWajah.map = wajahOrang(eks, buka, kedip);
  }

  grup.position.set(st.x0, o.y || 0, st.z0);
  update(0, 1);
  return { grup, update, kepalaY: () => (1.12 + 0.62) * skala, tinggi: 2.05 * skala, st, kepala, tubuh };
}

// ======================= LAYAR ROBOT =======================
const cacheLayar = new Map();
function campur(hex, ke, t) { const a = new THREE.Color(hex), b = new THREE.Color(ke); return '#' + a.lerp(b, t).getHexString(); }
function layarRobot(col, wajah, buka, kedip, teks, bingkai = 0) {
  const key = [col, wajah, buka, kedip, teks, bingkai].join('|');
  if (cacheLayar.has(key)) return cacheLayar.get(key);
  const W = 320, H = 232, c = kanvas(W, H), x = c.getContext('2d');
  const terang = campur(col, '#ffffff', 0.45), gelap = campur(col, '#000000', 0.55);
  const g = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.62);
  g.addColorStop(0, campur(col, '#ffffff', 0.18)); g.addColorStop(0.7, col); g.addColorStop(1, gelap);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = campur(col, '#ffffff', 0.7); x.fillStyle = x.strokeStyle;
  x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 9;
  x.shadowColor = '#ffffff'; x.shadowBlur = 10;
  const ex = 62, ey = 96, my = 158, cx = W / 2;
  const L = (pts) => { x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.stroke(); };
  const Q = (x0, y0, qx, qy, x1, y1) => { x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(qx, qy, x1, y1); x.stroke(); };
  const mata = () => {
    if (kedip) { L([cx - ex - 16, ey, cx - ex + 16, ey]); L([cx + ex - 16, ey, cx + ex + 16, ey]); return; }
    for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * ex, ey, 11, 20, 0, 0, Math.PI * 2); x.fill(); }
  };
  if (teks) {
    x.shadowBlur = 14;
    // tulisan sebesar mungkin yang muat di layar (mis. "15%", "ERROR", "?")
    const baris = String(teks).split('\n');
    let u = Math.min(150, (H * 0.62) / baris.length);
    const set = () => { x.font = `900 ${u}px Montserrat, "DejaVu Sans", sans-serif`; };
    set();
    while (u > 18 && Math.max(...baris.map(b => x.measureText(b).width)) > W * 0.8) { u -= 4; set(); }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    baris.forEach((b, i) => x.fillText(b, cx, H / 2 + 4 + (i - (baris.length - 1) / 2) * u * 1.05));
  } else {
    switch (wajah) {
      case 'senyum': case 'senang':
        Q(cx - ex - 20, ey + 10, cx - ex, ey - 22, cx - ex + 20, ey + 10);
        Q(cx + ex - 20, ey + 10, cx + ex, ey - 22, cx + ex + 20, ey + 10);
        if (buka) { x.beginPath(); x.ellipse(cx, my, 26, 16, 0, 0, Math.PI * 2); x.stroke(); }
        else Q(cx - 34, my - 10, cx, my + 22, cx + 34, my - 10);
        break;
      case 'marah':
        L([cx - ex - 24, ey - 22, cx - ex + 18, ey - 4]); L([cx + ex + 24, ey - 22, cx + ex - 18, ey - 4]);
        mata();
        Q(cx - 32, my + 10, cx, my - 14, cx + 32, my + 10);
        break;
      case 'kaget':
        for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * ex, ey, 22, 24, 0, 0, Math.PI * 2); x.stroke(); }
        x.beginPath(); x.ellipse(cx, my + 4, 16, 20, 0, 0, Math.PI * 2); x.stroke();
        break;
      case 'sinis':
        L([cx - ex - 20, ey, cx - ex + 20, ey]); L([cx + ex - 20, ey, cx + ex + 20, ey]);
        L([cx - ex - 18, ey - 26, cx - ex + 18, ey - 20]); L([cx + ex - 18, ey - 20, cx + ex + 18, ey - 30]);
        Q(cx - 30, my, cx + 5, my + 10, cx + 32, my - 10);
        break;
      case 'sedih':
        mata(); Q(cx - 32, my + 12, cx, my - 12, cx + 32, my + 12);
        break;
      case 'fokus':
        x.lineWidth = 12; L([cx - ex - 20, ey, cx - ex + 20, ey]); L([cx + ex - 20, ey, cx + ex + 20, ey]);
        x.lineWidth = 9; L([cx - 24, my, cx + 24, my]);
        break;
      case 'statis': {
        const r = acak(bingkai + 11);
        x.shadowBlur = 0;
        for (let i = 0; i < 1400; i++) { const v = r() * 255 | 0; x.fillStyle = `rgba(${v},${v},${v},0.55)`; x.fillRect(r() * W, r() * H, 4, 3); }
        break;
      }
      case 'kosong': break;
      case 'datar':
      default:
        mata(); if (buka) { x.beginPath(); x.ellipse(cx, my, 22, 12, 0, 0, Math.PI * 2); x.stroke(); } else L([cx - 30, my, cx + 30, my]);
    }
  }
  // garis pindai + kilau kaca
  x.shadowBlur = 0;
  x.fillStyle = 'rgba(0,0,0,0.07)';
  for (let y = 0; y < H; y += 6) x.fillRect(0, y, W, 2);
  const k = x.createLinearGradient(0, 0, W, H);
  k.addColorStop(0, 'rgba(255,255,255,0.22)'); k.addColorStop(0.35, 'rgba(255,255,255,0.0)');
  x.fillStyle = k; x.fillRect(0, 0, W, H);
  const t = teksturDari(c);
  cacheLayar.set(key, t);
  if (cacheLayar.size > 400) cacheLayar.delete(cacheLayar.keys().next().value);
  return t;
}

// ======================= ROBOT KEPALA TV =======================
export function buatRobot(o = {}) {
  const grup = new THREE.Group();
  grup.scale.setScalar(o.skala || 1);
  const tubuh = new THREE.Group();
  tubuh.position.y = 0.62;
  grup.add(tubuh);
  const col = o.layar || '#5fe3ff';
  const mHitam = bahan(o.badan || '#1d1e23', { kasar: 0.42, logam: 0.25 });
  const mKrem = bahan(o.warnaTV || '#e9dfc7', { kasar: 0.62 });

  const badan = mesh(kotakBulat(0.56, 0.62, 0.4, 0.08), mHitam, 0.012);
  badan.position.y = 0.33; tubuh.add(badan);
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), bahanDasar('#e8f6ff'));
    d.position.set(0.17, 0.46 - i * 0.07, 0.2); tubuh.add(d);
  }
  const leher = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 16), mHitam, 0.008);
  leher.position.y = 0.68; tubuh.add(leher);

  const kepala = new THREE.Group();
  kepala.position.y = 0.72; tubuh.add(kepala);
  const tv = mesh(kotakBulat(0.68, 0.52, 0.46, 0.1, 5), mKrem, 0.014);
  tv.position.y = 0.27; kepala.add(tv);
  const belakang = mesh(kotakBulat(0.5, 0.38, 0.22, 0.08), mKrem, 0.012);
  belakang.position.set(0, 0.26, -0.27); kepala.add(belakang);
  // garis-garis ventilasi di samping
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.03, 0.2), bahan('#cbbf9f'));
    v.position.set(s * 0.341, 0.17 + i * 0.06, 0); kepala.add(v);
  }
  const bingkai = new THREE.Mesh(persegiBulat(0.56, 0.41, 0.07), bahan('#2b2e34', { kasar: 0.5 }));
  bingkai.position.set(0, 0.27, 0.231); kepala.add(bingkai);
  const matLayar = new THREE.MeshBasicMaterial({ map: layarRobot(col, o.wajah || 'datar', false, false, o.teksLayar), toneMapped: false });
  const layar = new THREE.Mesh(persegiBulat(0.51, 0.365, 0.06), matLayar);
  layar.position.set(0, 0.27, 0.236); kepala.add(layar);
  // antena
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 8), bahanDasar('#1b1b1f'));
  ant.position.set(0.2, 0.62, -0.04); ant.rotation.z = rad(-12); kepala.add(ant);
  const lampu = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(campur(col, '#ffffff', 0.35)), toneMapped: false }));
  lampu.position.set(0.228, 0.75, -0.04); kepala.add(lampu);
  let cahaya = null;
  if (o.cahaya) {
    cahaya = new THREE.PointLight(new THREE.Color(col), 1.6, 2.4, 1.6);
    cahaya.position.set(0, 0.27, 0.6); kepala.add(cahaya);
  }

  const mGaris = bahan('#1a1b1f', { kasar: 0.4, logam: 0.3 });
  const mTangan = bahan('#2a2b31', { kasar: 0.35, logam: 0.35 });
  const anggota = {};
  const ujung = {};
  for (const k of ['tanganKa', 'tanganKi']) {
    const u = mesh(new THREE.SphereGeometry(0.065, 16, 12), mTangan, 0.008);
    ujung[k] = u; tubuh.add(u);
  }
  for (const s of [1, -1]) {
    const kaki = mesh(kotakBulat(0.17, 0.09, 0.27, 0.035), mHitam, 0.01);
    kaki.position.set(s * 0.14, 0.045, 0.03); grup.add(kaki);
    ujung[s > 0 ? 'kakiKa' : 'kakiKi'] = kaki;
  }
  grup.add(bayangKontak(0.48, 0.34, 0.45));

  function setTabung(nama, induk, titik, r) {
    if (anggota[nama]) { induk.remove(anggota[nama]); anggota[nama].geometry.dispose(); }
    const m = new THREE.Mesh(tabung(titik, r, 14), mGaris);
    m.castShadow = true; induk.add(m); anggota[nama] = m;
    if (ujung[nama] && nama.startsWith('tangan')) ujung[nama].position.copy(titik[titik.length - 1]);
  }

  const st = { aksi: o.aksi || 'diam', wajah: o.wajah || 'datar', layar: col, teks: o.teksLayar, x0: o.x || 0, z0: o.z || 0, ke: o.ke, putar0: 0 };

  function update(t, dur) {
    const aksi = st.aksi;
    let langkah = 0, angkat = 0, putar = 0;
    if ((aksi === 'jalan' || aksi === 'lari') && st.ke) {
      const mulai = o.mulaiJalan ?? 0, selesai = o.selesaiJalan ?? dur;
      const u = clamp((t - mulai) / Math.max(0.1, selesai - mulai), 0, 1);
      grup.position.x = lerp(st.x0, st.ke[0], u); grup.position.z = lerp(st.z0, st.ke[1], u);
      langkah = u > 0 && u < 1 ? u * Math.hypot(st.ke[0] - st.x0, st.ke[1] - st.z0) / 0.55 : 0;
      grup.rotation.y = Math.atan2(st.ke[0] - st.x0, st.ke[1] - st.z0);
    } else if (aksi === 'jalan' || aksi === 'lari') langkah = t * 1.5;
    if (aksi === 'lompat' || aksi === 'sorak') angkat = Math.max(0, Math.sin(t * 6)) * 0.18;
    if (aksi === 'kaget') angkat = Math.sin(clamp(t / 0.35, 0, 1) * Math.PI) * 0.15;
    if (aksi === 'putar') { putar = t * 4; grup.rotation.y = st.putar0 + putar; }
    const duduk = aksi === 'duduk' || o.duduk;
    tubuh.position.y = (duduk ? (o.tinggiDuduk ?? 0.5) : 0.62) + angkat + Math.sin(t * 2.2) * 0.006 + Math.abs(Math.sin(langkah * Math.PI * 2)) * 0.03;
    kepala.rotation.set(Math.sin(t * 0.8) * 0.025, Math.sin(t * 0.55 + 2) * 0.06 + (aksi === 'geleng' ? Math.sin(t * 7) * 0.3 : 0), Math.sin(t * 0.7) * 0.02 + (aksi === 'bingung' ? 0.15 : 0));
    if (aksi === 'angguk') kepala.rotation.x = Math.max(0, Math.sin(t * 5)) * 0.22;

    const ref = { langkah, sisiAksi: o.tangan === 'kiri' ? -1 : 1 };
    for (const s of [1, -1]) {
      const bahu = V3(s * 0.3, 0.56, 0.0);
      let { h, siku } = poseTangan(duduk && aksi === 'duduk' ? 'diam' : aksi, s, t, bahu, ref);
      h = h.clone(); h.x += s * 0.12; // badan robot lebih lebar
      if (aksi === 'diam' || (!siku && aksi !== 'tunjuk' && aksi !== 'tunjuk_depan')) h.y = Math.max(h.y, 0.05);
      const tengah = siku ? siku.clone().add(V3(s * 0.14, 0, 0)) : bahu.clone().lerp(h, 0.5).add(V3(s * 0.08, -0.05, 0.02));
      setTabung(s > 0 ? 'tanganKa' : 'tanganKi', tubuh, [bahu, tengah, h], 0.04);
    }
    for (const s of [1, -1]) {
      const pinggul = V3(s * 0.13, tubuh.position.y + 0.04, 0.0);
      let kaki;
      const k = ujung[s > 0 ? 'kakiKa' : 'kakiKi'];
      if (duduk) { kaki = V3(s * 0.15, 0.09, 0.45); k.position.set(s * 0.15, 0.045, 0.5); }
      else {
        const f = Math.sin(langkah * Math.PI * 2 + (s > 0 ? Math.PI : 0));
        const ang = Math.max(0, -Math.cos(langkah * Math.PI * 2 + (s > 0 ? Math.PI : 0))) * 0.09 * (langkah ? 1 : 0);
        kaki = V3(s * 0.14, 0.09 + ang, f * 0.2);
        k.position.set(s * 0.14, 0.045 + ang, f * 0.2 + 0.03);
      }
      const lutut = pinggul.clone().lerp(kaki, 0.5).add(V3(s * 0.02, 0, 0.05));
      setTabung(s > 0 ? 'kakiKa' : 'kakiKi', grup, [pinggul, lutut, kaki], 0.045);
    }
    // layar
    let wajah = st.wajah, teks = st.teks;
    if (o.wajahBerubah && t >= o.wajahBerubah.pada) { wajah = o.wajahBerubah.jadi || wajah; teks = o.wajahBerubah.teks ?? null; }
    const bicara = !!o.bicara || aksi === 'bicara';
    const buka = bicara && (Math.sin(t * 13) + Math.sin(t * 8.1) > 0.3);
    const kedip = ((t + (o.seed || 0) * 0.53) % 3.3) > 3.17;
    const bingkaiStatis = wajah === 'statis' ? Math.floor(t * 15) % 40 : 0;
    matLayar.map = layarRobot(st.layar, wajah, buka, kedip, teks, bingkaiStatis);
    lampu.material.color.set(campur(st.layar, '#ffffff', 0.25 + 0.2 * Math.sin(t * 4)));
  }

  grup.position.set(st.x0, o.y || 0, st.z0);
  update(0, 1);
  return { grup, update, kepalaY: () => (0.62 + 0.72 + 0.27) * (o.skala || 1), tinggi: 2.0 * (o.skala || 1), st, kepala, tubuh };
}
