// The stage: one clock, one set of measurements and one WebGL2 canvas for every scene of the page.
// The loop only runs while something moves; scrolling, the pointer, a resize or a theme change wake it.
import { token } from '../ink-color.js';
import { isPaused, onPauseChange } from '../pause.ts';
import { clearStyles } from './dom.ts';
import { clamp, damp } from './math.ts';

type Rgb = [number, number, number];

export interface Frame {
  width: number;
  height: number;
  dpr: number;
  scroll: number;
  maxScroll: number;
  /** Smoothed scroll speed, px/s. */
  velocity: number;
  /** Seconds since the previous frame. */
  dt: number;
  /** Seconds of motion since the start: it stands still while the page is paused. */
  time: number;
  paused: boolean;
  pointer: { x: number; y: number };
  colors: { ink: Rgb; ink2: Rgb; accent: Rgb };
}

/** Draws one frame and says whether it still has something to move on its own. */
type Draw = (frame: Frame) => boolean;
/** Same for a section, only called while it is on screen; `pin` runs 0..1 through a pinned section. */
type SceneDraw = (frame: Frame, rect: DOMRect, pin: number) => boolean;
interface Scene {
  el: Element;
  draw: SceneDraw;
  /** Paints on the shared canvas (the project covers have their own). */
  paints: boolean;
}

const AWAY = -1e4;
/** Touch devices: without input for this long, nothing keeps the loop (and the battery) going. */
const IDLE_MS = 2500;
/** Longest wait for the page to stop scrolling before the scenes come in. */
const STILL_MS = 2500;
export const coarse = matchMedia('(pointer: coarse)').matches;

export const canvas = document.createElement('canvas');
canvas.className = 'stage';
canvas.setAttribute('aria-hidden', 'true');

export const frame: Frame = {
  width: 1, height: 1, dpr: 1, scroll: 0, maxScroll: 1, velocity: 0, dt: 0, time: 0, paused: isPaused(),
  pointer: { x: AWAY, y: AWAY }, colors: readColors(),
};

const draws: Draw[] = [];
const layouts: ((frame: Frame) => void)[] = [];
const scenes: Scene[] = [];
let gl: WebGL2RenderingContext | null | undefined;
let painted = false;
let running = false;
/** The sections are showing their scenes (html.gl). */
let staged = false;
let raf = 0;
let previous = 0;
let lastInput = 0;
let measured = '';

function readColors() {
  return { ink: token('--ink'), ink2: token('--ink-2'), accent: token('--accent') };
}

/** The shared context; null without WebGL2. */
export function stageGL() {
  if (gl === undefined) {
    gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    gl?.enable(gl.BLEND);
    gl?.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  return gl;
}

/**
 * Switches the sections between their plain form and their scenes (html.gl). Some change height, so
 * the section being read is put back where it was: a deep link or a reload never loses its place.
 */
function showScenes(on: boolean) {
  if (staged === on) return;
  staged = on;
  const root = document.documentElement;
  const anchor = [...document.querySelectorAll('section[id]')].findLast((s) => s.getBoundingClientRect().top <= innerHeight * 0.3);
  const before = anchor?.getBoundingClientRect().top ?? 0;
  root.style.overflowAnchor = 'none';
  root.classList.toggle('gl', on);
  if (!on) clearStyles(document.body);
  const shift = scrollY > 0 && anchor ? anchor.getBoundingClientRect().top - before : 0;
  if (shift) scrollBy({ top: shift, behavior: 'instant' });
  requestAnimationFrame(() => { root.style.overflowAnchor = ''; });
}

function sizeCanvas() {
  const width = Math.round(frame.width * frame.dpr);
  const height = Math.round(frame.height * frame.dpr);
  if (!gl || (canvas.width === width && canvas.height === height)) return;
  canvas.width = width;
  canvas.height = height;
  gl.viewport(0, 0, width, height);
}

/** Runs `then` once the page is still: a smooth scroll to a #section would miss it if heights changed. */
function whenStill(then: () => void) {
  const limit = performance.now() + STILL_MS;
  let last = NaN;
  let still = 0;
  const check = () => {
    still = scrollY === last ? still + 1 : 0;
    last = scrollY;
    if (still >= 4 || performance.now() > limit) then();
    else requestAnimationFrame(check);
  };
  check();
}

canvas.addEventListener('webglcontextlost', () => {
  gl = null;
  scenes.length = 0;
  showScenes(false);
  measure(true);
});

export function addDraw(draw: Draw, layout?: (frame: Frame) => void) {
  draws.push(draw);
  if (layout) layouts.push(layout);
}

export function addScene(el: Element, draw: SceneDraw, { layout, paints = true }: { layout?: (frame: Frame) => void; paints?: boolean } = {}) {
  scenes.push({ el, draw, paints });
  if (!layout) return;
  layouts.push(layout);
  if (running) layout(frame); // a scene that was waiting for its images
}

/** Measures again when the layout really changed (or always, with `force`). */
export function measure(force = false) {
  // On touch the browser bar resizes the window in the middle of a scroll: the canvas is 100lvh
  // tall and height-only changes are ignored.
  const height = coarse ? canvas.offsetHeight || innerHeight : innerHeight;
  const scrollHeight = document.documentElement.scrollHeight;
  const key = `${innerWidth} ${height} ${scrollHeight}`;
  if (key === measured && !force) return;
  measured = key;
  frame.width = innerWidth;
  frame.height = height;
  frame.dpr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
  frame.maxScroll = Math.max(1, scrollHeight - height);
  frame.scroll = scrollY;
  sizeCanvas();
  for (const layout of layouts) layout(frame);
  wake();
}

export function wake() {
  lastInput = performance.now();
  if (raf || !running) return;
  previous = performance.now();
  raf = requestAnimationFrame(tick);
}

function tick(now: number) {
  raf = 0;
  const f = frame;
  f.dt = clamp((now - previous) / 1000, 0.001, 0.05);
  previous = now;
  const scroll = scrollY;
  f.velocity = damp(f.velocity, (scroll - f.scroll) / f.dt, 14, f.dt);
  f.scroll = scroll;
  if (!f.paused) f.time += f.dt;

  let busy = Math.abs(f.velocity) > 1;
  if (!busy) f.velocity = 0;

  const visible = (staged ? scenes : [])
    .map((scene) => ({ ...scene, rect: scene.el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.bottom > 0 && rect.top < f.height);
  const paints = visible.some((scene) => scene.paints);
  if (gl && (paints || painted)) {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    painted = paints;
  }
  for (const { draw, rect } of visible) busy = draw(f, rect, clamp(-rect.top / Math.max(1, rect.height - f.height))) || busy;
  for (const draw of draws) busy = draw(f) || busy;

  if (busy && running && !(coarse && now - lastInput > IDLE_MS)) raf = requestAnimationFrame(tick);
}

const leave = () => {
  frame.pointer = { x: AWAY, y: AWAY };
  wake();
};

let listening = false;
function listen() {
  if (listening) return;
  listening = true;
  document.body.append(canvas);
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => measure());
  addEventListener('pointermove', (e) => {
    frame.pointer = { x: e.clientX, y: e.clientY };
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  for (const type of ['pointerup', 'pointercancel'] as const) {
    addEventListener(type, (e) => {
      if (e.pointerType === 'touch') leave();
    });
  }
  // The event, not an import: theme.js stays inlined in the page
  document.addEventListener('themechange', () => {
    frame.colors = readColors();
    wake();
  });
  onPauseChange((paused) => {
    frame.paused = paused;
    wake();
  });
  new ResizeObserver(() => measure()).observe(document.body);
}

export function start() {
  running = true;
  listen();
  measure(true);
  whenStill(() => {
    if (!running || !gl || !scenes.length) return;
    showScenes(true);
    measure(true);
  });
}

export function stop() {
  running = false;
  cancelAnimationFrame(raf);
  raf = 0;
  showScenes(false);
}
