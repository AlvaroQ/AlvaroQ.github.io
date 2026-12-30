// Motion engine: everything that moves with the page. Loaded by boot.ts once the page is idle.
import { createRail } from './rail.ts';
import { addDraw, measure, start as startStage, stop as stopStage } from './stage.ts';

const root = document.querySelector<HTMLElement>('.rail');
const rail = root && createRail(root);
if (rail) addDraw(rail.draw, rail.layout);

// Letter positions depend on the fonts and on the hero entrance having finished
const remeasure = () => measure(true);
document.fonts.ready.then(remeasure);
Promise.all(['900 40px Fraunces', '600 40px Fraunces', '600 12px "JetBrains Mono"'].map((font) => document.fonts.load(font))).then(remeasure);
document.querySelector('.ink-box')?.addEventListener('animationend', remeasure);

export const start = startStage;

export function stop() {
  stopStage();
  rail?.reset();
}
