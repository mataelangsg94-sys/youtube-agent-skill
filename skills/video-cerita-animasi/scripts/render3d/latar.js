// Latar (set) siap pakai. Setiap latar mengisi scene, memasang cahaya, dan
// mengembalikan info { dalamRuang, update? }.
import * as THREE from 'three';
import {
  bahan, mesh, kanvas, teksturDari, acak, rad, teksturBising, kotakBulat, bayangKontak,
} from './lib.js';
import { PROPS } from './props.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- langit
function langit(scene, atas, horizon, bawah) {
  const geo = new THREE.SphereGeometry(400, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(atas) }, h: { value: new THREE.Color(horizon) }, b: { value: new THREE.Color(bawah || horizon) } },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 a; uniform vec3 h; uniform vec3 b; varying vec3 vp;
      void main(){ float y = vp.y; vec3 c = y > 0.0 ? mix(h, a, pow(smoothstep(0.0, 0.55, y), 0.8)) : mix(h, b, smoothstep(0.0, -0.2, y));
      gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = -10;
  scene.add(m);
}

let _awan = null;
function teksturAwan() {
  if (_awan) return _awan;
  const c = kanvas(512, 256), x = c.getContext('2d');
  const r = acak(21);
  for (let i = 0; i < 22; i++) {
    const cx = 90 + r() * 330, cy = 150 - Math.sin((cx - 90) / 330 * Math.PI) * 50 + r() * 20, rr = 40 + r() * 45;
    const g = x.createRadialGradient(cx, cy - rr * 0.3, rr * 0.2, cx, cy, rr);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.75, 'rgba(244,247,252,0.95)'); g.addColorStop(1, 'rgba(225,232,245,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI * 2); x.fill();
  }
  // bawah awan sedikit abu-abu
  x.globalCompositeOperation = 'source-atop';
  const gb = x.createLinearGradient(0, 120, 0, 230); gb.addColorStop(0, 'rgba(190,200,220,0)'); gb.addColorStop(1, 'rgba(170,182,205,0.75)');
  x.fillStyle = gb; x.fillRect(0, 0, 512, 256);
  _awan = teksturDari(c);
  return _awan;
}
function awan(scene, n = 9, seed = 4, gelap = false, tint = 0xffffff) {
  const r = acak(seed);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: teksturAwan(), transparent: true, depthWrite: false, fog: false, color: gelap ? 0x5b6680 : tint, opacity: gelap ? 0.5 : 1 }));
    const a = (r() - 0.5) * Math.PI * 1.3, d = 140 + r() * 80;
    s.position.set(Math.sin(a) * d, 30 + r() * 55, -Math.cos(a) * d);
    s.scale.set(70 + r() * 60, 30 + r() * 22, 1);
    s.renderOrder = -9;
    scene.add(s);
  }
}

// ---------------------------------------------------------------- tanah & rumput
function tanah(scene, warnaDasar, ukuran = 300, seed = 2) {
  const c = teksturBising(512, 512, warnaDasar, 26, seed, { titik: 26000, ukuran: 3 });
  const t = teksturDari(c, { ulang: [ukuran / 6, ukuran / 6] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ukuran, ukuran), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  scene.add(m);
  return m;
}

// Rumput tinggi: ribuan helai tipis (InstancedMesh) yang bergoyang.
function rumput(scene, opsi = {}) {
  const n = opsi.jumlah ?? 18000;
  const lebarArea = opsi.lebar ?? 16, dalamArea = opsi.dalam ?? 18, z0 = opsi.z0 ?? 4;
  const tinggi = opsi.tinggi ?? 0.75;
  const geo = new THREE.PlaneGeometry(0.032, 1, 1, 4);
  geo.translate(0, 0.5, 0);
  const p = geo.attributes.position, col = [];
  const bawah = new THREE.Color(opsi.warnaBawah || '#2e4f1f'), atas = new THREE.Color(opsi.warnaAtas || '#b8c46a');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) * (1 - y * 0.9));
    const c = bawah.clone().lerp(atas, Math.pow(y, 0.8)); col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const waktu = { value: 0 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.waktu = waktu;
    sh.vertexShader = 'uniform float waktu;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float h = position.y;
      vec4 wp0 = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
      float g = sin(waktu*1.6 + wp0.x*0.7 + wp0.z*0.45) * 0.12 + sin(waktu*2.7 + wp0.x*1.3) * 0.04;
      transformed.x += g * h * h;
      transformed.z += g * 0.5 * h * h;`);
  };
  const im = new THREE.InstancedMesh(geo, mat, n);
  im.receiveShadow = true; im.castShadow = false;
  const r = acak(opsi.seed || 8), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const kecuali = opsi.kecuali || [];
  let k = 0;
  for (let i = 0; i < n * 1.5 && k < n; i++) {
    const x = (r() - 0.5) * lebarArea, z = z0 - r() * dalamArea;
    if (kecuali.some(([cx, cz, rr]) => (x - cx) ** 2 + (z - cz) ** 2 < rr * rr)) continue;
    e.set((r() - 0.5) * 0.5, r() * Math.PI, (r() - 0.5) * 0.5); q.setFromEuler(e);
    const s = tinggi * (0.55 + r() * 0.7);
    m4.compose(V3(x, 0, z), q, V3(0.8 + r() * 0.6, s, 1));
    im.setMatrixAt(k++, m4);
  }
  im.count = k;
  scene.add(im);
  const update = (t) => { waktu.value = t; };
  update.bersihkan = (titik, r) => {
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), nol = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m); p.setFromMatrixPosition(m);
      if (titik.some(c => (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < r * r)) im.setMatrixAt(i, nol);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  return update;
}

function bukit(scene, warnaBukit, seed = 3) {
  const r = acak(seed);
  const m = bahan(warnaBukit, { kasar: 1 });
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), m);
    const x = (i - 3) * 38 + (r() - 0.5) * 20, z = -70 - r() * 40;
    b.scale.set(26 + r() * 16, 14 + r() * 14, 20);
    b.position.set(x, -2, z);
    scene.add(b);
  }
}

function hutanCemara(scene, n, seed, opsi = {}) {
  const r = acak(seed);
  for (let i = 0; i < n; i++) {
    const a = (r() - 0.5) * (opsi.sudut ?? 2.4), d = (opsi.jarakMin ?? 22) + r() * (opsi.jarakAcak ?? 18);
    const p = PROPS.pohon({ skala: 0.9 + r() * 0.8, warna: opsi.warna }).obj;
    p.position.set(Math.sin(a) * d + (opsi.x ?? 0), 0, -Math.cos(a) * d + (opsi.z ?? 0));
    scene.add(p);
  }
}

function tiangBaris(scene, z = -14, x0 = -40, n = 6, jarak = 16) {
  let sebelum = null;
  const mk = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
  for (let i = 0; i < n; i++) {
    const t = PROPS.tiang_listrik({});
    t.obj.position.set(x0 + i * jarak, 0, z);
    scene.add(t.obj);
    const ujung = t.ujungKabel.map(p => p.clone().add(t.obj.position));
    if (sebelum) {
      ujung.forEach((u, j) => {
        const a = sebelum[j], b = u, mid = a.clone().lerp(b, 0.5); mid.y -= 0.9;
        const c = new THREE.QuadraticBezierCurve3(a, mid, b);
        scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.018, 4), mk));
      });
    }
    sebelum = ujung;
  }
}

function cahayaLuar(scene, o) {
  const hemi = new THREE.HemisphereLight(o.langit, o.tanah, o.kuatHemi ?? 1.4);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.matahari, o.kuat ?? 2.6);
  sun.position.set(...(o.arah || [6, 12, 8]));
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = o.luasBayang ?? 9;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 60 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  scene.add(sun); scene.add(sun.target);
  return sun;
}

// ---------------------------------------------------------------- latar luar
function padang(scene, o = {}) {
  const w = o.waktu || 'siang';
  const pal = {
    siang: { atas: '#3f78c9', hor: '#cfe1f2', mat: '#fff3df', hemiL: '#cfe3ff', hemiT: '#4d6b2e', kuat: 2.6, bukit: '#26402a', tanah: '#556b2d', ra: '#c9c27a', rb: '#2e4a1e', kabut: '#c3d6e6' },
    sore: { atas: '#3d4d8f', hor: '#f3b27a', mat: '#ffc58a', hemiL: '#f6c7a0', hemiT: '#4a4a2a', kuat: 2.2, bukit: '#2a3324', tanah: '#5a5a2c', ra: '#d8b26a', rb: '#3a3a1e', kabut: '#e2b48e' },
    malam: { atas: '#0c1638', hor: '#3a5487', mat: '#a9c0ff', hemiL: '#5a74b8', hemiT: '#1a2a22', kuat: 1.5, bukit: '#16261e', tanah: '#26382a', ra: '#6f8f86', rb: '#1a2a1e', kabut: '#2a3d63' },
  }[w] || {};
  langit(scene, pal.atas, pal.hor, pal.tanah);
  scene.fog = new THREE.Fog(pal.kabut, 40, 180);
  if (w === 'malam') awan(scene, 5, 6, true);
  else awan(scene, w === 'sore' ? 7 : 10, o.seed || 4, false, w === 'sore' ? 0xf7b99a : 0xffffff);
  tanah(scene, pal.tanah);
  bukit(scene, pal.bukit, o.seed || 3);
  if (o.pohon !== false) hutanCemara(scene, 26, 7, { warna: w === 'malam' ? '#13261a' : '#2c5233', jarakMin: 26 });
  if (o.tiang !== false) tiangBaris(scene, o.zTiang ?? -12);
  const sun = cahayaLuar(scene, { langit: pal.hemiL, tanah: pal.hemiT, matahari: pal.mat, kuat: pal.kuat, kuatHemi: w === 'malam' ? 1.6 : 1.35, arah: w === 'sore' ? [-10, 5, 4] : (w === 'malam' ? [-6, 10, -4] : [5, 12, 7]) });
  let up = () => {};
  if (o.rumput !== false) up = rumput(scene, { warnaAtas: pal.ra, warnaBawah: pal.rb, jumlah: o.jumlahRumput ?? 18000, kecuali: o.kecualiRumput, tinggi: o.tinggiRumput ?? 0.7 });
  if (w === 'malam') {
    const b = PROPS.bulan({}); b.obj.position.set(-30, 60, -150); scene.add(b.obj);
    const r = acak(9); const geo = new THREE.BufferGeometry(); const p = [];
    for (let i = 0; i < 400; i++) { const a = r() * Math.PI * 2, e = 0.15 + r() * 1.2; p.push(Math.cos(a) * Math.cos(e) * 300, Math.sin(e) * 300, Math.sin(a) * Math.cos(e) * 300); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false, fog: false })));
  }
  return { dalamRuang: false, update: up, bersihkanRumput: up.bersihkan, matahari: sun, gelap: w === 'malam' };
}

function danau(scene, o = {}) {
  langit(scene, '#3f78c9', '#d3e4f3', '#8fbfe0');
  scene.fog = new THREE.Fog('#c8dcec', 50, 200);
  awan(scene, 9, 5);
  bukit(scene, '#26402a', 5);
  // tepi pasir & rumput (cincin)
  const pasir = new THREE.Mesh(new THREE.RingGeometry(o.radius ?? 16, (o.radius ?? 16) + 1.6, 64), bahan('#d8b77f', { kasar: 1 }));
  pasir.rotation.x = -Math.PI / 2; pasir.position.y = 0.02; pasir.receiveShadow = true; scene.add(pasir);
  const darat = new THREE.Mesh(new THREE.RingGeometry((o.radius ?? 16) + 1.6, 200, 64), bahan('#3d5a2c', { kasar: 1 }));
  darat.rotation.x = -Math.PI / 2; darat.position.y = 0.03; darat.receiveShadow = true; scene.add(darat);
  hutanCemara(scene, 30, 11, { jarakMin: (o.radius ?? 16) + 3, jarakAcak: 10, sudut: 3.2 });
  // air: tekstur riak bergerak
  const c = kanvas(512, 512), x = c.getContext('2d');
  x.fillStyle = '#4f97cf'; x.fillRect(0, 0, 512, 512);
  const r = acak(13);
  for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.12})`; x.lineWidth = 2 + r() * 3; const xx = r() * 512, yy = r() * 512, w = 20 + r() * 60; x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + w / 2, yy - 6, xx + w, yy); x.stroke(); }
  const t = teksturDari(c, { ulang: [18, 18] });
  const air = new THREE.Mesh(new THREE.CircleGeometry((o.radius ?? 16) + 0.5, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.1, color: 0xbfdcf0 }));
  air.rotation.x = -Math.PI / 2; air.position.y = 0.01; air.receiveShadow = true; scene.add(air);
  const sun = cahayaLuar(scene, { langit: '#d6e8ff', tanah: '#4a7090', matahari: '#fff2dc', kuat: 2.7, arah: [6, 12, 9], luasBayang: 12 });
  return { dalamRuang: false, update: (tt) => { t.offset.set(tt * 0.01, tt * 0.025); }, matahari: sun, air: true };
}

// ---------------------------------------------------------------- ruangan
function ruang(scene, o) {
  const L = o.lebar ?? 13, T = o.tinggi ?? 4.2;
  const zB = -(o.belakang ?? 4.5), zD = o.depan ?? 9, D = zD - zB, zT = (zB + zD) / 2;
  // lantai
  let tLantai;
  if (o.lantai === 'kayu') {
    const c = kanvas(512, 512), x = c.getContext('2d'); const r = acak(4);
    for (let i = 0; i < 8; i++) { x.fillStyle = ['#b3804f', '#a87445', '#bc8a58', '#9f6c3f'][i % 4]; x.fillRect(0, i * 64, 512, 64); x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(0, i * 64, 512, 2); x.fillRect(((r() * 512) | 0), i * 64, 2, 64); }
    tLantai = teksturDari(c, { ulang: [L / 4, D / 4] });
  } else if (o.lantai === 'catur') {
    const c = kanvas(256, 256), x = c.getContext('2d');
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#141418' : '#e9e9ee'; x.fillRect(i * 128, j * 128, 128, 128); }
    tLantai = teksturDari(c, { ulang: [L / 1.6, D / 1.6] });
  } else {
    const c = teksturBising(512, 512, o.warnaLantai || '#d8d8d5', 10, 3, { titik: 6000 }), x = c.getContext('2d');
    x.strokeStyle = 'rgba(0,0,0,0.08)'; x.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
    tLantai = teksturDari(c, { ulang: [L / 2.4, D / 2.4] });
  }
  const lantai = new THREE.Mesh(new THREE.PlaneGeometry(L, D), new THREE.MeshStandardMaterial({ map: tLantai, roughness: o.lantai === 'catur' ? 0.35 : 0.85, color: o.gelap && o.lantai !== 'catur' ? 0x777777 : 0xffffff }));
  lantai.rotation.x = -Math.PI / 2; lantai.position.z = zT; lantai.receiveShadow = true; scene.add(lantai);
  // dinding
  let mDinding;
  if (o.dinding === 'bintik') {
    const c = kanvas(256, 256), x = c.getContext('2d'); x.fillStyle = o.warnaDinding || '#dcd6c4'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = 'rgba(255,255,255,0.6)'; const r = acak(5); for (let i = 0; i < 60; i++) { x.beginPath(); x.arc(r() * 256, r() * 256, 3, 0, 7); x.fill(); }
    mDinding = new THREE.MeshStandardMaterial({ map: teksturDari(c, { ulang: [L / 2, T / 2] }), roughness: 0.95 });
  } else mDinding = new THREE.MeshStandardMaterial({ color: new THREE.Color(o.warnaDinding || '#e9e8e4'), roughness: 0.95 });
  const mk = (w, h, pos, rotY) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mDinding); m.position.set(...pos); m.rotation.y = rotY; m.receiveShadow = true; scene.add(m); return m; };
  mk(L, T, [0, T / 2, zB], 0);
  mk(D, T, [-L / 2, T / 2, zT], Math.PI / 2);
  mk(D, T, [L / 2, T / 2, zT], -Math.PI / 2);
  mk(L, T, [0, T / 2, zD], Math.PI);
  // lis bawah
  const lis = bahan(o.warnaLis || (o.gelap ? '#0d0d12' : '#bdbdb8'));
  [[0, zB + 0.02, L, 0], [-L / 2 + 0.02, zT, D, Math.PI / 2], [L / 2 - 0.02, zT, D, -Math.PI / 2]].forEach(([x, z, w, r]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.03), lis); b.position.set(x, 0.06, z); b.rotation.y = r; scene.add(b); });
  // plafon + panel lampu
  const plafon = new THREE.Mesh(new THREE.PlaneGeometry(L, D), new THREE.MeshStandardMaterial({ color: o.gelap ? 0x15151c : 0xf2f2ef, roughness: 1 }));
  plafon.rotation.x = Math.PI / 2; plafon.position.set(0, T, zT); scene.add(plafon);
  if (o.panelLampu !== false && !o.gelap) {
    for (const px of [-3, 0, 3]) for (const pz of [zB + 1.5, zB + 5, zB + 8.5]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      p.position.set(px, T - 0.02, pz); scene.add(p);
    }
  }
  // cahaya
  if (o.gelap) {
    scene.add(new THREE.HemisphereLight(o.hemiLangit || '#6a70b0', '#241d30', 1.6));
    const d = new THREE.DirectionalLight(o.warnaCahaya || '#9aa5ff', 1.0); d.position.set(-3, 6, 5); d.castShadow = true;
    d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); d.shadow.radius = 4; d.shadow.bias = -0.0005;
    scene.add(d);
    const lampu = new THREE.PointLight(o.warnaLampu || '#ffcf8a', 30, 16, 1.4); lampu.position.set(1.0, T - 0.6, 2.0); scene.add(lampu);
    const lampu2 = new THREE.PointLight(o.warnaLampu2 || '#8f7bff', 10, 12, 1.5); lampu2.position.set(-3, 2.5, zB + 1.2); scene.add(lampu2);
  } else {
    scene.add(new THREE.HemisphereLight('#ffffff', o.warnaPantul || '#b8b4aa', 1.55));
    const d = new THREE.DirectionalLight('#fffaf0', 1.5); d.position.set(3, T + 4, 6); d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048); Object.assign(d.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 30 });
    d.shadow.radius = 6; d.shadow.bias = -0.0004; d.shadow.normalBias = 0.02;
    scene.add(d); scene.add(d.target);
    const isi = new THREE.PointLight('#fff6ea', 6, 14, 1.6); isi.position.set(0, T - 0.4, 2.5); scene.add(isi);
  }
  scene.background = new THREE.Color(o.gelap ? '#0b0b10' : '#e9e8e4');
  return { L, D, T, zB, zD };
}

// tempel benda ke dinding belakang (z = -D/2) dengan x dan tinggi y
function diDinding(scene, R, jenis, opsi, x, y, dinding = 'belakang') {
  const p = PROPS[jenis](opsi);
  if (dinding === 'belakang') p.obj.position.set(x, y, R.zB + 0.03);
  else if (dinding === 'kiri') { p.obj.position.set(-R.L / 2 + 0.03, y, x); p.obj.rotation.y = Math.PI / 2; }
  else { p.obj.position.set(R.L / 2 - 0.03, y, x); p.obj.rotation.y = -Math.PI / 2; }
  scene.add(p.obj);
  return p;
}

function lab(scene, o = {}) {
  const R = ruang(scene, { ...o });
  if (o.isi !== false) {
    diDinding(scene, R, 'monitor_dinding', { gaya: o.gayaMonitor || 'terminal', teks: o.teksMonitor, judul: o.judulMonitor, peringatan: o.peringatan }, o.xMonitor ?? 0.6, 2.45);
    diDinding(scene, R, 'jam_dinding', {}, 3.4, 2.9);
    if (o.papanTulis !== false) diDinding(scene, R, 'papan_tulis', { teks: o.teksPapan || ['  '], judul: o.judulPapan, lebar: 2.2, tinggi: 1.3 }, -3.6, 2.1);
    const rak = PROPS.rak_buku({}); rak.obj.position.set(4.6, 0, R.zB + 0.25); scene.add(rak.obj);
    const d = PROPS.dispenser({}); d.obj.position.set(3.3, 0, R.zB + 0.35); scene.add(d.obj);
    const s = PROPS.server({}); s.obj.position.set(-5.3, 0, R.zB + 0.45); scene.add(s.obj);
    const tn = PROPS.tanaman({}); tn.obj.position.set(-4.6, 0, R.zB + 0.4); scene.add(tn.obj);
  }
  return { dalamRuang: true, ruang: R };
}

function kelas(scene, o = {}) {
  const R = ruang(scene, { ...o });
  diDinding(scene, R, 'papan_tulis', { teks: o.teksPapan || ['ide → hasil'], judul: o.judulPapan, lebar: 3.4, tinggi: 1.9 }, o.xPapan ?? 0.4, 2.1);
  diDinding(scene, R, 'jam_dinding', {}, -2.6, 3.05);
  return { dalamRuang: true, ruang: R };
}

function kamarGelap(scene, o = {}) {
  const R = ruang(scene, { warnaDinding: o.warnaDinding || '#2c2a44', gelap: true, lantai: o.lantai, warnaLantai: '#4a4458', ...o });
  if (o.isi !== false) {
    const k = PROPS.karpet({ gaya: 'spiral', lebar: 3.6 }); k.obj.position.set(0, 0, 0.4); scene.add(k.obj);
    diDinding(scene, R, 'jendela', { malam: true }, -1.2, 2.2);
    diDinding(scene, R, 'jam_dinding', {}, 1.4, 3.0);
    if (o.arcade !== false) { const a = PROPS.arcade({ teks: o.teksArcade }); a.obj.position.set(2.6, 0, R.zB + 0.5); scene.add(a.obj); }
  }
  return { dalamRuang: true, ruang: R, gelap: true };
}

function kamarTidur(scene, o = {}) {
  const R = ruang(scene, { dinding: 'bintik', warnaDinding: '#d9d2bd', lantai: 'kayu', warnaLis: '#a77b4f', panelLampu: false, ...o });
  if (o.isi !== false) {
    const k = PROPS.karpet({ warna: '#d6493f', lebar: 4.2, panjang: 3.4 }); k.obj.position.set(0, 0, 0.6); scene.add(k.obj);
    const b = PROPS.ranjang({}); b.obj.position.set(-2.2, 0, R.zB + 1.35); scene.add(b.obj);
    const m = PROPS.mainan({ sebar: 3.0 }); m.obj.position.set(0.6, 0, 0.8); scene.add(m.obj);
    diDinding(scene, R, 'jendela', { malam: false }, 1.6, 2.2);
  }
  return { dalamRuang: true, ruang: R };
}

function ruangCatur(scene, o = {}) {
  const R = ruang(scene, { warnaDinding: '#18161f', gelap: true, lantai: 'catur', warnaLampu: '#c9a7ff', hemiLangit: '#4b3f7a', ...o });
  return { dalamRuang: true, ruang: R, gelap: true };
}

function studio(scene, o = {}) {
  // latar polos bergradasi (untuk adegan fokus tokoh / grafik)
  const warnaA = o.warna || '#2b3a67', warnaB = o.warna2 || '#0f1630';
  langit(scene, warnaB, warnaA, warnaA);
  const lantai = new THREE.Mesh(new THREE.CircleGeometry(30, 64), bahan(o.warnaLantai || '#2a3358', { kasar: 0.9 }));
  lantai.rotation.x = -Math.PI / 2; lantai.receiveShadow = true; scene.add(lantai);
  scene.fog = new THREE.Fog(warnaA, 10, 40);
  const s = cahayaLuar(scene, { langit: '#dfe6ff', tanah: '#20263f', matahari: '#ffffff', kuat: 2.4, kuatHemi: 1.2, arah: [4, 9, 7] });
  return { dalamRuang: false, matahari: s };
}

export const LATAR = {
  padang, padang_siang: (s, o) => padang(s, { ...o, waktu: 'siang' }), padang_sore: (s, o) => padang(s, { ...o, waktu: 'sore' }),
  malam: (s, o) => padang(s, { ...o, waktu: 'malam' }), danau, lab, kelas, papan_tulis: kelas,
  kamar_gelap: kamarGelap, kamar_tidur: kamarTidur, ruang_catur: ruangCatur, studio,
};
export { diDinding };
