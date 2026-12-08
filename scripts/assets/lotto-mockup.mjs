// @ts-check
// Lotto Scan cover: the two real app screens inside drawn phone bodies, on a transparent
// canvas so the card and the case show it on the page paper in both themes.
// Sources live in scripts/assets/sources/ (never shipped). Rendering uses the system Chrome in
// headless mode; set CHROME_PATH if Chrome is not at its default macOS location.
// Run: npm run assets:lotto   (not part of the build)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const here = fileURLToPath(new URL('./', import.meta.url));
const out = fileURLToPath(new URL('../../src/assets/projects/lotto-scan-mockup.webp', import.meta.url));
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WIDTH = 1920;
const HEIGHT = 1200;

/** Embedded as PNG data URLs so the page needs no file access. @param {string} name */
const screen = async (name) =>
  `data:image/png;base64,${(await sharp(join(here, 'sources', `${name}.webp`)).png().toBuffer()).toString('base64')}`;

/** One phone: metal rim, black bezel, screen, punch-hole camera, side keys and a faint glare.
 * @param {string} cls @param {string} src */
const phone = (cls, src) => `
  <div class="phone ${cls}">
    <i class="key power"></i><i class="key volume"></i>
    <div class="bezel"><img src="${src}" alt=""><i class="lens"></i><i class="glare"></i></div>
  </div>`;

const html = async () => `<!doctype html><meta charset="utf-8"><style>
  * { margin: 0; box-sizing: border-box; }
  html, body { width: ${WIDTH}px; height: ${HEIGHT}px; background: transparent; overflow: hidden; }
  body { position: relative; font-family: Roboto, 'Helvetica Neue', Arial, sans-serif; }
  .phone { position: absolute; width: calc(var(--w) * 1px); padding: calc(var(--w) * 0.012px); border-radius: calc(var(--w) * 0.135px);
    background: linear-gradient(135deg, #8d929c 0%, #4b4f58 18%, #24262b 50%, #55595f 82%, #9a9fa8 100%);
    box-shadow: 0 2px 3px rgba(0,0,0,.5), 0 40px 70px -18px rgba(0,0,0,.55), 0 90px 120px -40px rgba(0,0,0,.4); }
  .bezel { position: relative; padding: calc(var(--w) * 0.02px); border-radius: calc(var(--w) * 0.124px); background: #050506; overflow: hidden;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.08); }
  .bezel img { display: block; width: 100%; border-radius: calc(var(--w) * 0.105px); }
  .lens { position: absolute; left: 50%; top: calc(var(--w) * 0.062px); width: calc(var(--w) * 0.034px); aspect-ratio: 1; border-radius: 50%;
    transform: translate(-50%, -50%); background: radial-gradient(circle at 35% 35%, #2a2f3a, #000 60%); box-shadow: 0 0 0 1.5px #0b0b0d; }
  .glare { position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
    background: linear-gradient(115deg, rgba(255,255,255,.13) 0%, rgba(255,255,255,.03) 22%, transparent 38%); }
  .key { position: absolute; right: calc(var(--w) * -0.009px); width: calc(var(--w) * 0.012px); border-radius: 0 3px 3px 0;
    background: linear-gradient(90deg, #3a3d44, #7d828b); }
  .power { top: 31%; height: 7%; }
  .volume { top: 17%; height: 11%; }
  .back { --w: 404; left: 505px; top: 196px; transform: rotate(-7deg); filter: brightness(.94); }
  .front { --w: 478; left: 905px; top: 84px; transform: rotate(2.5deg); }
  .chip { position: absolute; left: 318px; top: 742px; display: flex; align-items: center; gap: 22px; padding: 22px 30px 22px 22px;
    border-radius: 30px; background: #2b2d37; color: #fff; border: 1px solid rgba(255,255,255,.1);
    box-shadow: 0 30px 60px -16px rgba(0,0,0,.6), 0 2px 4px rgba(0,0,0,.4); transform: rotate(-3deg); }
  .ball { display: grid; place-items: center; width: 104px; height: 104px; border-radius: 50%; background: #1976d2;
    font-weight: 700; font-size: 29px; letter-spacing: .5px; }
  .chip b { display: block; font-size: 25px; font-weight: 600; color: #64b5f6; }
  .chip span { display: block; margin-top: 8px; font-size: 22px; color: #c7c9d1; }
  .chip em { font-style: normal; font-weight: 700; color: #66bb6a; }
</style>
${phone('back', await screen('lotto-scan-camera'))}
<div class="chip"><div class="ball">65298</div><div><b>Sorteo de Navidad</b><span>Confianza: <em>89%</em></span></div></div>
${phone('front', await screen('lotto-scan-preview'))}`;

const dir = mkdtempSync(join(tmpdir(), 'lotto-'));
try {
  const page = join(dir, 'page.html');
  const shot = join(dir, 'shot.png');
  writeFileSync(page, await html());
  execFileSync(CHROME, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', '--default-background-color=00000000', `--user-data-dir=${join(dir, 'profile')}`, `--window-size=${WIDTH},${HEIGHT}`, '--virtual-time-budget=3000', `--screenshot=${shot}`, pathToFileURL(page).href], { stdio: 'ignore' });
  await sharp(shot).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(out);
  console.log(`lotto-scan-mockup.webp: ${WIDTH}×${HEIGHT}, RGBA`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
