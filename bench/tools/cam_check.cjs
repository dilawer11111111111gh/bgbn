// node cam_check.cjs  (APP=iron) : before rendering, finds stretches where the CAMERA stands still (no move, no push, no drift).
// Rule: no shot may park its camera for more than 0.25 s. Prints every stretch it finds, exit code 1 if any.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..', '..'); const APP = process.env.APP || 'iron';
const N = +fs.readFileSync(path.join(root, APP, 'frames.txt'), 'utf8');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const pg = await b.newPage({ viewport: { width: 200, height: 356 } });
  await pg.goto(`http://localhost:${srv.address().port}/${APP}/web/index.html?s=0.1`); await pg.waitForFunction('window.ready', null, { timeout: 180000 });
  const cams = await pg.evaluate((N) => { const out = []; for (let f = 0; f < N; f++) { const c = window.__camAt(f); out.push([...c.pos, ...c.look, c.fov, c.shot]); } return out; }, N);
  let run = 0, bad = []; for (let f = 1; f < N; f++) { const a = cams[f - 1], c = cams[f]; if (a[7] !== c[7]) { run = 0; continue; }
    const d = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) + 0.5 * Math.hypot(c[3] - a[3], c[4] - a[4], c[5] - a[5]) + 0.02 * Math.abs(c[6] - a[6]);
    if (d < 0.0008) { run++; if (run === 8) bad.push(f - 8); } else run = 0; }
  if (bad.length) console.log('STATIC CAMERA at', bad.map((f) => (f / 30).toFixed(2) + 's').join(', ')); else console.log('camera check OK: the camera moves in every shot');
  await b.close(); srv.close(); process.exit(bad.length ? 1 : 0); });
