// The stage: one clock, one set of measurements and one WebGL2 canvas for every scene of the page.
// The loop only runs while something moves; scrolling, the pointer, a resize or a theme change wake it.
import { token } from '../ink-color.js';
import { isPaused, onPauseChange } from '../pause.ts';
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
  colors: { paper: Rgb; ink: Rgb; ink2: Rgb; accent: Rgb; muted: Rgb };
}

/** Draws one frame and says whether it needs another one. */
type Draw = (frame: Frame) => boolean;
/** Same for a section, only called while it is on screen; `pin` runs 0..1 through a pinned section. */
type SceneDraw = (frame: Frame, rect: DOMRect, pin: number) => boolean;
interface Scene { el: Element; draw: SceneDraw }

const AWAY = -1e4;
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
let raf = 0;
let previous = 0;
let measured = '';

function readColors() {
  return { paper: token('--paper'), ink: token('--ink'), ink2: token('--ink-2'), accent: token('--accent'), muted: token('--ink-muted') };
}

/** The shared context, created by the first scene that asks for it; null without WebGL2. */
export function stageGL() {
  if (gl === undefined) {
    gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (gl) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      document.documentElement.classList.add('gl');
      sizeCanvas();
    }
  }
  return gl;
}

function sizeCanvas() {
  const width = Math.round(frame.width * frame.dpr);
  const height = Math.round(frame.height * frame.dpr);
  if (!gl || (canvas.width === width && canvas.height === height)) return;
  canvas.width = width;
  canvas.height = height;
  gl.viewport(0, 0, width, height);
}

// Without the context the sections go back to their plain form (html.gl gates the hidden states)
canvas.addEventListener('webglcontextlost', () => {
  gl = null;
  scenes.length = 0;
  document.documentElement.classList.remove('gl');
});

export function addDraw(draw: Draw, layout?: (frame: Frame) => void) {
  draws.push(draw);
  if (layout) layouts.push(layout);
}

export function addScene(el: Element, draw: SceneDraw, layout?: (frame: Frame) => void) {
  scenes.push({ el, draw });
  if (layout) layouts.push(layout);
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

  const visible = scenes
    .map((scene) => ({ ...scene, rect: scene.el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.bottom > 0 && rect.top < f.height);
  if (gl && (visible.length || painted)) {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    painted = visible.length > 0;
  }
  for (const { draw, rect } of visible) busy = draw(f, rect, clamp(-rect.top / Math.max(1, rect.height - f.height))) || busy;
  for (const draw of draws) busy = draw(f) || busy;

  if (busy && running) raf = requestAnimationFrame(tick);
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
}

export function stop() {
  running = false;
  cancelAnimationFrame(raf);
  raf = 0;
}
