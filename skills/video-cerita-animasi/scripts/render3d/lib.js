// Alat bantu bersama: geometri, bahan (material), garis tepi, tekstur kanvas.
import * as THREE from 'three';

export const HITAM = 0x141417;

// ---------- angka acak yang bisa diulang (hasil render selalu sama) ----------
export function acak(seed = 1) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const halus = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const halus2 = (t) => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const rad = (d) => d * Math.PI / 180;

export function warna(c, cadangan = '#ffffff') {
  if (c === undefined || c === null) c = cadangan;
  return new THREE.Color(c);
}

// ---------- bahan ----------
const cacheBahan = new Map();
export function bahan(c, opsi = {}) {
  const key = JSON.stringify([c, opsi]);
  if (cacheBahan.has(key)) return cacheBahan.get(key);
  const m = new THREE.MeshStandardMaterial({
    color: warna(c), roughness: opsi.kasar ?? 0.78, metalness: opsi.logam ?? 0.0,
    emissive: opsi.pancar ? warna(opsi.pancar) : new THREE.Color(0),
    emissiveIntensity: opsi.kuatPancar ?? 1,
    transparent: !!opsi.tembus, opacity: opsi.tembus ?? 1,
    side: opsi.duaSisi ? THREE.DoubleSide : THREE.FrontSide,
  });
  cacheBahan.set(key, m);
  return m;
}
export function bahanDasar(c) {
  return new THREE.MeshBasicMaterial({ color: warna(c) });
}

// Garis tepi hitam tebal (teknik "kulit terbalik"): salinan mesh digelembungkan
// sepanjang normal lalu digambar sisi belakangnya saja.
const cacheTepi = new Map();
export function bahanTepi(tebal = 0.018, c = HITAM) {
  const key = tebal + ':' + c;
  if (cacheTepi.has(key)) return cacheTepi.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: { tebal: { value: tebal }, warna: { value: new THREE.Color(c) } },
    vertexShader: `uniform float tebal;
      void main(){
        vec3 n = normalize(normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec3 wn = normalize(mat3(modelMatrix) * n);
        wp.xyz += wn * tebal;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `uniform vec3 warna; void main(){ gl_FragColor = vec4(warna, 1.0); }`,
    side: THREE.BackSide,
  });
  cacheTepi.set(key, m);
  return m;
}

// Mesh + garis tepinya sekaligus.
export function mesh(geo, mat, tepi = 0, opsi = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = opsi.bayang ?? true;
  m.receiveShadow = opsi.terimaBayang ?? true;
  if (tepi > 0) {
    const o = new THREE.Mesh(geo, bahanTepi(tepi));
    o.castShadow = false; o.receiveShadow = false;
    o.userData.tepi = true;
    m.add(o);
  }
  return m;
}

// ---------- geometri ----------
// Kotak bersudut bulat (normal halus, cocok untuk garis tepi).
export function kotakBulat(w, h, d, r, seg = 4) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const n = 2 * seg + 2;
  const g = new THREE.BoxGeometry(2, 2, 2, n, n, n);
  const pos = g.attributes.position, nor = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2];
  const k0 = 1 / (seg + 1);
  const peta = (s, hf) => {
    const a = Math.abs(s), sg = Math.sign(s);
    if (a <= k0 + 1e-6) return sg * (a / k0) * (hf - r);
    const t = (a - k0) / (1 - k0);
    return sg * ((hf - r) + r * Math.sin(t * Math.PI / 2));
  };
  const v = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(peta(pos.getX(i), half[0]), peta(pos.getY(i), half[1]), peta(pos.getZ(i), half[2]));
    c.set(clamp(v.x, -half[0] + r, half[0] - r), clamp(v.y, -half[1] + r, half[1] - r), clamp(v.z, -half[2] + r, half[2] - r));
    nn.subVectors(v, c);
    if (nn.lengthSq() < 1e-10) nn.fromBufferAttribute(nor, i); else nn.normalize();
    v.copy(c).addScaledVector(nn, r);
    pos.setXYZ(i, v.x, v.y, v.z);
    nor.setXYZ(i, nn.x, nn.y, nn.z);
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
  return g;
}

// Persegi panjang bersudut bulat (datar), UV 0..1.
export function persegiBulat(w, h, r, seg = 6) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, seg);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x) / w, (p.getY(i) - y) / h);
  return g;
}

// Tabung lentur (tangan/kaki "mi").
export function tabung(titik, r, seg = 16) {
  const curve = new THREE.CatmullRomCurve3(titik.map(p => p.clone ? p.clone() : new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, seg, r, 8, false);
}

// ---------- tekstur kanvas ----------
export function kanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
export function teksturDari(c, opsi = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opsi.ulang) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opsi.ulang[0], opsi.ulang[1]); }
  return t;
}

export function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Tulis beberapa baris teks agar muat di kotak. Markah sederhana:
//   !teks      -> merah
//   ~~teks~~   -> dicoret merah
//   *teks*     -> biru
export function tulisBaris(ctx, baris, x, y, lebarMaks, tinggiBaris, opsi = {}) {
  const font = opsi.font || 'Inter, "DejaVu Sans", sans-serif';
  const berat = opsi.berat || 600;
  let ukuran = opsi.ukuran || tinggiBaris * 0.72;
  ctx.textBaseline = 'middle';
  ctx.textAlign = opsi.rata || 'left';
  const ukur = (s, u) => { ctx.font = `${berat} ${u}px ${font}`; return ctx.measureText(s).width; };
  for (const b of baris) {
    const bersih = String(b).replace(/^!/, '').replace(/~~|\*/g, '');
    while (ukur(bersih, ukuran) > lebarMaks && ukuran > 8) ukuran *= 0.94;
  }
  ctx.font = `${berat} ${ukuran}px ${font}`;
  baris.forEach((b, i) => {
    let s = String(b);
    const yy = y + i * tinggiBaris;
    let col = opsi.warna || '#1b2a6b';
    if (s.startsWith('!')) { col = '#c8202a'; s = s.slice(1); }
    const coret = /~~(.+)~~/.exec(s);
    const biru = /^\*(.+)\*$/.exec(s);
    if (biru) { s = biru[1]; col = '#1d4fc4'; }
    if (coret) s = s.replace(/~~/g, '');
    ctx.fillStyle = col;
    ctx.fillText(s, x, yy);
    if (coret) {
      const w = ctx.measureText(s).width;
      const x0 = ctx.textAlign === 'center' ? x - w / 2 : x;
      ctx.strokeStyle = '#c8202a'; ctx.lineWidth = Math.max(3, ukuran * 0.09);
      ctx.beginPath(); ctx.moveTo(x0 - 4, yy - ukuran * 0.45); ctx.lineTo(x0 + w + 4, yy + ukuran * 0.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 - 4, yy + ukuran * 0.3); ctx.lineTo(x0 + w + 4, yy - ukuran * 0.45); ctx.stroke();
    }
  });
}

// Bayangan kontak lembut di lantai (membuat benda terasa "menapak").
let _teksturBayang = null;
export function bayangKontak(rx = 0.4, rz = 0.4, kuat = 0.45) {
  if (!_teksturBayang) {
    const c = kanvas(128, 128), x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    _teksturBayang = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: _teksturBayang, transparent: true, opacity: kuat, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.004;
  m.renderOrder = 1;
  return m;
}

// Tekstur bising halus untuk lantai/dinding.
export function teksturBising(w, h, dasar, variasi = 12, seed = 3, opsi = {}) {
  const c = kanvas(w, h), x = c.getContext('2d');
  x.fillStyle = dasar; x.fillRect(0, 0, w, h);
  const r = acak(seed);
  const n = opsi.titik ?? (w * h / 60);
  for (let i = 0; i < n; i++) {
    const v = (r() - 0.5) * variasi;
    x.fillStyle = v > 0 ? `rgba(255,255,255,${v / 100})` : `rgba(0,0,0,${-v / 100})`;
    const s = opsi.ukuran ?? 2;
    x.fillRect(r() * w, r() * h, s + r() * s, s + r() * s);
  }
  return c;
}
