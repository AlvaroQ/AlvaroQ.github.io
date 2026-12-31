// Geometry of the living ruler, free of the DOM so it can be tested: where each letter of a title
// is while it waits at the bottom, climbs the ruler and settles in the dock.
import { clamp, ease, lerp } from './math.ts';

export interface Point { x: number; y: number }
export interface Pose extends Point { size: number; turn: number }

/** Font size of a waiting title and of a title riding the ruler, in px. */
export const REST_SIZE = 15;
export const RIDE_SIZE = 21;

/** Percentage between two ticks: the finest step that keeps them more than 26 px apart. */
export function tickStep(docHeight: number) {
  return [0.1, 0.2, 0.5, 1, 2].find((step) => (docHeight * step) / 100 > 26) ?? 2;
}

/** Progress of letter `j` of `n` inside the flight of its title: the last letter leads. */
export function stagger(progress: number, j: number, n: number) {
  return clamp(1 + (progress - 1) * 1.9 + (j / n) * 0.9);
}

/** From the waiting line (t = 0) to the ruler, read upwards (t = 1). */
export function ridePose(t: number, j: number, wait: Point, rail: Point): Pose {
  const a = ease(t);
  const arc = Math.sin(a * Math.PI);
  return {
    x: lerp(wait.x, rail.x, a) - arc * (26 + j * 5),
    y: lerp(wait.y, rail.y, a) - arc * 30,
    size: lerp(REST_SIZE, RIDE_SIZE, a) + arc * 9,
    turn: a ? -90 * a - arc * 40 : 0,
  };
}

/** From any pose (t = 0) to the dock at the top (t = 1). `gentle` keeps the big hero letters calmer. */
export function dockPose(from: Pose, t: number, j: number, dock: Point & { size: number }, gentle: boolean): Pose {
  if (t === 0) return from;
  const b = ease(t);
  const arc = Math.sin(b * Math.PI);
  const odd = j % 2 === 1;
  return {
    x: lerp(from.x, dock.x, b) - arc * (46 + (j % 3) * 18) * (gentle ? 0.35 : 1),
    y: lerp(from.y, dock.y, b) + arc * (odd ? 26 : -14),
    size: lerp(from.size, dock.size, b),
    turn: lerp(from.turn, 0, b) - arc * (gentle ? -24 : 55) * (odd ? 1 : 0.6),
  };
}

export interface View {
  height: number;
  scroll: number;
  /** Motion paused: titles change place without flying. */
  calm: boolean;
}

/** How far the title of a section starting at `top` has climbed (ride) and settled (dock). */
export function linkStates(top: number, { height, scroll, calm }: View) {
  const y = top - scroll;
  const dock = clamp((height * 0.46 - y) / (height * 0.34));
  if (calm) return { ride: Math.round(dock), dock: Math.round(dock) };
  // A section already on screen at the top of the page still waits for the first scroll
  return { ride: clamp((Math.min(height * 0.98, top) - y) / (height * 0.22)), dock };
}

/** Same for the hero name, which flies straight from the h1. */
export function nameDock({ height, scroll, calm }: View) {
  const dock = clamp((scroll - height * 0.04) / (height * 0.5));
  return calm ? Math.floor(dock) : dock;
}
