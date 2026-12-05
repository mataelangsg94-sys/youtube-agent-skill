#!/usr/bin/env node
// Merender adegan 3D dari proyek.json menjadi klip MP4 (satu per adegan),
// atau gambar pratinjau. Butuh: Node 18+, Playwright (Chromium), ffmpeg.
//
//   node render_adegan.js --proyek proyek.json --keluar klip/ [--timing timing.json]
//   node render_adegan.js --proyek proyek.json --pratinjau pratinjau/      (gambar diam)
// Opsi: --adegan 1,3-5  --lebar 576 --tinggi 1024 --fps 30 --paralel 2 --mutu 0.9
//       --aa 0|1 (antialias)  --bayang halus|biasa|mati  --titik 0.2,0.8 (saat pratinjau)
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

function args() {
  const a = process.argv.slice(2), o = {};
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) continue;
    const k = a[i].slice(2), v = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true;
    o[k] = v;
  }
  return o;
}
const A = args();
if (!A.proyek && !A.cek) { console.error('pakai: node render_adegan.js --proyek proyek.json --keluar klip/ [--timing timing.json] | --pratinjau dir/'); process.exit(2); }

function muatPlaywright() {
  const coba = ['playwright', 'playwright-core', '@playwright/test'];
  for (const n of coba) { try { return require(n); } catch (e) { } }
  // modul global (npm -g)
  try {
    const root = require('child_process').execSync('npm root -g', { encoding: 'utf8' }).trim();
    for (const n of coba) { try { return require(path.join(root, n)); } catch (e) { } }
  } catch (e) { }
  console.error('Playwright tidak ditemukan. Pasang sekali: npm i -g playwright && npx playwright install chromium');
  process.exit(3);
}

const DIR = path.join(__dirname, 'render3d');
const FONT = path.join(__dirname, '..', 'assets', 'fonts');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
function server() {
  return new Promise((res) => {
    const s = http.createServer((req, rsp) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      const f = u.startsWith('/fonts/') ? path.join(FONT, u.slice(7)) : path.join(DIR, u === '/' ? 'index.html' : u);
      if (!f.startsWith(DIR) && !f.startsWith(FONT)) { rsp.writeHead(403); return rsp.end(); }
      fs.readFile(f, (e, d) => {
        if (e) { rsp.writeHead(404); return rsp.end(); }
        rsp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
        rsp.end(d);
      });
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

function pilihAdegan(spes, n) {
  if (!spes) return [...Array(n).keys()];
  const hasil = new Set();
  for (const bag of String(spes).split(',')) {
    const [a, b] = bag.split('-').map(Number);
    for (let i = a; i <= (b || a); i++) if (i >= 1 && i <= n) hasil.add(i - 1);
  }
  return [...hasil].sort((x, y) => x - y);
}

async function cek() {
  // uji cepat: Playwright + Chromium + WebGL + font bisa dipakai?
  const pw = muatPlaywright();
  const srv = await server();
  const browser = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--use-angle=swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 288, height: 512 } });
  const pesan = [];
  page.on('pageerror', e => pesan.push(String(e)));
  await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?w=288&h=512&aa=0&bayang=mati`);
  await page.waitForFunction(() => window.siap === true, null, { timeout: 30000 }).catch(() => { });
  const ok = await page.evaluate(async () => {
    if (!window.siap) return false;
    await window.bangun({ latar: 'studio', durasi: 1, tokoh: [{ id: 'a' }, { id: 'r', jenis: 'robot', x: 1 }] });
    return window.gambar(0.5, 0.5).length > 1000;
  }).catch(e => { pesan.push(String(e)); return false; });
  await browser.close(); srv.close();
  if (!ok) { console.error('render 3D GAGAL: ' + pesan.join(' | ')); process.exit(1); }
  console.log('  ok   render 3D (Playwright + Chromium + WebGL)');
}

async function main() {
  if (A.cek) return cek();
  const proyek = JSON.parse(fs.readFileSync(A.proyek, 'utf8'));
  const adegan = proyek.adegan || [];
  const timing = A.timing ? JSON.parse(fs.readFileSync(A.timing, 'utf8')) : null;
  const W = +A.lebar || 576, H = +A.tinggi || 1024, FPS = +A.fps || 30;
  const mutu = +A.mutu || 0.9;
  const pratinjau = A.pratinjau && A.pratinjau !== true ? A.pratinjau : null;
  const keluar = A.keluar || 'klip';
  fs.mkdirSync(pratinjau || keluar, { recursive: true });
  const daftar = pilihAdegan(A.adegan, adegan.length);
  const pw = muatPlaywright();
  const srv = await server();
  const url = `http://127.0.0.1:${srv.address().port}/index.html?w=${W}&h=${H}&aa=${A.aa ?? 1}&bayang=${A.bayang || 'halus'}`;
  const browser = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--use-angle=swiftshader'] });
  const paralel = Math.max(1, Math.min(+A.paralel || 2, daftar.length));
  let berikut = 0, gagal = 0;
  const mulaiSemua = Date.now();

  async function pekerja() {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    const pesan = [];
    page.on('console', m => { if (m.type() === 'error') pesan.push(m.text()); });
    page.on('pageerror', e => pesan.push(String(e)));
    await page.goto(url);
    await page.waitForFunction(() => window.siap === true, null, { timeout: 30000 }).catch(() => { throw new Error('halaman render gagal dimuat: ' + pesan.join(' | ')); });
    while (berikut < daftar.length) {
      const i = daftar[berikut++];
      const nomor = String(i + 1).padStart(2, '0');
      const durasi = timing?.[i]?.durasi ?? adegan[i].durasi ?? 4;
      const spec = { ...adegan[i], durasi, maskot: proyek.maskot, seed: i + 1 };
      const t0 = Date.now();
      try {
        await page.evaluate((s) => window.bangun(s), spec);
        if (pratinjau) {
          const titik = A.titik ? String(A.titik).split(',').map(Number) : [0.5];
          for (const [j, f] of titik.entries()) {
            const data = await page.evaluate(([t, m]) => window.gambar(t, m), [durasi * f, 0.92]);
            const nama = titik.length > 1 ? `${nomor}_${j + 1}.jpg` : `${nomor}.jpg`;
            fs.writeFileSync(path.join(pratinjau, nama), Buffer.from(data.split(',')[1], 'base64'));
          }
          console.log(`pratinjau ${nomor} (${((Date.now() - t0) / 1000).toFixed(1)} dtk)`);
          continue;
        }
        const n = Math.max(1, Math.round(durasi * FPS));
        const out = path.join(keluar, `${nomor}.mp4`);
        const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
          '-vf', 'scale=1080:1920:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-r', String(FPS), '-frames:v', String(n), out + '.tmp.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
        const selesai = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg gagal pada adegan ' + nomor))));
        for (let f = 0; f < n; f++) {
          const data = await page.evaluate(([t, m]) => window.gambar(t, m), [f / FPS, mutu]);
          const buf = Buffer.from(data.split(',')[1], 'base64');
          if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
        }
        ff.stdin.end();
        await selesai;
        fs.renameSync(out + '.tmp.mp4', out);
        console.log(`klip ${nomor}: ${n} frame, ${durasi.toFixed(2)} dtk (${((Date.now() - t0) / 1000).toFixed(1)} dtk render)`);
      } catch (e) {
        gagal++;
        console.error(`ADEGAN ${nomor} GAGAL: ${e.message}${pesan.length ? '\n  ' + pesan.join('\n  ') : ''}`);
        pesan.length = 0;
      }
    }
    await page.close();
  }
  await Promise.all(Array.from({ length: paralel }, pekerja));
  await browser.close();
  srv.close();
  console.log(`selesai: ${daftar.length - gagal}/${daftar.length} adegan, ${((Date.now() - mulaiSemua) / 1000).toFixed(0)} dtk`);
  process.exit(gagal ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
