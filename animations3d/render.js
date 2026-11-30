// node render.js <outDir> <styles csv|all> [--stills t1,t2]  (needs http server on :8765)
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
const ALL = ['cartoon', 'anime', 'lowpoly', 'voxel', 'clay', 'paper', 'iso', 'retro', 'toon2d'];
const out = path.resolve(process.argv[2]); const sel = process.argv[3] === 'all' ? ALL : process.argv[3].split(',');
const si = process.argv.indexOf('--stills'); const stills = si > 0 ? process.argv[si + 1].split(',').map(Number) : null;
const NW = +(process.env.NW || 3);
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const q = sel.map(s => [s, ALL.indexOf(s) + 1]);
  const worker = async () => { while (q.length) { const [s, n] = q.shift(); const t0 = Date.now(); const name = `${String(n).padStart(2, '0')}_${s}`;
    const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => console.log('[err]', s, e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', s, m.text().slice(0, 200)); });
    await p.goto(`http://localhost:8765/index.html?style=${s}`); await p.waitForFunction(() => window.renderFrame, null, { timeout: 60000 });
    const grab = async f => Buffer.from((await p.evaluate(f => window.renderFrame(f), f)).split(',')[1], 'base64');
    if (stills) for (const t of stills) fs.writeFileSync(path.join(out, `${name}_t${t}.jpg`), await grab(Math.round(t * 30)));
    else { const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, name + '.mp4')]);
      for (let f = 0; f < 300; f++) { const b = await grab(f); if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once('drain', r)); }
      ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
    await p.close(); console.log(name, ((Date.now() - t0) / 1000).toFixed(1) + 's'); } };
  await Promise.all(Array.from({ length: Math.min(NW, sel.length) }, worker)); await browser.close();
})();
