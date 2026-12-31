// The biography is inked at reading pace: each word takes its colour when it crosses the reading line.
import type { Frame } from './stage.ts';
import { setClass } from './dom.ts';

export function createReading(host: HTMLElement) {
  const texts: Text[] = [];
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push(walker.currentNode as Text);

  const words = texts.flatMap((text) => {
    const pieces = text.data.split(/(\s+)/).map((piece) => {
      if (!piece.trim()) return document.createTextNode(piece);
      const word = document.createElement('span');
      word.className = 'word';
      word.textContent = piece;
      return word;
    });
    text.replaceWith(...pieces);
    return pieces.filter((piece) => piece instanceof HTMLElement).map((el) => ({ el, y: 0 }));
  });
  let read = 0;

  return {
    layout({ scroll }: Frame) {
      const { left, width } = host.getBoundingClientRect();
      for (const word of words) {
        const rect = word.el.getBoundingClientRect();
        word.y = rect.top + scroll + ((rect.left - left) / Math.max(1, width)) * rect.height;
      }
    },
    draw(f: Frame) {
      const line = f.paused ? Infinity : f.scroll + f.height * 0.74;
      for (; read < words.length && words[read]!.y < line; read++) setClass(words[read]!.el, 'read', true);
      for (; read > 0 && words[read - 1]!.y > line; read--) setClass(words[read - 1]!.el, 'read', false);
      return false;
    },
  };
}
