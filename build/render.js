// usage: node render.js stills t1 t2 ...   |  node render.js video out.mp4
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const FPS = 24, DUR = 60;
(async () => {
  const mode = process.argv[2];
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('file://' + path.resolve(__dirname, process.env.SCENE||'scene.html'));
  const n = await page.evaluate(() => window.ready);
  if (n < 5) { console.error('fonts loaded:', n); process.exit(1); }
  const grab = async t => Buffer.from(await page.evaluate(t => { window.draw(t); return document.getElementById('c').toDataURL('image/png').split(',')[1]; }, t), 'base64');
  if (mode === 'stills') {
    fs.mkdirSync('stills', { recursive: true });
    for (const t of process.argv.slice(3)) fs.writeFileSync(`stills/t${t}.png`, await grab(parseFloat(t)));
  } else {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      '-c:v', 'ffv1', '-pix_fmt', 'rgb24', process.argv[3]], { stdio: ['pipe', 'inherit', 'inherit'] });
    const total = FPS * DUR;
    for (let i = 0; i < total; i++) {
      const buf = await grab(i / FPS);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 240 === 0) console.log('frame', i, '/', total);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await browser.close();
})();
