// The living ruler: its ticks travel with the page and the section titles fly letter by letter from
// the waiting stack to the ruler and on to the dock. The links are the real navigation; the letters
// (.flight) only decorate them, and the link boxes follow the letters.
import { clamp, damp, ease, lerp } from './math.ts';
import { dockPose, linkStates, nameDock, REST_SIZE, RIDE_SIZE, ridePose, stagger, tickStep, type Pose } from './rail-path.ts';
import { coarse, wake, type Frame } from './stage.ts';

interface Letter {
  el: HTMLElement;
  /** Distance from the start of the title, in em. */
  offset: number;
  ride: number;
  dock: number;
  size: number;
  raster: number;
  /** Hero letters: where the h1 paints this glyph, in page px. */
  home: { x: number; y: number };
}

interface Title {
  link: HTMLAnchorElement;
  section: HTMLElement;
  letters: Letter[];
  /** The hero name flies from the h1 instead of waiting. */
  isName: boolean;
  /** Width in em. */
  width: number;
  top: number;
  dock: number;
  active: number;
  highlighted: boolean;
}

const RULER_WIDTH = 120;
/** Row height of the waiting and docked stacks: 24 px keeps the links at the WCAG 2.5.8 target size. */
const ROW = 24;
/** The waiting stack ends above the chat button. Same value as .rail-nav in Rail.astro. */
const STACK_BOTTOM = 96;
/** Font size at which flying letters are rasterised. */
const FLIGHT_RASTER = 40;
const SETTLED = 0.0005;

const approach = (from: number, to: number, share: number) => {
  const next = from + (to - from) * share;
  return Math.abs(to - next) < SETTLED ? to : next;
};

/** Small titles are centred in their row, like the static links they replace. */
const centred = (rowY: number, size: number) => rowY + Math.max(0, ROW - size) / 2;

/** Writes a style only when it changes: most letters stand still in most frames. */
function setStyle(el: HTMLElement, name: 'transform' | 'opacity' | 'width' | 'height' | 'fontSize', value: string) {
  if (el.style[name] !== value) el.style[name] = value;
}

export function createRail(root: HTMLElement) {
  const canvas = root.querySelector('canvas');
  const context = canvas?.getContext('2d');
  const flight = root.querySelector<HTMLElement>('.flight');
  const nav = root.querySelector('nav');
  const name = document.querySelector<HTMLElement>('.ink-name');
  const hero = name?.closest<HTMLElement>('.hero');
  if (!canvas || !context || !flight || !nav || !name || !hero) return null;

  const titles = [...nav.querySelectorAll('a')].flatMap((link, i): Title[] => {
    const section = document.getElementById(link.hash.slice(1));
    if (!section) return [];
    const letters = [...(link.textContent ?? '').trim()].map((char): Letter => {
      const el = document.createElement('b');
      el.textContent = char;
      if (i === 0) el.className = 'name';
      flight.append(el);
      return { el, offset: 0, ride: 0, dock: 0, size: 0, raster: 0, home: { x: 0, y: 0 } };
    });
    return [{ link, section, letters, isName: i === 0, width: 0, top: 0, dock: 0, active: 0, highlighted: false }];
  });
  for (const title of titles) {
    const highlight = () => {
      title.highlighted = title.link.matches(':hover, :focus-visible');
      wake();
    };
    for (const type of ['pointerenter', 'pointerleave', 'focus', 'blur']) title.link.addEventListener(type, highlight);
  }

  const measurer = document.createElement('canvas').getContext('2d');
  const digits = [0, 0, 0];
  let step = 0.5;
  let near = 0;
  let nameSize = 100;
  let restOpacity = 0.6;
  let ink = '';
  let accent = '';
  let palette: Frame['colors'] | null = null;
  /** The ruler is the navigation (desktop); otherwise only ticks, progress and the hero name. */
  let isNav = false;
  /** The first frame shows every title where it belongs, without flying there. */
  let settle = true;
  let dragging = false;
  let flying = false;
  /** Stretches of the ruler covered by a title on its way up: no tick label there. */
  let covered: { from: number; to: number }[] = [];
  let drawn = '';

  function layout({ height, dpr, scroll, maxScroll }: Frame) {
    if (!canvas || !context || !name || !nav || !measurer) return;
    isNav = getComputedStyle(nav).display !== 'none';
    nameSize = parseFloat(getComputedStyle(name).fontSize);
    const family = getComputedStyle(name).fontFamily;

    for (const title of titles) {
      measurer.font = `${title.isName ? 900 : 600} 100px ${family}`;
      const text = title.letters.map((l) => l.el.textContent).join('');
      title.letters.forEach((letter, j) => {
        letter.offset = measurer.measureText(text.slice(0, j)).width / 100;
        letter.raster = 0;
      });
      title.width = measurer.measureText(text).width / 100;
      title.top = title.section.getBoundingClientRect().top + scroll;
    }
    layoutName(scroll);

    canvas.width = Math.round(RULER_WIDTH * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    step = tickStep(maxScroll + height);
    drawn = '';
  }

  function readTheme(colors: Frame['colors']) {
    if (colors === palette) return;
    palette = colors;
    const css = getComputedStyle(root);
    ink = css.color;
    accent = css.getPropertyValue('--accent').trim();
    restOpacity = Number(css.getPropertyValue('--rail-rest')) || 0.6;
  }

  /** Every hero letter starts on the glyph the h1 paints, with the same slice of its gradient. */
  function layoutName(scroll: number) {
    const [title] = titles;
    if (!title || !name) return;
    const box = name.getBoundingClientRect();
    const range = document.createRange();
    const glyphs = [...name.children].flatMap((word, i) => {
      const node = word.firstChild;
      const rects = [...(node?.textContent ?? '')].map((_, j) => {
        range.setStart(node as Node, j);
        range.setEnd(node as Node, j + 1);
        return range.getBoundingClientRect();
      });
      const last = rects.at(-1);
      // The space between the words has no box of its own: it leaves from the end of the first one
      return i < name.children.length - 1 && last ? [...rects, new DOMRect(last.right, last.top, 0, last.height)] : rects;
    });
    const em = (px: number) => `${px / nameSize}em`;
    title.letters.forEach(({ el, home }, j) => {
      const glyph = glyphs[j];
      if (!glyph) return;
      home.x = glyph.left;
      home.y = glyph.top + scroll + (glyph.height - nameSize) / 2;
      el.style.backgroundSize = `${em(box.width)} ${em(box.height)}`;
      // The 0.2em is the padding that keeps the accent and the tail inside the painted box
      el.style.backgroundPosition = `${em(box.left - glyph.left)} ${em(box.top + scroll - home.y + 0.2 * nameSize)}`;
    });
  }

  function drawRuler(f: Frame) {
    if (!context) return false;
    const doc = f.maxScroll + f.height;
    const progress = clamp(f.scroll / f.maxScroll);
    const line = progress * f.height;
    const scale = isNav ? 1 : 0.5;
    const calm = f.paused;
    const nearTarget = !calm && (dragging || f.pointer.x > f.width - 130) ? 1 : 0;
    near = approach(near, nearTarget, 1 - Math.exp(-9 * f.dt));
    const speed = calm ? 0 : clamp(Math.abs(f.velocity) / 2500);
    let busy = near !== nearTarget;
    [100, 10, 1].forEach((unit, i) => {
      const target = Math.floor((progress * 100) / unit);
      const digit = digits[i] ?? 0;
      const next = calm || settle || Math.abs(digit - target) < 0.004 ? target : damp(digit, target, 12, f.dt);
      digits[i] = next;
      if (next !== target) busy = true;
    });

    const key = [f.scroll, near && f.pointer.y, near, speed, ink, digits].join();
    if (key === drawn) return busy;
    drawn = key;

    const g = context;
    const right = RULER_WIDTH;
    g.clearRect(0, 0, right, f.height);
    g.font = '11px "JetBrains Mono",monospace';
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    for (let n = Math.max(0, Math.floor(((f.scroll / doc) * 100) / step)); n * step <= 100; n++) {
      const y = ((n * step) / 100) * doc - f.scroll;
      if (y > f.height + 4) break;
      const major = n % 5 === 0;
      const lens = near * Math.exp(-(((y - f.pointer.y) / 46) ** 2));
      const tip = speed * Math.exp(-(((y - line) / 60) ** 2));
      const length = ((major ? 20 : 9) + lens * 34 + tip * 24) * scale;
      g.globalAlpha = (major ? 0.6 : 0.32) + (lens + tip) * 0.4;
      g.fillStyle = lens + tip > 0.5 ? accent : ink;
      g.fillRect(right - length, y, length, major ? 1.3 : 1);
      if (major && isNav && Math.abs(y - line - 9) > 17 && !covered.some(({ from, to }) => y > from && y < to)) {
        g.globalAlpha = restOpacity;
        g.fillStyle = ink;
        g.fillText(String(Number((n * step).toFixed(1))), right - length - 7, y);
      }
    }

    g.globalAlpha = 1;
    g.fillStyle = accent;
    g.shadowColor = accent;
    g.shadowBlur = coarse ? 0 : 9;
    g.fillRect(right - 62 * scale, clamp(line, 1, f.height - 2), 62 * scale, 1.6);
    g.shadowBlur = 0;
    if (isNav) {
      // Rolling percentage under the progress line (above it at the end of the page)
      const y = line > f.height - 26 ? line - 12 : line + 13;
      g.font = '600 12px "JetBrains Mono",monospace';
      g.save();
      g.beginPath();
      g.rect(right - 60, y - 8, 60, 16);
      g.clip();
      digits.forEach((digit, i) => {
        const whole = Math.floor(digit);
        for (const k of [0, 1]) g.fillText(String((whole + k) % 10), right - 40 + i * 8, y + (k - digit + whole) * 15);
      });
      g.restore();
      g.fillText('%', right - 8, y);
    }
    return busy;
  }

  function drawTitles(f: Frame) {
    if (!hero) return false;
    const calm = f.paused;
    const right = f.width - (isNav ? 74 : 40);
    const bigSize = clamp(f.width * 0.024, 23, 40);
    const share = calm || settle ? 1 : 1 - Math.exp(-f.dt * 13);
    // Phones only fly the name; its neighbour still decides when the name leaves the dock
    const shown = isNav ? titles : titles.slice(0, 2);
    const states = shown.map((t) => (t.isName ? { ride: 1, dock: nameDock({ ...f, calm }) } : linkStates(t.top, { ...f, calm })));
    let moving = false;

    shown.forEach((title, i) => {
      const { ride, dock } = states[i]!;
      title.dock = approach(title.dock, dock, calm || settle ? 1 : 1 - Math.exp(-f.dt * 10));
      if (title.dock !== dock) moving = true;
      if (!isNav && !title.isName) return;
      title.letters.forEach((letter, j) => {
        const to = { ride: stagger(ride, j, title.letters.length), dock: stagger(dock, j, title.letters.length) };
        letter.ride = approach(letter.ride, to.ride, share);
        letter.dock = approach(letter.dock, to.dock, share);
        if (letter.ride !== to.ride || letter.dock !== to.dock) moving = true;
      });
    });
    setFlying(!!shown[0]?.letters.some((l) => l.dock > 0.001));

    covered = [];
    let y = isNav ? 64 : 78;
    shown.forEach((title, i) => {
      title.active = title.dock * (1 - (shown[i + 1]?.dock ?? 0));
      const size = lerp(REST_SIZE, bigSize, ease(title.active));
      const dockY = y;
      if (isNav) y += lerp(ROW, bigSize + 12, ease(title.active)) * ease(clamp(title.dock * 1.6));
      if (!isNav && !title.isName) return;

      const { ride, dock } = states[i]!;
      const waitY = f.height - STACK_BOTTOM - (shown.length - i) * ROW;
      const railY = title.top - f.scroll + 18 + title.width * RIDE_SIZE;
      if (!title.isName && ride > 0.3 && dock < 0.7) covered.push({ from: railY - title.width * RIDE_SIZE - 8, to: railY + 8 });
      for (const [j, letter] of title.letters.entries()) {
        const start: Pose = title.isName
          ? { x: letter.home.x, y: letter.home.y - f.scroll, size: nameSize, turn: 0 }
          : ridePose(letter.ride, j, { x: right - (title.width - letter.offset) * REST_SIZE, y: centred(waitY, REST_SIZE) }, { x: f.width - 62, y: railY - letter.offset * RIDE_SIZE });
        const pose = dockPose(start, letter.dock, j, { x: right - (title.width - letter.offset) * size, y: centred(dockY, size), size }, title.isName);
        place(title, letter, pose);
      }
      if (isNav) placeLink(title, { size, dockY, waitY, railY, right, width: f.width, ride, dock });
    });

    if (isNav) markCurrent();
    return moving;
  }

  /** The h1 hides exactly while its letters are out, and its living ink stops being painted. */
  function setFlying(value: boolean) {
    if (value === flying) return;
    flying = value;
    hero?.classList.toggle('flying', value);
    document.dispatchEvent(new CustomEvent('nameflight', { detail: { flying: value } }));
  }

  function place(title: Title, letter: Letter, pose: Pose) {
    // At rest the glyph is rasterised at its real size, so docked titles are crisp
    const raster = Math.abs(pose.size - letter.size) < 0.004 ? Math.round(pose.size * 10) / 10 : title.isName ? nameSize : FLIGHT_RASTER;
    letter.size = pose.size;
    if (raster !== letter.raster) {
      letter.raster = raster;
      setStyle(letter.el, 'fontSize', `${raster}px`);
    }
    const y = title.isName ? pose.y - pose.size * 0.2 : pose.y; // the padding of the painted box
    setStyle(letter.el, 'transform', `translate(${pose.x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${pose.turn.toFixed(2)}deg) scale(${(pose.size / raster).toFixed(4)})`);

    const rest = title.highlighted ? 1 : isNav ? restOpacity : 0;
    const docked = ease(letter.dock);
    let opacity: number;
    if (title.isName) opacity = flying ? lerp(1, lerp(rest, 1, title.active), docked) : 0;
    else opacity = lerp(rest, 1, Math.max(title.active * docked, Math.sin(docked * Math.PI)));
    setStyle(letter.el, 'opacity', opacity.toFixed(3));
  }

  /** The link box follows its letters: waiting line, vertical on the ruler, dock. */
  function placeLink(title: Title, at: { size: number; dockY: number; waitY: number; railY: number; right: number; width: number; ride: number; dock: number }) {
    const docked = at.dock >= 0.5;
    const length = title.width * RIDE_SIZE;
    const [x, y, width, height] = !title.isName && !docked && at.ride > 0.02
      ? [at.width - 66, at.railY - length, 30, length]
      : [at.right - title.width * at.size, docked ? at.dockY : at.waitY, title.width * at.size, docked ? Math.max(ROW, at.size) : ROW];
    // While the name is still in the hero there is nothing to go back to
    title.link.hidden = title.isName && !docked;
    setStyle(title.link, 'transform', `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
    setStyle(title.link, 'width', `${width.toFixed(1)}px`);
    setStyle(title.link, 'height', `${height.toFixed(1)}px`);
  }

  function markCurrent() {
    for (const title of titles) {
      const current = title.active > 0.5;
      if (current === title.link.hasAttribute('aria-current')) continue;
      if (current) title.link.setAttribute('aria-current', 'true');
      else title.link.removeAttribute('aria-current');
    }
  }

  function enableDrag() {
    // Dragging the ruler scrubs the page. Mouse and pen only: on touch it would hijack the scroll.
    const grab = document.createElement('div');
    grab.className = 'grab';
    root.append(grab);
    const seek = (e: PointerEvent) => scrollTo({ top: clamp(e.clientY / innerHeight) * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' });
    grab.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      dragging = true;
      grab.setPointerCapture(e.pointerId);
      seek(e);
    });
    grab.addEventListener('pointermove', (e) => {
      if (dragging) seek(e);
    });
    for (const type of ['pointerup', 'pointercancel']) {
      grab.addEventListener(type, () => {
        dragging = false;
        wake();
      });
    }
  }
  if (!coarse) enableDrag();

  root.classList.add('live');

  return {
    layout,
    draw(f: Frame) {
      readTheme(f.colors);
      const busy = drawTitles(f);
      const rolling = drawRuler(f);
      settle = false;
      return busy || rolling;
    },
    /** Back to the plain page: the h1 is painted again. */
    reset() {
      settle = true;
      setFlying(false);
    },
  };
}
