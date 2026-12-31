// The page has a single pause switch, the hero button: the ink name, the watermark and the motion
// engine all follow it. The choice is remembered.
const STORAGE_KEY = 'portfolio_ink';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const button = document.querySelector<HTMLButtonElement>('.ink-pause');
const listeners = new Set<(paused: boolean) => void>();
let paused = stored();

function stored() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'off';
  } catch {
    return false;
  }
}

function store() {
  try {
    if (paused) localStorage.setItem(STORAGE_KEY, 'off');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable: the choice lasts for this page only */
  }
}

export const isPaused = () => paused;

export function onPauseChange(fn: (paused: boolean) => void) {
  listeners.add(fn);
}

function render() {
  document.documentElement.toggleAttribute('data-paused', paused);
  if (!button) return;
  // Not `hidden`: its UA display:none would reflow the row when the button appears.
  button.dataset.usable = String(!reduced.matches);
  button.setAttribute('aria-pressed', String(paused));
  button.textContent = (paused ? button.dataset.labelResume : button.dataset.labelPause) ?? '';
}

button?.addEventListener('click', () => {
  paused = !paused;
  store();
  render();
  for (const fn of listeners) fn(paused);
});
reduced.addEventListener('change', render);
render();
