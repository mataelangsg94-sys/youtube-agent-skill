// Penyusun adegan: membaca spesifikasi JSON satu adegan, membangun dunia 3D,
// lalu merender frame pada waktu t. Dipanggil oleh render_adegan.js lewat
// window.bangun(spec) dan window.gambar(t).
import * as THREE from 'three';
import { LATAR, diDinding } from './latar.js';
import { PROPS } from './props.js';
import { buatOrang, buatRobot } from './tokoh.js';
import { acak, clamp, lerp, halus, halus2, rad, kanvas, teksturDari, bahan } from './lib.js';

const q = new URLSearchParams(location.search);
const W = +q.get('w') || 720, H = +q.get('h') || 1280;

const AA = q.get('aa') !== '0';
const BAYANG = q.get('bayang') || 'halus'; // halus | biasa | mati
const renderer = new THREE.WebGLRenderer({ antialias: AA, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = BAYANG !== 'mati';
renderer.shadowMap.type = BAYANG === 'halus' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

let A = null; // keadaan adegan aktif

function buang(scene) {
  if (!scene) return;
  scene.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map && !m.map.userData?.dibagi) m.map.dispose?.(); });
  });
  renderer.renderLists.dispose();
}

// ------------------------------------------------------------ gerak benda
function fungsiGerak(g, posAwal, rotAwal, durasi) {
  if (!g) return null;
  const jenis = g.jenis || (g.ke ? 'ke' : 'apung');
  return (t, obj) => {
    if (jenis === 'lingkaran') {
      const [cx, cz] = g.pusat || [0, 0];
      const r = g.radius ?? 3, arah = g.arah ?? 1;
      const a0 = rad(g.sudutAwal ?? 0);
      const a = a0 + arah * (t / durasi) * (g.putaran ?? 1) * Math.PI * 2;
      obj.position.x = cx + Math.sin(a) * r; obj.position.z = cz + Math.cos(a) * r;
      obj.rotation.y = a + arah * Math.PI / 2;
      obj.rotation.z = -arah * 0.12;
    } else if (jenis === 'ke') {
      const u = halus2(clamp((t - (g.mulai ?? 0)) / Math.max(0.1, (g.selesai ?? durasi) - (g.mulai ?? 0)), 0, 1));
      obj.position.x = lerp(posAwal.x, g.ke[0], u); obj.position.z = lerp(posAwal.z, g.ke[1], u);
      if (g.ke[2] !== undefined) obj.position.y = lerp(posAwal.y, g.ke[2], u);
    } else if (jenis === 'maju') {
      const v = g.kecepatan ?? 1.5;
      obj.position.x = posAwal.x + Math.sin(rotAwal) * v * t; obj.position.z = posAwal.z + Math.cos(rotAwal) * v * t;
    } else if (jenis === 'putar') {
      obj.rotation.y = rotAwal + rad(g.kecepatan ?? 90) * t;
    }
    if (jenis === 'apung' || g.apung) {
      obj.position.y = posAwal.y + Math.sin(t * 2.1) * 0.03;
      obj.rotation.z += Math.sin(t * 1.7) * 0.03; obj.rotation.x = Math.sin(t * 1.3) * 0.02;
    }
  };
}

// ------------------------------------------------------------ efek
function efekAsap(scene, o, posisiSumber) {
  const n = o.jumlah ?? 26, hidup = o.hidup ?? 2.4;
  const puff = [];
  const c = kanvas(128, 128), x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 58, 6, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const tex = teksturDari(c);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(o.warna || '#4a4a50'), transparent: true, depthWrite: false }));
    m.renderOrder = 4;
    scene.add(m); puff.push(m);
  }
  const r = acak(o.seed || 31);
  const acakan = puff.map(() => [r() - 0.5, r() - 0.5, 0.7 + r() * 0.6]);
  return (t) => {
    puff.forEach((m, i) => {
      const fase = ((t / hidup) + i / n) % 1;
      const lahir = t - fase * hidup;
      const p = posisiSumber(Math.max(0, lahir));
      const [ax, az, s] = acakan[i];
      m.position.set(p.x + ax * 0.5 * fase + (o.angin?.[0] ?? 0.4) * fase, p.y + fase * (o.tinggi ?? 3.2), p.z + az * 0.5 * fase + (o.angin?.[1] ?? 0) * fase);
      m.scale.setScalar((0.6 + fase * 2.6) * s * (o.besar ?? 1));
      m.material.opacity = (1 - fase) * 0.8 * clamp(fase * 8, 0, 1);
      m.visible = lahir >= -0.001 || o.sudahMenyala !== false;
    });
  };
}
function efekApi(scene, o, posisiSumber) {
  const g = new THREE.Group(); scene.add(g);
  const bagian = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffc23e : 0xff5a1f, transparent: true, opacity: 0.85, toneMapped: false }));
    g.add(m); bagian.push(m);
  }
  const cahaya = new THREE.PointLight(0xff8a30, 3, 4, 1.5); g.add(cahaya);
  return (t) => {
    g.position.copy(posisiSumber(t));
    bagian.forEach((m, i) => {
      const a = i / bagian.length * Math.PI * 2;
      const f = 0.75 + 0.35 * Math.sin(t * 17 + i * 2.3);
      m.position.set(Math.sin(a) * 0.06, 0.12 * f, Math.cos(a) * 0.06);
      m.scale.set(f, f * (1 + 0.3 * Math.sin(t * 23 + i)), f);
    });
    cahaya.intensity = 2.5 + Math.sin(t * 19) * 0.8;
  };
}
function efekPercikan(scene, o, posisiSumber) {
  const n = 60, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: o.warna || 0xfff2a0, size: 0.06, transparent: true, toneMapped: false }));
  scene.add(pts);
  const r = acak(o.seed || 17), arah = Array.from({ length: n }, () => [r() - 0.5, r() * 0.9, r() - 0.5, r()]);
  return (t) => {
    const s = posisiSumber(t);
    arah.forEach(([x, y, z, f], i) => {
      const u = ((t * 1.6) + f) % 1;
      p[i * 3] = s.x + x * u * 1.6; p[i * 3 + 1] = s.y + y * u * 1.6 - u * u * 0.9; p[i * 3 + 2] = s.z + z * u * 1.6;
    });
    geo.attributes.position.needsUpdate = true;
  };
}
function efekKonfeti(scene, o) {
  const n = 160, pal = [0xe0242c, 0x2b7de9, 0xf2c230, 0x27a35a, 0xff7a1a, 0xffffff];
  const r = acak(o.seed || 23), list = [];
  const pusat = o.posisi || [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.11), new THREE.MeshBasicMaterial({ color: pal[i % pal.length], side: THREE.DoubleSide }));
    scene.add(m); list.push([m, (r() - 0.5) * 6, r() * 4, (r() - 0.5) * 4, r() * 10, 0.6 + r() * 0.8]);
  }
  return (t) => list.forEach(([m, x, y0, z, ph, v]) => {
    const y = 4.5 + y0 - ((t * v) % 6);
    m.position.set(pusat[0] + x + Math.sin(t * 2 + ph) * 0.2, pusat[1] + y, pusat[2] + z);
    m.rotation.set(t * 3 + ph, t * 2 + ph, 0);
  });
}
function teksturTanda(teks, gaya) {
  const c = kanvas(512, 512), x = c.getContext('2d');
  x.lineJoin = 'round';
  if (gaya === 'gelembung') {
    x.fillStyle = '#ffffff'; x.strokeStyle = '#141417'; x.lineWidth = 14;
    x.beginPath(); x.ellipse(256, 220, 230, 170, 0, 0, Math.PI * 2); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(200, 370); x.lineTo(170, 470); x.lineTo(270, 382); x.fill(); x.stroke();
    x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(256, 220, 222, 162, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#141417'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const s = String(teks);
    let u = s.length > 10 ? 64 : 110; x.font = `900 ${u}px Montserrat, Inter, sans-serif`;
    while (x.measureText(s).width > 400 && u > 20) { u -= 4; x.font = `900 ${u}px Montserrat, Inter, sans-serif`; }
    x.fillText(s, 256, 225);
  } else {
    x.font = '900 380px Montserrat, Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 28; x.strokeStyle = '#141417'; x.strokeText(teks, 256, 270);
    x.fillStyle = gaya === 'merah' ? '#e0242c' : '#f2c230'; x.fillText(teks, 256, 270);
  }
  return teksturDari(c);
}
function efekTanda(scene, o, posisiSumber) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: teksturTanda(o.teks || '!', o.jenis === 'gelembung' ? 'gelembung' : o.warna), transparent: true, depthTest: false }));
  s.renderOrder = 50;
  const ukuran = o.ukuran ?? (o.jenis === 'gelembung' ? 0.95 : 0.5);
  scene.add(s);
  return (t) => {
    const muncul = o.mulai ?? 0, u = clamp((t - muncul) / 0.25, 0, 1);
    const p = posisiSumber(t);
    const gb = o.jenis === 'gelembung';
    s.position.set(p.x + (o.geser?.[0] ?? (gb ? 0.62 : 0.34)), p.y + (o.geser?.[1] ?? (gb ? 0.72 : 0.42)) + Math.sin(t * 4) * 0.02, p.z + (o.geser?.[2] ?? 0));
    const pop = u < 1 ? (1 + Math.sin(u * Math.PI) * 0.25) * u : 1;
    s.scale.setScalar(ukuran * pop);
    s.visible = t >= muncul && (o.selesai === undefined || t < o.selesai);
  };
}
function efekJejak(scene, o, posisiPada) {
  const n = 40, geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 2 * 3), idx = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const alpha = new Float32Array(n * 2); for (let i = 0; i < n; i++) { alpha[i * 2] = alpha[i * 2 + 1] = 1 - i / n; }
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'attribute float alpha; varying float va; void main(){ va = alpha; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'varying float va; void main(){ gl_FragColor = vec4(1.0,1.0,1.0, va*0.85); }',
  });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 3; m.frustumCulled = false; scene.add(m);
  const lebar = o.lebar ?? 0.6, panjang = o.panjang ?? 3.0;
  return (t) => {
    for (let i = 0; i < n; i++) {
      const tt = t - (i / (n - 1)) * panjang / 2.0;
      const p = posisiPada(tt), p2 = posisiPada(tt - 0.05);
      const dx = p.x - p2.x, dz = p.z - p2.z, L = Math.hypot(dx, dz) || 1;
      const nx = -dz / L, nz = dx / L, w = lebar * (0.6 + i / n);
      pos.set([p.x + nx * w / 2, 0.03, p.z + nz * w / 2, p.x - nx * w / 2, 0.03, p.z - nz * w / 2], i * 6);
    }
    geo.attributes.position.needsUpdate = true;
  };
}

// ------------------------------------------------------------ kamera
function hitungKamera(spec, cari, info) {
  const k = spec.kamera || {};
  const fov = k.fov ?? 38;
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.05, 900);
  const dur = spec.durasi || 4;
  if (k.dari) {
    const a = new THREE.Vector3(...k.dari), b = new THREE.Vector3(...(k.ke || k.dari));
    const la = new THREE.Vector3(...(k.lihat || [0, 1.2, 0])), lb = new THREE.Vector3(...(k.lihatKe || k.lihat || [0, 1.2, 0]));
    return { cam, update: (t) => { const u = halus2(t / dur); cam.position.lerpVectors(a, b, u); cam.lookAt(new THREE.Vector3().lerpVectors(la, lb, u)); } };
  }
  // pembingkaian otomatis
  const fokus = Array.isArray(k.fokus) && typeof k.fokus[0] === 'string' ? k.fokus : [k.fokus ?? null];
  const titikFokus = (t) => {
    const pts = fokus.map(f => {
      if (Array.isArray(f)) return new THREE.Vector3(...f);
      const o = f ? cari(f) : null;
      if (!o) return new THREE.Vector3(0, 1.1, 0);
      const p = new THREE.Vector3(); o.grup.getWorldPosition(p);
      const ukuran = k.ukuran || 'sedang';
      const tinggi = o.tinggi || 2;
      p.y += ukuran === 'dekat' ? o.kepalaY() - 0.05 : (ukuran === 'sedang' ? tinggi * 0.52 : tinggi * 0.45);
      return p;
    });
    const c = new THREE.Vector3(); pts.forEach(p => c.add(p)); c.divideScalar(pts.length);
    let sebar = 0; pts.forEach(p => { sebar = Math.max(sebar, Math.hypot(p.x - c.x, p.z - c.z) * 2); });
    return { c, sebar };
  };
  const tinggiBingkai = { dekat: 1.25, sedang: 3.0, lebar: 5.6, sangat_lebar: 11 }[k.ukuran || 'sedang'] ?? 3.0;
  const f0 = titikFokus(0);
  let hb = Math.max(tinggiBingkai, (f0.sebar + 1.4) * H / W * 0.95);
  const jarak = (hb / 2) / Math.tan(rad(fov / 2)) * (k.jarak ?? 1);
  const g = k.gerak || 'diam', kuat = k.kekuatan ?? 1;
  const az0 = rad(k.sudut ?? 0);
  const tinggiMode = k.tinggi || 'mata';
  const R = info.ruang;
  return {
    cam, update: (t) => {
      const u = halus2(t / dur);
      const fk = (g === 'ikut' || k.ikut) ? titikFokus(t).c : f0.c;
      let d = jarak, az = az0, naik = 0, geser = 0;
      if (g === 'dorong') d = jarak * lerp(1 + 0.14 * kuat, 1 - 0.1 * kuat, u);
      else if (g === 'tarik') d = jarak * lerp(1 - 0.1 * kuat, 1 + 0.16 * kuat, u);
      else if (g === 'orbit') az = az0 + rad(lerp(-18, 18, u) * kuat);
      else if (g === 'orbit_kiri') az = az0 + rad(lerp(18, -18, u) * kuat);
      else if (g === 'geser_kanan') geser = lerp(-0.6, 0.6, u) * kuat;
      else if (g === 'geser_kiri') geser = lerp(0.6, -0.6, u) * kuat;
      else if (g === 'naik') naik = lerp(-0.3, 0.9, u) * kuat;
      else if (g === 'turun') naik = lerp(0.9, -0.3, u) * kuat;
      else d = jarak * lerp(1.0, 0.96, u); // "diam": tetap ada dorongan sangat pelan
      let y = fk.y + 0.05 + naik;
      if (tinggiMode === 'atas') y = fk.y + d * 0.42 + naik;
      else if (tinggiMode === 'bawah') y = Math.max(0.75, fk.y - d * 0.12 + naik);
      const kanan = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
      cam.position.set(fk.x + Math.sin(az) * d + kanan.x * geser, y, fk.z + Math.cos(az) * d + kanan.z * geser);
      const lihat = fk.clone().add(kanan.clone().multiplyScalar(geser));
      if (R) {
        cam.position.x = clamp(cam.position.x, -R.L / 2 + 0.25, R.L / 2 - 0.25);
        cam.position.z = clamp(cam.position.z, R.zB + 0.25, R.zD - 0.25);
        cam.position.y = clamp(cam.position.y, 0.3, R.T - 0.25);
        // kamera mentok dinding: lebarkan sudut pandang agar bingkai tetap sama
        const nyata = cam.position.distanceTo(lihat);
        const ingin = Math.min(75, 2 * Math.atan((hb / 2) * (d / jarak) / Math.max(0.5, nyata)) * 180 / Math.PI);
        cam.fov = Math.max(fov, ingin); cam.updateProjectionMatrix();
      }
      if (k.goyang) { lihat.x += Math.sin(t * 1.7) * 0.02 * k.goyang; lihat.y += Math.sin(t * 2.3 + 1) * 0.015 * k.goyang; }
      cam.lookAt(lihat);
      if (k.miring) cam.rotation.z += rad(k.miring);
    },
  };
}

// ------------------------------------------------------------ bangun adegan
window.bangun = async (spec) => {
  try { await document.fonts.load('900 40px Montserrat'); } catch (e) { }
  await document.fonts.ready;
  if (A) buang(A.scene);
  const scene = new THREE.Scene();
  const dur = spec.durasi || 4;
  const namaLatar = spec.latar || 'padang';
  if (!LATAR[namaLatar]) throw new Error(`latar tidak dikenal: ${namaLatar}. Pilihan: ${Object.keys(LATAR).join(', ')}`);
  const info = LATAR[namaLatar](scene, { ...(spec.opsiLatar || {}), seed: spec.seed }) || {};
  const objek = {};
  const pembaru = [];

  // benda
  for (const [i, p] of (spec.props || []).entries()) {
    if (!PROPS[p.jenis]) throw new Error(`benda tidak dikenal: ${p.jenis}. Pilihan: ${Object.keys(PROPS).join(', ')}`);
    const P = PROPS[p.jenis](p);
    const id = p.id || `${p.jenis}${i}`;
    if (P.absolut) { scene.add(P.obj); objek[id] = P; continue; }
    if (p.dinding && info.ruang) {
      const D = diDinding(scene, info.ruang, p.jenis, p, p.x ?? 0, p.y ?? 2.2, p.dinding);
      objek[id] = D; if (D.update) pembaru.push(D.update);
      continue;
    }
    let y = p.y ?? 0;
    if (p.di && objek[p.di]) {
      const alas = objek[p.di];
      const pos = alas.obj.position;
      P.obj.position.set(pos.x + (p.x ?? 0), (alas.tinggiAtas ?? 0.9) + (p.y ?? 0), pos.z + (p.z ?? 0));
    } else P.obj.position.set(p.x ?? 0, y, p.z ?? 0);
    P.obj.rotation.y = rad(p.rot ?? 0);
    if (p.skala) P.obj.scale.multiplyScalar(p.skala);
    if (P.langit) P.obj.position.set(p.x ?? -30, p.y ?? 60, p.z ?? -150);
    scene.add(P.obj);
    objek[id] = P;
    const gerak = fungsiGerak(p.gerak, P.obj.position.clone(), P.obj.rotation.y, dur);
    if (gerak) { P.gerak = gerak; pembaru.push((t) => gerak(t, P.obj)); }
    if (P.update) pembaru.push(P.update);
    if (p.muncul !== undefined || p.hilang !== undefined) pembaru.push(aturMuncul(P.obj, p));
  }

  // tokoh
  const tokoh = {};
  const maskot = spec.maskot || {};
  for (const [i, c0] of (spec.tokoh || []).entries()) {
    const c = c0.id === 'maskot' ? { ...maskot, ...c0 } : c0;
    const jenis = c.jenis || (c.id === 'maskot' ? (maskot.jenis || 'orang') : 'orang');
    const opsi = { seed: i * 3 + 1, cahaya: info.gelap, ...c };
    let duduk = null;
    if (c.duduk_di && objek[c.duduk_di]) {
      const kursi = objek[c.duduk_di];
      opsi.aksi = c.aksi && c.aksi !== 'duduk' ? c.aksi : 'duduk';
      opsi.duduk = true; opsi.tinggiDuduk = (kursi.tinggiDuduk ?? 0.55) + 0.02;
      opsi.x = kursi.obj.position.x; opsi.z = kursi.obj.position.z + 0.05;
      duduk = kursi;
    }
    const kendaraan = c.naik ? objek[c.naik] : null;
    if (kendaraan) {
      opsi.duduk = true; opsi.aksi = c.aksi || 'duduk';
      opsi.tinggiDuduk = kendaraan.tinggiDuduk ?? 0.34;
      opsi.x = c.x ?? 0; opsi.z = c.z ?? -0.25; opsi.y = c.y ?? 0;
    }
    const T = jenis === 'robot' ? buatRobot(opsi) : buatOrang({ ...opsi, jenis });
    const id = c.id || `tokoh${i}`;
    if (kendaraan) kendaraan.obj.add(T.grup);
    else scene.add(T.grup);
    if (duduk) T.grup.rotation.y = duduk.obj.rotation.y;
    if (c.skala && jenis !== 'anak') T.grup.scale.setScalar(c.skala);
    T.c = c;
    tokoh[id] = T;
    objek[id] = { obj: T.grup, ...T };
    if (c.muncul !== undefined || c.hilang !== undefined) pembaru.push(aturMuncul(T.grup, c));
  }
  const cari = (id) => tokoh[id] || (objek[id] ? { grup: objek[id].obj, kepalaY: () => 1.6, tinggi: 2 } : null);

  // kamera
  const K = hitungKamera(spec, cari, info);
  if (info.bersihkanRumput) {
    // rumput tidak boleh menutupi lensa: kosongkan sekitar posisi kamera
    const titik = [];
    for (let i = 0; i <= 6; i++) { K.update(dur * i / 6); titik.push(K.cam.position.clone()); }
    info.bersihkanRumput(titik, spec.kamera?.ruangRumput ?? 1.6);
  }
  K.update(0);
  // arah hadap tokoh
  for (const T of Object.values(tokoh)) {
    const h = T.c.hadap;
    if (h === undefined || T.c.naik || T.c.duduk_di) {
      if (h === undefined && !T.c.naik && !T.c.duduk_di && T.st.aksi !== 'jalan' && T.st.aksi !== 'lari') {
        // bawaan: menghadap kamera tapi sedikit miring, terasa alami
        const p = T.grup.position; T.grup.rotation.y = Math.atan2(K.cam.position.x - p.x, K.cam.position.z - p.z) * 0.85;
      }
      if (typeof h === 'number') T.grup.rotation.y = rad(h);
    } else if (typeof h === 'number') T.grup.rotation.y = rad(h);
    else if (h === 'kamera') { const p = T.grup.position; T.grup.rotation.y = Math.atan2(K.cam.position.x - p.x, K.cam.position.z - p.z); }
    else if (tokoh[h] || objek[h]) {
      const tgt = (tokoh[h]?.grup || objek[h].obj).position, p = T.grup.position;
      T.grup.rotation.y = Math.atan2(tgt.x - p.x, tgt.z - p.z) * 0.9;
    }
    T.st.putar0 = T.grup.rotation.y;
  }

  // efek
  for (const e of (spec.efek || [])) {
    const sumber = (t) => {
      if (e.ikut && objek[e.ikut]) {
        const o = objek[e.ikut];
        if (o.gerak) { const dummy = new THREE.Object3D(); dummy.position.copy(o.obj.position); dummy.rotation.copy(o.obj.rotation); o.gerak(t, dummy); dummy.updateMatrixWorld(); return new THREE.Vector3(...(e.geser || [0, 0.8, -0.9])).applyMatrix4(dummy.matrixWorld); }
        o.obj.updateMatrixWorld(true);
        const v = new THREE.Vector3(...(e.geser || [0, (tokoh[e.ikut]?.tinggi ?? 1) + 0.1, 0]));
        if (tokoh[e.ikut]) { const p = new THREE.Vector3(); o.obj.getWorldPosition(p); return p.add(v); }
        return v.applyMatrix4(o.obj.matrixWorld);
      }
      return new THREE.Vector3(...(e.posisi || [0, 1, 0]));
    };
    const posisiPada = (t) => { const o = objek[e.ikut]; if (o?.gerak) { const d = new THREE.Object3D(); d.position.copy(o.obj.position); d.rotation.copy(o.obj.rotation); o.gerak(t, d); return d.position; } return sumber(t); };
    if (e.jenis === 'asap') pembaru.push(efekAsap(scene, e, sumber));
    else if (e.jenis === 'api') pembaru.push(efekApi(scene, e, sumber));
    else if (e.jenis === 'percikan') pembaru.push(efekPercikan(scene, e, sumber));
    else if (e.jenis === 'konfeti') pembaru.push(efekKonfeti(scene, e));
    else if (e.jenis === 'tanda' || e.jenis === 'gelembung') {
      const kepala = (t) => {
        const T = tokoh[e.ikut];
        if (T) { const p = new THREE.Vector3(); T.grup.getWorldPosition(p); p.y += T.kepalaY(); return p; }
        const o = objek[e.ikut]; if (o) { const p = new THREE.Vector3(); o.obj.getWorldPosition(p); p.y += 1.2; return p; }
        return new THREE.Vector3(...(e.posisi || [0, 2, 0]));
      };
      pembaru.push(efekTanda(scene, e, kepala));
    }
    else if (e.jenis === 'jejak') pembaru.push(efekJejak(scene, e, posisiPada));
  }

  if (BAYANG !== 'halus') scene.traverse(o => { if (o.isLight && o.shadow?.mapSize && o.shadow.mapSize.x > 1024) o.shadow.mapSize.set(1024, 1024); });
  A = { scene, info, K, tokoh, objek, pembaru, dur };
  return { ok: true, tokoh: Object.keys(tokoh), benda: Object.keys(objek) };
};

function aturMuncul(obj, c) {
  const skala = obj.scale.clone();
  return (t) => {
    const m = c.muncul ?? -1, h = c.hilang ?? 1e9;
    obj.visible = t >= m && t < h;
    const u = clamp((t - m) / 0.22, 0, 1);
    const pop = u < 1 ? Math.max(0.01, u * (1 + Math.sin(u * Math.PI) * 0.2)) : 1;
    obj.scale.copy(skala).multiplyScalar(pop);
  };
}

window.gambar = (t, mutu = 0.9) => {
  if (!A) throw new Error('panggil bangun() dulu');
  for (const T of Object.values(A.tokoh)) T.update(t, A.dur);
  for (const f of A.pembaru) f(t);
  if (A.info.update) A.info.update(t);
  A.K.update(t);
  renderer.render(A.scene, A.K.cam);
  return renderer.domElement.toDataURL('image/jpeg', mutu);
};

window.cekWebGL = () => !!renderer.getContext();
window.siap = true;
