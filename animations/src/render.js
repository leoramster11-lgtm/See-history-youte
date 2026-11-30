// usage: node render.js <outDir> [styles csv] [--stills t1,t2,...]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
const out = path.resolve(process.argv[2]); const sel = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',').map(Number) : null;
const si = process.argv.indexOf('--stills'); const stills = si > 0 ? process.argv[si + 1].split(',').map(Number) : null;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
  const mk = async () => { const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('console', m => console.log('[page]', m.text())); p.on('pageerror', e => console.log('[err]', e.message)); await p.goto('file://' + path.join(__dirname, 'index.html')); await p.evaluate(async () => { for (const f of ['700 40px Caveat', '40px "Press Start 2P"', '700 40px Comfortaa', '900 40px Rubik', '700 40px Rubik', '40px "Rubik Mono One"', 'italic 900 40px "Playfair Display"', '40px "Marck Script"', '800 40px "JetBrains Mono"', '500 40px "JetBrains Mono"']) await document.fonts.load(f, 'ПРИВЕТ! Ab01·'); await document.fonts.ready; }); await p.waitForTimeout(300); return p; };
  const names = await (await mk()).evaluate(() => window.STYLE_NAMES);
  const todo = (sel || names.map((_, i) => i + 1)).map(n => n - 1);
  let q = [...todo];
  const worker = async () => { const p = await mk(); while (q.length) { const s = q.shift(); const t0 = Date.now();
    if (stills) { for (const t of stills) { const d = await p.evaluate(([s, f]) => renderFrame(s, f), [s, Math.round(t * 30)]); fs.writeFileSync(path.join(out, `${names[s]}_t${t}.jpg`), Buffer.from(d.split(',')[1], 'base64')); } }
    else { const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, names[s] + '.mp4')]);
      for (let f = 0; f < 300; f++) { const d = await p.evaluate(([s, f]) => renderFrame(s, f), [s, f]); if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
      ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
    console.log(names[s], ((Date.now() - t0) / 1000).toFixed(1) + 's'); } };
  await Promise.all(Array.from({ length: Math.min(4, todo.length) }, worker)); await browser.close();
})();
