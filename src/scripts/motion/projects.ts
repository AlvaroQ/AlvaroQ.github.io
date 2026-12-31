// Projects: the first ones are a pile of sheets whose covers are developed by ink as they arrive; the
// rest is a list that shares one preview, where each cover floods the previous one.
import type { Cover, Covers } from './covers.ts';
import { setClass, setStyle } from './dom.ts';
import { clamp, damp, smooth } from './math.ts';
import { frame, wake, type Frame } from './stage.ts';

/** Runs `load` once `el` is a few screens away. */
function whenNear(el: Element, load: () => void) {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    load();
  }, { rootMargin: '250% 0px' });
  observer.observe(el);
}

export function createSheets(host: HTMLElement, covers: Covers) {
  let stacked = false;
  const sheets = [...host.querySelectorAll<HTMLElement>('.sheet')].flatMap((el) => {
    const page = el.querySelector<HTMLElement>('.page');
    const figure = el.querySelector<HTMLElement>('figure');
    const image = el.querySelector('img');
    const canvas = el.querySelector('canvas');
    const shade = el.querySelector<HTMLElement>('.shade');
    if (!page || !figure || !image || !canvas || !shade) return [];
    return [{ el, page, figure, canvas, shade, cover: { image } as Cover, hover: 0, over: false, at: [0.5, 0.5] as [number, number], buried: -1 }];
  });
  for (const sheet of sheets) {
    // The case link covers the whole card, so the pointer is followed from the card itself
    sheet.el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const box = sheet.figure.getBoundingClientRect();
      const at: [number, number] = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
      sheet.over = at.every((x) => x >= 0 && x <= 1);
      if (sheet.over) sheet.at = at;
    });
    sheet.el.addEventListener('pointerleave', () => { sheet.over = false; });
  }
  // Keyboard focus never lands under another sheet: its own one comes to the front of the pile
  sheets.forEach(({ el }, i) => el.addEventListener('focusin', (e) => {
    if (!stacked || !(e.target instanceof Element) || !e.target.matches(':focus-visible')) return;
    const { marginBottom, top } = getComputedStyle(el);
    scrollTo({ top: host.getBoundingClientRect().top + scrollY + i * (el.offsetHeight + parseFloat(marginBottom)) - parseFloat(top), behavior: 'instant' });
  }));
  whenNear(host, () => sheets.forEach(({ cover, canvas }) => covers.load(cover, () => {
    // The first draw of each canvas is the slow one: do it now, while it is hidden
    covers.paint(frame, canvas, { cover, progress: 0.5, from: [0, 1], seed: 0 });
    wake();
  })));

  return {
    layout() {
      const [first] = sheets;
      stacked = !!first && getComputedStyle(first.el).position === 'sticky';
    },
    draw(f: Frame) {
      let busy = false;
      const tops = sheets.map(({ el }) => el.getBoundingClientRect().top);
      sheets.forEach((sheet, i) => {
        const top = tops[i] ?? 0;
        if (top > f.height * 1.3) return;
        const buried = stacked && !f.paused ? clamp(1 - ((tops[i + 1] ?? 1e5) - top) / sheet.el.offsetHeight) : 0;
        if (buried >= 0.995 && sheet.buried === buried) return; // fully covered by the sheets above
        sheet.buried = buried;
        setStyle(sheet.page, 'transform', stacked ? `translateY(${(-buried * 14).toFixed(2)}px) rotate(calc(var(--tilt) * ${(1 + buried * 2).toFixed(3)})) scale(${(1 - buried * 0.05).toFixed(4)})` : '');
        setStyle(sheet.shade, 'opacity', (buried * 0.5).toFixed(3));

        const progress = f.paused ? 1 : smooth(f.height * 0.92, f.height * (stacked ? 0.16 : 0.35), top);
        const hover = sheet.over && !f.paused ? 1 : 0;
        sheet.hover = Math.abs(hover - sheet.hover) < 0.01 ? hover : damp(sheet.hover, hover, 6, f.dt);
        const alive = progress < 1 || sheet.hover > 0;
        const drawn = alive && covers.paint(f, sheet.canvas, { cover: sheet.cover, progress, seed: i * 3.1, from: i % 2 ? [0.95, 0.9] : [0.05, 0.9], hover: sheet.hover, at: sheet.at });
        setStyle(sheet.canvas, 'visibility', drawn ? 'visible' : 'hidden');
        setStyle(sheet.cover.image, 'opacity', drawn || (progress < 1 && !covers.lost) ? '0' : '1');
        if (sheet.hover > 0) busy = true;
      });
      return busy;
    },
  };
}

export function createList(host: HTMLElement, covers: Covers) {
  const rows = [...host.querySelectorAll<HTMLElement>('.row')];
  const slot = host.querySelector<HTMLElement>('.slot figure');
  const canvas = slot?.querySelector('canvas');
  const previews = [...(slot?.querySelectorAll('img') ?? [])].map((image): Cover => ({ image }));
  if (!slot || !canvas || previews.length !== rows.length) return null;

  let current = 0;
  let previous = 0;
  let held = -1;
  let progress = 1;
  let from: [number, number] = [0, 0.5];
  rows.forEach((row, i) => {
    const hold = () => { held = i; wake(); };
    row.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') hold(); });
    row.addEventListener('focusin', hold);
    for (const type of ['pointerleave', 'focusout']) row.addEventListener(type, () => { held = -1; wake(); });
  });
  whenNear(host, () => {
    if (slot.offsetWidth) previews.forEach((cover) => covers.load(cover, wake));
  });

  const show = () => {
    rows.forEach((row, i) => setClass(row, 'on', i === current));
    // The ink paints both covers while it runs
    previews.forEach(({ image }, i) => setClass(image, 'on', i === current && progress >= 1));
  };

  return {
    draw(f: Frame) {
      if (!slot.offsetWidth) return false; // every row shows its own cover
      let target = held;
      if (target < 0) {
        // Without the pointer or the focus on a row, the one closest to the middle of the screen
        const distances = rows.map((row) => { const box = row.getBoundingClientRect(); return Math.abs(box.top + box.height / 2 - f.height * 0.48); });
        target = distances.indexOf(Math.min(...distances));
      }
      if (target !== current && progress >= 1) {
        previous = current;
        current = target;
        progress = f.paused ? 1 : 0;
        const box = slot.getBoundingClientRect();
        const row = rows[current]!.getBoundingClientRect();
        from = [-0.02, clamp((row.top + row.height / 2 - box.top) / Math.max(1, box.height), 0.05, 0.95)];
      }
      if (progress < 1) progress = Math.min(1, progress + f.dt / 0.9);
      const drawn = progress < 1 && covers.paint(f, canvas, { cover: previews[current]!, under: previews[previous], progress: 1 - (1 - progress) ** 2, from, seed: current * 2.3 });
      if (!drawn) progress = 1;
      setStyle(canvas, 'visibility', drawn ? 'visible' : 'hidden');
      show();
      return progress < 1;
    },
  };
}
