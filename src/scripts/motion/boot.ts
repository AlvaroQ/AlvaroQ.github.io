// Loads the motion engine after the page, when it is idle, and only where motion is welcome.
// Same condition as the `ruler` variant in global.css: without it the page is the plain one.
const allowed = matchMedia('(scripting: enabled) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
let engine: Promise<typeof import('./main.ts')> | undefined;

function sync() {
  if (allowed.matches) {
    engine ??= import('./main.ts');
    engine.then(({ start }) => allowed.matches && start()).catch((error) => console.error('[motion] could not start', error));
  } else {
    engine?.then(({ stop }) => stop());
  }
}

function whenIdle() {
  if ('requestIdleCallback' in window) requestIdleCallback(sync, { timeout: 1000 });
  else setTimeout(sync, 200);
}

allowed.addEventListener('change', sync);
if (document.readyState === 'complete') whenIdle();
else addEventListener('load', whenIdle, { once: true });
