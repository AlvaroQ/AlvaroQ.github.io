// Skills: each one is a brush stroke as long as its years of use, and the brush carries less ink the
// shallower the skill. Strokes are painted when they enter the screen and again under the pointer.
import { wake, type Frame } from './stage.ts';
import { setStyle } from './dom.ts';
import { quad } from './gl.ts';
import { clamp, damp } from './math.ts';
import { createStroke } from './stroke.ts';

const DRYNESS: Record<string, number> = { core: 0.06, solid: 0.4, familiar: 0.66 };
const near = (a: number, b: number) => Math.abs(a - b) < 0.002;

export function createSkills(gl: WebGL2RenderingContext, section: HTMLElement) {
  const stroke = createStroke(gl);
  const drawQuad = quad(gl);
  const rows = [...section.querySelectorAll<HTMLElement>('.skill')].flatMap((el, i) => {
    const bar = el.querySelector('.bar');
    const label = el.querySelector<HTMLElement>('.level');
    return bar && label ? [{ el, bar, label, i, grown: 0, alpha: 1, dry: DRYNESS[el.dataset.depth ?? ''] ?? 0.4 }] : [];
  });
  type Row = (typeof rows)[number];
  let hot: Row | null = null;
  for (const row of rows) {
    row.el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      hot = row;
      row.grown = 0;
      wake();
    });
    row.el.addEventListener('pointerleave', () => { hot = hot === row ? null : hot; wake(); });
  }

  return (f: Frame) => {
    let busy = false;
    for (const row of rows) {
      const box = row.bar.getBoundingClientRect();
      if (box.top > f.height + 20) row.grown = 0;
      if (box.bottom < -20 || box.top > f.height + 20) continue;
      const grown = box.top < f.height * 0.9 ? 1 : 0;
      const alpha = hot && hot !== row ? 0.3 : 1;
      if (f.paused) {
        row.grown = 1;
        row.alpha = 1;
      } else {
        row.grown = near(row.grown, grown) ? grown : damp(row.grown, grown, row === hot ? 5 : 2.6 + ((row.i * 7) % 5) * 0.25, f.dt);
        row.alpha = near(row.alpha, alpha) ? alpha : damp(row.alpha, alpha, 8, f.dt);
        if (row.grown !== grown || row.alpha !== alpha) busy = true;
      }
      setStyle(row.label, 'opacity', (clamp(row.grown * 3 - 1.8) * (0.4 + 0.6 * row.alpha)).toFixed(3));
      setStyle(row.label, 'transform', `translateX(${(-box.width * (1 - row.grown)).toFixed(1)}px)`); // phones override it
      stroke.use({
        uBox: [box.left, box.top, box.width, box.height], uRes: [f.width, f.height], uLength: box.width, uHead: box.width * row.grown + 8,
        uDry: row.dry, uSeed: row.i * 1.7, uAlpha: row.alpha, uWarm: f.colors.ink2, uDeep: f.colors.accent,
      });
      drawQuad();
    }
    return busy;
  };
}
