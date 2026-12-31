// Inline styles of the scenes: written only when they change, and all removable, so the page can go
// back to its plain form (reduced motion switched on, WebGL context lost).
type StyleName = 'transform' | 'opacity' | 'visibility' | 'width' | 'height' | 'fontSize';

const styled = new Map<HTMLElement, Set<StyleName>>();
const flagged = new Map<Element, Set<string>>();

export function setStyle(el: HTMLElement, name: StyleName, value: string) {
  if (el.style[name] === value) return;
  el.style[name] = value;
  const names = styled.get(el) ?? new Set();
  styled.set(el, names.add(name));
}

export function setClass(el: Element, name: string, on: boolean) {
  if (el.classList.contains(name) === on) return;
  el.classList.toggle(name, on);
  const names = flagged.get(el) ?? new Set();
  flagged.set(el, names.add(name));
}

/** Undoes every inline style and class of the scenes under `root`. */
export function clearStyles(root: Element) {
  for (const [el, names] of styled) {
    if (!root.contains(el)) continue;
    for (const name of names) el.style[name] = '';
    styled.delete(el);
  }
  for (const [el, names] of flagged) {
    if (!root.contains(el)) continue;
    el.classList.remove(...names);
    flagged.delete(el);
  }
}
