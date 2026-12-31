// Motion engine: everything that moves with the page. Loaded by boot.ts once the page is idle.
import { createCareer } from './career.ts';
import { createCovers } from './covers.ts';
import { createLetter } from './letter.ts';
import { createPortrait } from './portrait.ts';
import { createList, createSheets } from './projects.ts';
import { createRail } from './rail.ts';
import { createReading } from './reading.ts';
import { createSkills } from './skills.ts';
import { addDraw, addScene, measure, stageGL, start as startStage, stop as stopStage } from './stage.ts';

const root = document.querySelector<HTMLElement>('.rail');
const rail = root && createRail(root);
if (rail) addDraw(rail.draw, rail.layout);

/** The ink scenes need WebGL2; without it, or if one fails to build, the sections stay plain. */
function createScenes(gl: WebGL2RenderingContext) {
  const about = document.getElementById('about');
  const portrait = about?.querySelector<HTMLImageElement>('.portrait img');
  const bio = about?.querySelector<HTMLElement>('.bio');
  if (about && bio) {
    const reading = createReading(bio);
    addScene(about, reading.draw, { layout: reading.layout, paints: false });
  }
  if (about && portrait) {
    createPortrait(gl, portrait).then((draw) => addScene(about, draw), (error) => console.warn('[motion] portrait stays plain', error));
  }

  const section = document.getElementById('career');
  const career = section && createCareer(gl, section);
  if (career) addScene(section, career.draw, { layout: career.layout });

  const pile = document.querySelector<HTMLElement>('.sheets');
  const more = document.querySelector<HTMLElement>('.more-projects');
  const covers = createCovers();
  if (covers && pile && more) {
    const sheets = createSheets(pile, covers);
    addScene(pile, sheets.draw, { layout: sheets.layout, paints: false });
    const list = createList(more, covers);
    if (list) addScene(more, list.draw, { paints: false });
  }

  const skills = document.getElementById('skills');
  if (skills) addScene(skills, createSkills(gl, skills));

  const contact = document.getElementById('contact');
  const letter = contact && createLetter(gl, contact);
  if (letter) addScene(contact, letter);
}

const gl = stageGL();
if (gl) {
  try {
    createScenes(gl);
  } catch (error) {
    console.warn('[motion] some sections stay plain', error);
  }
}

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
