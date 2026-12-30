// Deterministic checks over the built site. `npm run verify` builds first; on its own,
// run `npm run build` before `node --test scripts/`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const SITE = 'https://alvaroq.github.io/';
const pages = { es: 'index.html', en: 'en/index.html' };

function read(rel) {
  const path = dist + rel;
  assert.ok(existsSync(path), `missing ${rel}: run the build first`);
  return readFileSync(path, 'utf8');
}

const html = Object.fromEntries(Object.entries(pages).map(([lang, rel]) => [lang, read(rel)]));
const dom = Object.fromEntries(Object.entries(html).map(([lang, src]) => [lang, parse(src)]));

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}${e.name}/`) : [`${dir}${e.name}`]));
}

// "15+ years", "+15 años", "más de 15 años", "over 15 years", with or without tags in between.
const YEARS_CLAIM = /(\d+)\s*\+\s*(?:<[^>]+>\s*)*(?:años|years)|\+\s*(\d+)\s*(?:<[^>]+>\s*)*(?:años|years)|(?:más de|over)\s*(?:<[^>]+>\s*)*(\d+)\s*(?:<[^>]+>\s*)*(?:años|years)/gi;

test('a single years-of-experience figure across both pages', () => {
  const figures = new Set();
  for (const src of Object.values(html)) {
    for (const m of src.matchAll(YEARS_CLAIM)) {
      // The "+8 años / en B-FY" stat is the tenure at the current company, not the experience
      // figure; its label (dt) precedes the figure (dd) in the markup.
      const before = src.slice(Math.max(0, m.index - 300), m.index).replace(/<[^>]+>/g, ' ');
      if (/(en|at) B-FY\s*$/.test(before)) continue;
      figures.add(m[1] ?? m[2] ?? m[3]);
    }
  }
  assert.ok(figures.size > 0, 'no years claim found');
  assert.deepEqual([...figures], [[...figures][0]], `conflicting figures: ${[...figures].join(', ')}`);
});

for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: exactly one h1`, () => {
    assert.equal(root.querySelectorAll('h1').length, 1);
  });

  test(`${lang}: every target=_blank link has rel noopener noreferrer`, () => {
    for (const a of root.querySelectorAll('a[target="_blank"]')) {
      const rel = (a.getAttribute('rel') ?? '').split(/\s+/);
      assert.ok(rel.includes('noopener') && rel.includes('noreferrer'), `${a.getAttribute('href')} lacks rel`);
    }
  });

  test(`${lang}: images with width descriptors declare sizes`, () => {
    for (const img of root.querySelectorAll('img[srcset]')) {
      if (/\s\d+w(,|$)/.test(img.getAttribute('srcset'))) assert.ok(img.getAttribute('sizes'), `${img.getAttribute('src')} lacks sizes`);
    }
  });

  test(`${lang}: canonical, reciprocal hreflang and x-default`, () => {
    const self = lang === 'es' ? SITE : `${SITE}en/`;
    assert.equal(root.querySelector('link[rel="canonical"]')?.getAttribute('href'), self);
    const alternates = Object.fromEntries(root.querySelectorAll('link[rel="alternate"][hreflang]').map((l) => [l.getAttribute('hreflang'), l.getAttribute('href')]));
    assert.deepEqual(alternates, { es: SITE, en: `${SITE}en/`, 'x-default': SITE });
  });

  test(`${lang}: JSON-LD parses and describes the page`, () => {
    const blocks = root.querySelectorAll('script[type="application/ld+json"]');
    assert.equal(blocks.length, 1);
    const data = JSON.parse(blocks[0].textContent);
    const types = data['@graph'].map((n) => n['@type']);
    assert.deepEqual(types, ['Person', 'WebSite', 'ProfilePage']);
  });

  test(`${lang}: decorative canvases are hidden from assistive tech`, () => {
    const canvases = root.querySelectorAll('canvas');
    assert.ok(canvases.length > 0);
    for (const c of canvases) {
      const hidden = c.getAttribute('aria-hidden') === 'true' || c.closest('[aria-hidden="true"]');
      assert.ok(hidden, `canvas.${c.getAttribute('class')} is exposed`);
    }
  });
}

test('both pages render the same sections', () => {
  const ids = (root) => root.querySelectorAll('section[id]').map((s) => s.id);
  assert.deepEqual(ids(dom.en), ids(dom.es));
  assert.ok(ids(dom.es).length >= 6);
});

test('no source maps or .DS_Store in dist', () => {
  const stray = walk(dist).filter((f) => f.endsWith('.map') || f.endsWith('.DS_Store'));
  assert.deepEqual(stray, []);
});

const PROJECTS = 8;

// Widgets are Astro components (P5a): native dialogs, case studies rendered at build time.
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: one project dialog and one case template per project`, () => {
    assert.equal(root.querySelectorAll('dialog#project-modal').length, 1);
    const cases = root.querySelectorAll('template[data-case]');
    assert.equal(cases.length, PROJECTS);
    assert.equal(new Set(cases.map((t) => t.getAttribute('data-case'))).size, PROJECTS);
  });

  test(`${lang}: the chat is a named dialog with a live log and a labelled input`, () => {
    const dialog = root.querySelector('dialog#chat-dialog');
    assert.ok(dialog, 'dialog#chat-dialog missing');
    assert.ok(dialog.getAttribute('aria-labelledby') || dialog.getAttribute('aria-label'));
    assert.ok(dialog.querySelector('[role="log"][aria-live="polite"]'));
    const input = dialog.querySelector('input');
    assert.ok(input && dialog.querySelector(`label[for="${input.id}"]`), 'input without <label>');
    assert.equal(input.getAttribute('maxlength'), '500');
    // The API answers 429 over 20 questions/minute; the widget needs a message for it, in the page language.
    const limited = lang === 'es' ? 'Demasiadas preguntas seguidas. Espera un minuto e inténtalo de nuevo.' : 'Too many questions in a row. Wait a minute and try again.';
    assert.equal(dialog.getAttribute('data-rate-limited'), limited);
  });

  test(`${lang}: chat strings are in the page language`, () => {
    const close = lang === 'es' ? 'Cerrar chat' : 'Close chat';
    assert.ok(html[lang].includes(close), `"${close}" not found`);
  });

  test(`${lang}: no public widget scripts and no inline event handlers`, () => {
    assert.equal(root.querySelectorAll('script[src^="/scripts/"]').length, 0);
    const handlers = root.querySelectorAll('*').flatMap((el) => Object.keys(el.attributes).filter((a) => /^on/i.test(a)).map((a) => `${el.tagName}[${a}]`));
    assert.deepEqual(handlers, []);
  });
}

// Strict CSP (P2): Astro's security.csp meta, hashes for every inline script and style.
import { createHash } from 'node:crypto';

const CHAT_ORIGIN = 'https://portfolio-chatbot.alvaroq-dev.workers.dev';
const sha256 = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

function policy(root) {
  const metas = root.querySelectorAll('meta[http-equiv="content-security-policy" i]');
  assert.equal(metas.length, 1, 'expected exactly one CSP meta');
  return Object.fromEntries(
    metas[0].getAttribute('content').split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
      const [name, ...values] = d.split(/\s+/);
      return [name, values];
    }),
  );
}

for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: strict CSP`, () => {
    const csp = policy(root);
    assert.deepEqual(csp['default-src'], ["'none'"]);
    for (const d of ['script-src', 'style-src']) {
      assert.ok(csp[d], `${d} missing`);
      assert.ok(!csp[d].includes("'unsafe-inline'") && !csp[d].includes("'unsafe-eval'"), `${d} is not strict`);
    }
    assert.deepEqual(csp['connect-src'], [CHAT_ORIGIN]);
    for (const d of ['base-uri', 'object-src', 'form-action']) assert.deepEqual(csp[d], ["'none'"], d);
    // Self-hosted case videos only (the invirtiendo promo); no third-party players.
    assert.deepEqual(csp['media-src'], ["'self'"]);
    assert.ok('upgrade-insecure-requests' in csp);
  });

  test(`${lang}: every inline script and style is allowed by hash`, () => {
    const csp = policy(root);
    const scripts = root.querySelectorAll('script:not([src])').filter((s) => s.getAttribute('type') !== 'application/ld+json');
    assert.ok(scripts.length > 0);
    for (const s of scripts) assert.ok(csp['script-src'].includes(sha256(s.textContent)), `inline script not hashed: ${s.textContent.slice(0, 60)}`);
    for (const s of root.querySelectorAll('style')) assert.ok(csp['style-src'].includes(sha256(s.textContent)), 'inline style not hashed');
  });

  test(`${lang}: no style attributes (a hashed style-src blocks them)`, () => {
    const styled = root.querySelectorAll('[style]').map((el) => `${el.tagName}[style="${el.getAttribute('style')}"]`);
    assert.deepEqual(styled, []);
  });

  test(`${lang}: referrer policy`, () => {
    assert.equal(root.querySelector('meta[name="referrer"]')?.getAttribute('content'), 'strict-origin-when-cross-origin');
  });
}

for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: external links use https`, () => {
    const insecure = root.querySelectorAll('a[href]').map((a) => a.getAttribute('href')).filter((h) => /^[a-z]+:/i.test(h) && !/^(https:|mailto:)/i.test(h));
    assert.deepEqual(insecure, []);
  });
}

// Open source: a section after projects, outside the navigation pill, one entry per contribution.
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: open source section follows projects and stays out of the nav`, () => {
    const ids = root.querySelectorAll('section[id]').map((s) => s.id);
    assert.equal(ids[ids.indexOf('projects') + 1], 'opensource');
    assert.equal(root.querySelector('#main-nav a[href="#opensource"]'), null);
    const section = root.querySelector('section#opensource');
    assert.equal(section.querySelectorAll('.contribution').length, 3);
    assert.equal(section.querySelectorAll('.status-merged').length, 2);
    const hrefs = section.querySelectorAll('a').map((a) => a.getAttribute('href'));
    assert.ok(hrefs.includes('https://github.com/Gentleman-Programming/gentle-shell-gpui/pull/743'));
    assert.ok(hrefs.includes('https://github.com/gmrtd/gmrtd/issues/651'));
  });
}

// Living ruler: real links in the HTML (one per section, in page order); the flying letters are decoration.
const RAIL_LABELS = {
  es: ['Álvaro Quintana', 'Sobre mí', 'Trayectoria', 'Proyectos', 'Open source', 'Habilidades', 'Contacto'],
  en: ['Álvaro Quintana', 'About', 'Career', 'Projects', 'Open source', 'Skills', 'Contact'],
};
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: the ruler links every section in page order`, () => {
    const links = root.querySelectorAll('.rail nav a');
    assert.deepEqual(links.map((a) => a.getAttribute('href').slice(1)), root.querySelectorAll('section[id]').map((s) => s.id));
    assert.deepEqual(links.map((a) => a.textContent.trim()), RAIL_LABELS[lang]);
    assert.ok(root.querySelector('.rail nav').getAttribute('aria-label'));
  });

  test(`${lang}: the ruler decoration is hidden from assistive tech`, () => {
    for (const el of ['.rail canvas', '.rail .flight']) assert.equal(root.querySelector(el)?.getAttribute('aria-hidden'), 'true', el);
  });

  test(`${lang}: the motion engine is imported on demand, never with the page`, () => {
    const loader = root.querySelectorAll('script[src]').map((s) => s.getAttribute('src')).find((src) => src.includes('/Rail.'));
    const engine = read(loader.slice(1)).match(/import\([`"']\.\/([\w.-]+\.js)[`"']\)/)?.[1];
    assert.ok(engine, 'the loader has no dynamic import');
    assert.ok(existsSync(`${dist}_astro/${engine}`), engine);
    assert.ok(!html[lang].includes(engine), `${engine} is requested by the page`);
  });
}

// Accessibility (P3): extended-link cards and accessible names that start with the visible text.
const visibleText = (el) => {
  const clone = el.clone();
  for (const hidden of clone.querySelectorAll('.sr-only, [aria-hidden="true"]')) hidden.remove();
  return clone.textContent.replace(/\s+/g, ' ').trim();
};

for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: no ARIA roles on articles`, () => {
    assert.deepEqual(root.querySelectorAll('article[role]').map((a) => a.getAttribute('role')), []);
  });

  test(`${lang}: one case button inside the heading of each card`, () => {
    const cards = root.querySelectorAll('article.card');
    assert.equal(cards.length, PROJECTS);
    for (const card of cards) {
      const buttons = card.querySelectorAll('h3 button[data-open-case]');
      assert.equal(buttons.length, 1, card.querySelector('h3')?.textContent);
      assert.ok(!card.hasAttribute('tabindex') && !card.hasAttribute('aria-label'));
    }
  });

  test(`${lang}: accessible names start with the visible text`, () => {
    const bad = [];
    // Controls only (WCAG 2.5.3 label in name); landmarks and regions may carry any name.
    for (const el of root.querySelectorAll('a[aria-label], button[aria-label], [role="button"][aria-label], [role="link"][aria-label]')) {
      const visible = visibleText(el);
      if (!/[\p{L}\p{N}]/u.test(visible)) continue; // icon-only controls: the label is the name
      const name = el.getAttribute('aria-label').trim();
      if (!name.toLowerCase().startsWith(visible.toLowerCase())) bad.push(`"${visible}" → "${name}"`);
    }
    assert.deepEqual(bad, []);
  });
}

// Assets (P5b): no orphan image masters, linked icons exist, one OG image per language.
test('no unreferenced images in dist/_astro', () => {
  const text = walk(dist).filter((f) => /\.(html|css|js)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
  const orphans = walk(`${dist}_astro/`).filter((f) => /\.(jpe?g|png|webp|avif)$/.test(f)).map((f) => f.split('/').pop()).filter((name) => !text.includes(name));
  assert.deepEqual(orphans, []);
});

for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: linked icons and the OG image exist`, () => {
    const hrefs = [
      ...root.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').map((l) => l.getAttribute('href')),
      root.querySelector('meta[property="og:image"]').getAttribute('content'),
    ];
    for (const href of hrefs) assert.ok(existsSync(dist + new URL(href, SITE).pathname.slice(1)), `missing ${href}`);
  });
}

test('each language has its own OG image', () => {
  const og = (root) => root.querySelector('meta[property="og:image"]').getAttribute('content');
  assert.notEqual(og(dom.es), og(dom.en));
});

// Content refresh (project-ripple T1): unnumbered sections, project list and covers.
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: section headings and navigation carry no numbers`, () => {
    for (const section of root.querySelectorAll('section[id]')) {
      const heading = section.querySelector('h2')?.parentNode;
      if (!heading) continue;
      const numbered = heading.querySelectorAll('p, span').filter((el) => /^\s*\d{1,2}\s*$/.test(el.textContent));
      assert.deepEqual(numbered.map((el) => el.textContent.trim()), [], `#${section.id}`);
    }
    for (const link of root.querySelectorAll('#main-nav a')) assert.doesNotMatch(link.textContent.trim(), /^\d/);
  });

  test(`${lang}: acta-minutes opens the list and invirtiendo replaces Cartera Investing`, () => {
    const titles = root.querySelectorAll('article.card h3 button').map((b) => b.textContent.trim());
    assert.deepEqual(titles.slice(0, 6), ['acta-minutes', 'invirtiendo', 'Briefing Mundial', 'Chart Analyzer', 'Adivina Perro', 'RAG Chatbot']);
    assert.ok(!html[lang].includes('Cartera Investing'), 'old project name still on the page');
    const first = root.querySelector('article.card .label-ui span').textContent.replace(/\s+/g, ' ').trim();
    assert.match(first, new RegExp(`01 / ${String(PROJECTS).padStart(2, "0")}$`));
  });

  test(`${lang}: Chart Analyzer is a live featured project on its new deployment, RAG Chatbot is compact`, () => {
    const cards = root.querySelectorAll('article.card');
    const byTitle = (title) => cards.find((c) => c.querySelector('h3 button')?.textContent.trim() === title);
    const chart = byTitle('Chart Analyzer');
    assert.ok(chart.classList.contains('card-feature'), 'Chart Analyzer is not a featured row');
    assert.ok(byTitle('RAG Chatbot').classList.contains('card-compact'), 'RAG Chatbot is not in the compact grid');
    assert.ok(chart.querySelector('.badge-live'), 'Chart Analyzer has no live badge');
    assert.ok(chart.toString().includes('href="https://chart-analyzer-and-stock-news.vercel.app/"'), 'new demo URL missing');
    assert.ok(chart.toString().includes('href="https://github.com/AlvaroQ/chart-analyzer-and-stock-news"'), 'GitHub link missing');
    assert.ok(!html[lang].includes('project-ia-three.vercel.app'), 'old demo URL still on the page');
  });

  test(`${lang}: only the RAG Chatbot card offers to try it, because it opens the site chat`, () => {
    const cards = root.querySelectorAll('article.card');
    const withChat = cards.filter((c) => c.querySelector('[data-action="open-chat"]')).map((c) => c.querySelector('h3 button').textContent.trim());
    assert.deepEqual(withChat, ['RAG Chatbot']);
    const chart = cards.find((c) => c.querySelector('h3 button')?.textContent.trim() === 'Chart Analyzer');
    assert.doesNotMatch(chart.querySelector('.card-action, .more')?.parentNode.textContent ?? '', lang === 'es' ? /Pruébalo/ : /Try it/);
  });

  test(`${lang}: the first five projects are featured rows and the sixth opens the compact grid`, () => {
    const cards = root.querySelectorAll('article.card');
    assert.equal(cards.length, PROJECTS);
    cards.slice(0, 5).forEach((c, i) => assert.ok(c.classList.contains('card-feature'), `card ${i + 1} is not featured`));
    assert.ok(cards[5].classList.contains('card-compact'), 'card 6 is not compact');
    assert.equal(root.querySelectorAll('article.card-compact').length, PROJECTS - 5);
  });

  test(`${lang}: Briefing Mundial is a live project with no external links`, () => {
    const card = root.querySelectorAll('article.card').find((c) => c.querySelector('h3 button')?.textContent.trim() === 'Briefing Mundial');
    assert.ok(card, 'Briefing Mundial card missing');
    assert.ok(card.querySelector('.badge-live'), 'no live badge');
    assert.equal(card.querySelectorAll('a[href]').length, 0, 'card links out');
    assert.equal(root.querySelectorAll('template[data-case="briefing-mundial"]').length, 1);
  });

  test(`${lang}: every project card has a responsive cover from the asset pipeline`, () => {
    for (const card of root.querySelectorAll('article.card')) {
      const img = card.querySelector('.media img');
      assert.ok(img, card.querySelector('h3')?.textContent.trim());
      assert.match(img.getAttribute('src'), /^\/_astro\//);
      assert.ok(img.getAttribute('srcset') && img.getAttribute('sizes'));
    }
  });
}

// Card alpha overrides must not leak into the modal or change any other card.
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: other cards still use their first modal screenshot as cover`, () => {
    const stem = (img) => img.getAttribute('src').match(/\/_astro\/([\w-]+)\./)?.[1];
    for (const card of root.querySelectorAll('article.card')) {
      const slug = card.querySelector('[data-open-case]').getAttribute('data-open-case');
      if (['acta-minutes', 'briefing-mundial', 'chart-analyzer', 'adivina-perro', 'invirtiendo-site', 'nfc-document-reader'].includes(slug)) continue;
      assert.equal(stem(card.querySelector('.media img')), stem(root.querySelector(`template[data-case="${slug}"] .case-shot img`)), slug);
    }
  });

  test(`${lang}: nfc-document-reader card uses its reading cover while the case keeps the app screenshot`, () => {
    const stem = (img) => img.getAttribute('src').match(/\/_astro\/([\w-]+)\./)?.[1];
    const card = root.querySelector('[data-open-case="nfc-document-reader"]').closest('article.card');
    assert.equal(stem(card.querySelector('.media img')), 'nfc-document-reader-card');
    assert.equal(stem(root.querySelector('template[data-case="nfc-document-reader"] .case-shot img')), 'nfc-document-reader-1-bring-close');
  });

  const promos = { 'acta-minutes': 'acta-minutes', 'invirtiendo-site': 'invirtiendo-site', 'briefing-mundial': 'briefing-mundial-markets',
    'chart-analyzer': 'chart-analyzer-and-stock-news', 'adivina-perro': 'adivina-perro-banner' };
  for (const [slug, shot] of Object.entries(promos)) {
    test(`${lang}: ${slug} card uses its promo cover while the case keeps the real screenshot`, () => {
      const stem = (img) => img.getAttribute('src').match(/\/_astro\/([\w-]+)\./)?.[1];
      const card = root.querySelector(`[data-open-case="${slug}"]`).closest('article.card');
      assert.equal(stem(card.querySelector('.media img')), `${slug}-promo`);
      assert.equal(stem(root.querySelector(`template[data-case="${slug}"] .case-shot img`)), shot);
    });
  }
}

test('personal notes and pasted images are not published', () => {
  const stray = walk(dist).filter((f) => /new_proyect\.md$|orca-paste-/.test(f));
  assert.deepEqual(stray, []);
});

// Project ripple (project-ripple T2): the effect is imported by URL on the first hover only.
const RIPPLE_ATTRS = ['data-ripple-module', 'data-ripple-shader', 'data-ripple-color'];

for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: the ripple scope wraps every project card and names its lazy modules`, () => {
    const scopes = root.querySelectorAll('[data-ripple-module]');
    assert.equal(scopes.length, 1);
    assert.equal(scopes[0].querySelectorAll('article.card').length, PROJECTS);
    for (const attr of RIPPLE_ATTRS) {
      const url = scopes[0].getAttribute(attr);
      assert.match(url ?? '', /^\/_astro\/.+\.js$/, attr);
      assert.ok(existsSync(dist + url.slice(1)), `${attr}: ${url} not emitted`);
    }
  });

  test(`${lang}: no ripple code is requested on the initial load`, () => {
    const scope = root.querySelector('[data-ripple-module]');
    const urls = RIPPLE_ATTRS.map((a) => scope.getAttribute(a));
    const requested = [
      ...root.querySelectorAll('script[src]').map((s) => s.getAttribute('src')),
      ...root.querySelectorAll('link[href]').map((l) => l.getAttribute('href')),
    ];
    for (const url of urls) assert.ok(!requested.includes(url), `${url} is loaded eagerly`);
    const inline = root.querySelectorAll('script:not([src])').map((s) => s.textContent).join('\n');
    assert.doesNotMatch(inline, /import\s*[{*\w][^(]*from|import\s*["']/, 'an inline script has a static import');
  });

  test(`${lang}: the anti-FOUC snippet is the only classic inline script`, () => {
    const classic = root.querySelectorAll('script:not([src])').filter((s) => !['module', 'application/ld+json'].includes(s.getAttribute('type')));
    assert.equal(classic.length, 1);
  });
}

test('modules imported by URL have no static imports (they are emitted raw)', () => {
  const scope = dom.es.querySelector('[data-ripple-module]');
  const modal = dom.es.querySelector('dialog#project-modal')?.getAttribute('data-module');
  for (const url of [...RIPPLE_ATTRS.map((a) => scope.getAttribute(a)), modal]) {
    const src = read(url.slice(1));
    assert.doesNotMatch(src, /^\s*import\s/m, url);
  }
});

for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: small component scripts stay inline (only the hero effects and the motion loader are external)`, () => {
    const external = root.querySelectorAll('script[src]').map((s) => s.getAttribute('src').replace(/^\/_astro\/|\.astro_astro.*$/g, ''));
    assert.deepEqual(external.sort(), ['InkName', 'InkWatermark', 'Rail']);
  });
}

// Full-width ripple without images (project-ripple L6).
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: the ripple scope spans the whole Projects section`, () => {
    const scope = root.querySelector('[data-ripple-module]');
    assert.equal(scope.querySelector('section')?.id, 'projects');
  });
}

test('the ripple never copies the project images', () => {
  const src = read(dom.es.querySelector('[data-ripple-module]').getAttribute('data-ripple-module').slice(1));
  assert.doesNotMatch(src, /texImage2D\([^)]*\b(img|image)\b/i);
});

// Portrait water (feat/content-refresh): the portrait carries its own lazy ripple scope.
const WATER_ATTRS = ['data-water-module', 'data-water-shader', 'data-water-color'];
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: the portrait image sits in a water scope that names the ripple modules lazily`, () => {
    const scopes = root.querySelectorAll('[data-water-module]');
    assert.equal(scopes.length, 1);
    assert.ok(scopes[0].closest('#about figure.portrait'), 'water scope outside the portrait');
    assert.ok(scopes[0].querySelector('img'), 'water scope without the portrait image');
    const ripple = root.querySelector('[data-ripple-module]');
    const requested = root.querySelectorAll('script[src]').map((s) => s.getAttribute('src'));
    WATER_ATTRS.forEach((attr, i) => {
      const url = scopes[0].getAttribute(attr);
      assert.equal(url, ripple.getAttribute(RIPPLE_ATTRS[i]), `${attr} is not the Projects ripple file`);
      assert.ok(!requested.includes(url), `${url} is loaded eagerly`);
    });
  });
}

// "para tema oscuro ¿podrías poner en el color del fondo en vez del blanco que incorpora la imagen?":
// the dark theme shows a cut-out portrait (transparent backdrop) on the frame's paper; the light
// theme keeps the original photo.
/** True when a WebP file carries an alpha channel (VP8X header with the alpha flag). */
const webpHasAlpha = (buf) => buf.toString('ascii', 12, 16) === 'VP8X' && (buf[20] & 0x10) !== 0;
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: the portrait has the photo for the light theme and a transparent cut-out for the dark one`, () => {
    const photo = root.querySelector('#about figure.portrait img.portrait-photo');
    const cutout = root.querySelector('#about figure.portrait img.portrait-cutout');
    assert.ok(photo && cutout, 'missing portrait variant');
    assert.notEqual(photo.getAttribute('src'), cutout.getAttribute('src'));
    for (const img of [photo, cutout]) {
      assert.equal(img.getAttribute('loading'), 'lazy');
      assert.ok(img.getAttribute('alt'), 'portrait without alt');
    }
    assert.equal(cutout.getAttribute('sizes'), photo.getAttribute('sizes'));
    for (const entry of cutout.getAttribute('srcset').split(',')) {
      const url = entry.trim().split(' ')[0];
      assert.ok(webpHasAlpha(readFileSync(dist + url.slice(1))), `${url} has no alpha`);
    }
  });
}

// Career stats (figure + unit, then the label).
const STATS = {
  es: ['+15 años en Tech', '+8 años en B-FY', '4 entornos ANDROID · iOS · WEB · DESKTOP'],
  en: ['+15 years in Tech', '+8 years at B-FY', '4 environments ANDROID · iOS · WEB · DESKTOP'],
};
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: career stats read figure, unit and label`, () => {
    const stats = root.querySelectorAll('#career dl .stat').map((s) => {
      const dd = s.querySelector('dd');
      const unit = dd.querySelector('.stat-unit')?.textContent.trim() ?? '';
      const value = dd.textContent.trim().slice(0, dd.textContent.trim().length - unit.length).trim();
      return [value, unit, s.querySelector('dt').textContent.trim()].filter(Boolean).join(' ');
    });
    assert.deepEqual(stats, STATS[lang]);
  });
}

// invirtiendo case: the market monitor opens the case (first shot), then the rest,
// and the tech stack in the left column of the case.
const INVIRTIENDO_SHOTS = ['invirtiendo-site', 'market-breadth-investing', 'signals-investing', 'sector-stats-investing', 'smart-money-investing'];
// The portfolio screenshots showed real money: they must not be published at all.
test('invirtiendo portfolio screenshots with real money are not published', () => {
  const stray = walk(dist).filter((f) => /(sesion|cartera)-investing/.test(f));
  assert.deepEqual(stray, []);
});
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: invirtiendo case screenshots in the requested order`, () => {
    const shots = root
      .querySelectorAll('template[data-case="invirtiendo-site"] .case-shot img')
      .map((img) => img.getAttribute('src').match(/\/_astro\/([\w-]+)\./)?.[1]);
    assert.deepEqual(shots, INVIRTIENDO_SHOTS);
  });

  test(`${lang}: the invirtiendo case opens with its self-hosted promo video, loaded only on play`, () => {
    const tpl = root.querySelector('template[data-case="invirtiendo-site"]');
    const videos = tpl.querySelectorAll('video');
    assert.equal(videos.length, 1);
    const video = videos[0];
    assert.ok(tpl.querySelector('.case-main').firstElementChild.querySelector('video'), 'the video is not the first block of the case');
    for (const attr of ['controls', 'playsinline']) assert.ok(video.hasAttribute(attr), `${attr} missing`);
    assert.equal(video.getAttribute('preload'), 'none');
    assert.equal(video.hasAttribute('autoplay'), false);
    assert.equal(video.getAttribute('lang'), 'es');
    assert.deepEqual([video.getAttribute('width'), video.getAttribute('height')], ['1280', '720']);
    assert.match(video.getAttribute('aria-label'), lang === 'es' ? /^Vídeo de invirtiendo$/ : /^invirtiendo video \(in Spanish\)$/);
    const poster = video.getAttribute('poster');
    // The poster is the video's closing frame, not a copy of the first screenshot.
    assert.match(poster, /^\/_astro\/invirtiendo-promo-poster\.[\w-]+\.webp$/);
    assert.ok(existsSync(dist + poster.slice(1)), `poster not emitted: ${poster}`);
    const sources = video.querySelectorAll('source');
    assert.deepEqual(sources.map((s) => [s.getAttribute('src'), s.getAttribute('type')]), [['/videos/invirtiendo-promo-es.mp4', 'video/mp4']]);
    assert.ok(existsSync(`${dist}videos/invirtiendo-promo-es.mp4`), 'video file not in dist');
    // Only invirtiendo, acta-minutes, briefing-mundial and nfc-document-reader carry a video.
    assert.equal(root.querySelectorAll('template[data-case] video').length, 4);
  });

  test(`${lang}: the invirtiendo case has no demo button and never shows the .site domain`, () => {
    const tpl = root.querySelector('template[data-case="invirtiendo-site"]');
    assert.equal(tpl.toString().includes('invirtiendo.site'), false);
    assert.equal(tpl.querySelectorAll('a.btn').length, 0);
    assert.doesNotMatch(tpl.toString(), new RegExp(lang === 'es' ? 'Abrir demo' : 'Open demo'));
  });

  test(`${lang}: Chart Analyzer case adds the Claude analysis screenshot after the cover`, () => {
    const shots = root
      .querySelectorAll('template[data-case="chart-analyzer"] .case-shot img')
      .map((img) => img.getAttribute('src').match(/\/_astro\/([\w-]+)\./)?.[1]);
    assert.deepEqual(shots, ['chart-analyzer-and-stock-news', 'chart-analyzer-claude-analysis']);
  });

  test(`${lang}: Chart Analyzer case text says where it was presented, with an inline course link`, () => {
    const tpl = root.querySelector('template[data-case="chart-analyzer"]');
    const link = tpl.querySelectorAll('.case-main p a').find((a) => a.getAttribute('href') === 'https://devexpert.io/cursos/expert/ai/proyectos#projectia');
    assert.ok(link, 'inline course link missing');
    assert.equal(link.textContent, lang === 'es' ? 'Curso AI Expert · DevExpert' : 'AI Expert course · DevExpert');
    assert.equal(link.getAttribute('rel'), 'noopener noreferrer');
    assert.equal(link.getAttribute('target'), '_blank');
    // The markdown syntax never leaks into the page.
    assert.doesNotMatch(tpl.toString(), /\]\(https:/);
  });

  test(`${lang}: Chart Analyzer case links to the DevExpert AI Expert course projects`, () => {
    const link = root.querySelectorAll('template[data-case="chart-analyzer"] a').find((a) => a.getAttribute('href') === 'https://devexpert.io/cursos/expert/ai/proyectos#projectia');
    assert.ok(link, 'course link missing');
    assert.match(link.textContent, /DevExpert/);
    assert.equal(link.getAttribute('rel'), 'noopener noreferrer');
  });

  test(`${lang}: the briefing-mundial case opens with its self-hosted promo video, loaded only on play`, () => {
    const tpl = root.querySelector('template[data-case="briefing-mundial"]');
    const videos = tpl.querySelectorAll('video');
    assert.equal(videos.length, 1);
    const video = videos[0];
    assert.ok(tpl.querySelector('.case-main').firstElementChild.querySelector('video'), 'the video is not the first block of the case');
    for (const attr of ['controls', 'playsinline']) assert.ok(video.hasAttribute(attr), `${attr} missing`);
    assert.equal(video.getAttribute('preload'), 'none');
    assert.equal(video.hasAttribute('autoplay'), false);
    assert.equal(video.getAttribute('lang'), 'es');
    assert.deepEqual([video.getAttribute('width'), video.getAttribute('height')], ['1280', '720']);
    assert.match(video.getAttribute('aria-label'), lang === 'es' ? /^Vídeo de Briefing Mundial$/ : /^Briefing Mundial video \(in Spanish\)$/);
    const poster = video.getAttribute('poster');
    // The poster is the video's closing frame.
    assert.match(poster, /^\/_astro\/briefing-mundial-promo-poster\.[\w-]+\.webp$/);
    assert.ok(existsSync(dist + poster.slice(1)), `poster not emitted: ${poster}`);
    const sources = video.querySelectorAll('source');
    assert.deepEqual(sources.map((s) => [s.getAttribute('src'), s.getAttribute('type')]), [['/videos/briefing-mundial-promo-es.mp4', 'video/mp4']]);
    assert.ok(existsSync(`${dist}videos/briefing-mundial-promo-es.mp4`), 'video file not in dist');
  });

  test(`${lang}: the acta-minutes case opens with its self-hosted promo video, loaded only on play`, () => {
    const tpl = root.querySelector('template[data-case="acta-minutes"]');
    const videos = tpl.querySelectorAll('video');
    assert.equal(videos.length, 1);
    const video = videos[0];
    assert.ok(tpl.querySelector('.case-main').firstElementChild.querySelector('video'), 'the video is not the first block of the case');
    for (const attr of ['controls', 'playsinline']) assert.ok(video.hasAttribute(attr), `${attr} missing`);
    assert.equal(video.getAttribute('preload'), 'none');
    assert.equal(video.hasAttribute('autoplay'), false);
    assert.equal(video.getAttribute('lang'), 'es');
    assert.deepEqual([video.getAttribute('width'), video.getAttribute('height')], ['1280', '720']);
    assert.match(video.getAttribute('aria-label'), lang === 'es' ? /^Vídeo de acta-minutes$/ : /^acta-minutes video \(in Spanish\)$/);
    const poster = video.getAttribute('poster');
    assert.match(poster, /^\/_astro\/acta-minutes-promo-poster\.[\w-]+\.webp$/);
    assert.ok(existsSync(dist + poster.slice(1)), `poster not emitted: ${poster}`);
    const sources = video.querySelectorAll('source');
    assert.deepEqual(sources.map((s) => [s.getAttribute('src'), s.getAttribute('type')]), [['/videos/acta-minutes-promo-es.mp4', 'video/mp4']]);
    assert.ok(existsSync(`${dist}videos/acta-minutes-promo-es.mp4`), 'video file not in dist');
  });

  test(`${lang}: acta-minutes case links to its GitHub repository`, () => {
    const links = root.querySelectorAll('template[data-case="acta-minutes"] a').map((a) => a.getAttribute('href'));
    assert.ok(links.includes('https://github.com/AlvaroQ/acta-minutes'));
    assert.ok(!html[lang].includes('Gran Premio IA'), 'replaced project still on the page');
    const shots = root
      .querySelectorAll('template[data-case="acta-minutes"] .case-shot img')
      .map((img) => img.getAttribute('src').match(/\/_astro\/([\w-]+)\./)?.[1]);
    assert.deepEqual(shots, ['acta-minutes', 'acta-minutes-translation', 'acta-minutes-menu-settings']);
  });

  test(`${lang}: Lotto Scan case shows only the phone mockup`, () => {
    const shots = root
      .querySelectorAll('template[data-case="lotto-scan"] .case-shot img')
      .map((img) => img.getAttribute('src').match(/\/_astro\/([\w-]+)\./)?.[1]);
    assert.deepEqual(shots, ['lotto-scan-mockup']);
  });

  test(`${lang}: Briefing Mundial case shows markets, sectors and sentiment, with no personal data`, () => {
    const shots = root
      .querySelectorAll('template[data-case="briefing-mundial"] .case-shot img')
      .map((img) => img.getAttribute('src').match(/\/_astro\/([\w-]+)\./)?.[1]);
    assert.deepEqual(shots, ['briefing-mundial-markets', 'briefing-mundial-sectors', 'briefing-mundial-sentiment']);
  });

  test(`${lang}: every case lists its tech stack in the left column`, () => {
    for (const tpl of root.querySelectorAll('template[data-case]')) {
      const slug = tpl.getAttribute('data-case');
      assert.ok(tpl.querySelector('.case-main .case-tech'), `${slug}: stack not in .case-main`);
      assert.equal(tpl.querySelector('.case-side .case-tech'), null, `${slug}: stack still in .case-side`);
    }
  });
}

// Professional brand (odd/tasks/professional-brand-refresh.md): one positioning, verifiable claims only.
const BRAND = {
  es: { title: 'AI Engineer con base mobile', subject: 'Contacto desde alvaroq.github.io', proof: 'App Development Lead en B-FY' },
  en: { title: 'AI Engineer with a mobile background', subject: 'Contact from alvaroq.github.io', proof: 'App Development Lead at B-FY' },
};
const textOf = (node) => (node.querySelector('body') ?? node).textContent.replace(/\s+/g, ' ');
for (const [lang, root] of Object.entries(dom)) {
  test(`${lang}: title, description and JSON-LD carry the AI Engineer positioning`, () => {
    assert.ok(root.querySelector('title').textContent.includes(BRAND[lang].title));
    assert.ok(root.querySelector('meta[name="description"]').getAttribute('content').includes('AI Engineer'));
    const person = JSON.parse(root.querySelector('script[type="application/ld+json"]').textContent)['@graph'].find((n) => n['@type'] === 'Person');
    assert.ok(person.jobTitle.startsWith('AI Engineer'), person.jobTitle);
    assert.doesNotMatch(html[lang], /Full-Stack Engineer|Ingeniero Full-Stack/);
  });

  test(`${lang}: B-FY role is App Development Lead and no team size is published`, () => {
    const text = textOf(root);
    assert.match(text, /App Development Lead/);
    assert.doesNotMatch(text, /App Development Director|Director de desarrollo/);
    assert.doesNotMatch(text, /equipo de \d|team of \d/i);
  });

  test(`${lang}: no unverifiable tooling, CV or education claims`, () => {
    const text = textOf(root);
    for (const word of ['Detekt', 'OWASP', 'Dokka', 'Firebase App Distribution', 'AI Specialist']) {
      assert.ok(!text.includes(word), `${word} still on the page`);
    }
    assert.doesNotMatch(text, /Video demo próximamente|Demo video coming soon/);
    assert.doesNotMatch(text, /Universidad|University|Educación|Education/i);
    assert.equal(root.querySelectorAll('a[href]').filter((a) => /\.pdf$|\bcv\b|resume/i.test(a.getAttribute('href'))).length, 0, 'a CV link is published');
  });

  test(`${lang}: the bio has three paragraphs`, () => {
    assert.equal(root.querySelectorAll('#about .bio-text').length, 3);
  });

  test(`${lang}: career opens with the 2011-2013 early years and TheRanking ends in 2014`, () => {
    const periods = root.querySelectorAll('#career ol > li .label-ui').map((p) => p.textContent.trim());
    assert.equal(periods[0], '2011 — 2013');
    assert.equal(periods[1], '2013 — 2014');
  });

  test(`${lang}: skills include a security category`, () => {
    assert.match(textOf(root.querySelector('#skills')), /Seguridad e identidad|Security & Identity/);
  });

  test(`${lang}: the hero's only CTA is a prefilled email; LinkedIn and GitHub live in Contact`, () => {
    const links = root.querySelectorAll('.hero .ctas a');
    assert.equal(links.length, 1);
    const href = links[0].getAttribute('href');
    assert.ok(href.startsWith('mailto:alvaroquintanapalacios@gmail.com?subject='), href);
    assert.equal(decodeURIComponent(href.split('subject=')[1]), BRAND[lang].subject);
    assert.ok(links[0].classList.contains('btn-solid'));
    const contactLinks = root.querySelectorAll('#contact a').map((a) => a.getAttribute('href'));
    for (const url of ['https://www.linkedin.com/in/alvaro-quintana-palacios/', 'https://github.com/AlvaroQ']) assert.ok(contactLinks.includes(url), url);
  });

  test(`${lang}: the hero shows the availability as a labelled list of three chips`, () => {
    const list = root.querySelector('.hero ul.availability');
    assert.ok(list, 'no availability list in the hero');
    assert.equal(list.getAttribute('aria-label'), lang === 'es' ? 'Disponibilidad' : 'Availability');
    assert.deepEqual(list.querySelectorAll('li').map((li) => li.textContent.trim()),
      lang === 'es'
        ? ['Abierto a Senior/Staff', 'Madrid', 'AI Engineer / Mobile']
        : ['Open to Senior/Staff', 'Madrid', 'AI Engineer / Mobile']);
    const dot = list.querySelector('li .status-dot');
    assert.ok(dot, 'the first chip has no status dot');
    assert.equal(dot.getAttribute('aria-hidden'), 'true');
  });

  test(`${lang}: the contact lead is followed by a prefilled email CTA, with no availability line`, () => {
    const contactSection = root.querySelector('#contact');
    assert.equal(contactSection.querySelector('.availability-line'), null);
    const cta = contactSection.querySelector('a.contact-cta');
    assert.ok(cta, 'no contact CTA');
    assert.ok(cta.classList.contains('btn-solid'));
    assert.equal(cta.textContent.trim(), lang === 'es' ? 'Escríbeme' : 'Email me');
    const href = cta.getAttribute('href');
    assert.ok(href.startsWith('mailto:alvaroquintanapalacios@gmail.com?subject='), href);
    assert.equal(decodeURIComponent(href.split('subject=')[1]), BRAND[lang].subject);
  });

  test(`${lang}: the hero no longer shows the release proof line`, () => {
    assert.equal(root.querySelectorAll('.hero .proof').length, 0);
    assert.ok(!textOf(root.querySelector('.hero')).includes(BRAND[lang].proof));
  });

  test(`${lang}: the hero lists mobile, web and AI`, () => {
    assert.equal(root.querySelector('.hero .eyebrow').textContent.trim(),
      lang === 'es' ? 'Madrid · 15+ años · Mobile · WEB · IA' : 'Madrid · 15+ years · Mobile · WEB · AI');
  });

  test(`${lang}: the hero lists the requested technologies`, () => {
    assert.equal(root.querySelector('.hero .platforms').textContent.trim(),
      lang === 'es' ? 'agentes IA · Kotlin · KMP · Swift · CI/CD' : 'AI agents · Kotlin · KMP · Swift · CI/CD');
  });

  test(`${lang}: only RAG, Lotto and NFC use their images as the ripple obstacle without a background plate`, () => {
    const cards = root.querySelectorAll('article.card');
    const imageOnlySlugs = ['rag-chatbot', 'lotto-scan', 'nfc-document-reader'];
    for (const slug of imageOnlySlugs) {
      const card = cards.find((card) => card.querySelector(`[data-open-case="${slug}"]`));
      assert.ok(card, `${slug} card missing`);
      const media = card.querySelector('.media');
      assert.ok(media.querySelector('img'), `${slug} screenshot missing`);
      assert.equal(media.getAttribute('data-ripple-image-only'), 'true', slug);
      assert.ok(!media.classList.contains('bg-(--paper-2)'), `${slug} has a background plate`);
    }
    assert.equal(root.querySelectorAll('[data-ripple-image-only]').length, imageOnlySlugs.length);
    for (const card of cards.filter((card) => !imageOnlySlugs.includes(card.querySelector('[data-open-case]').getAttribute('data-open-case')))) {
      assert.ok(!card.querySelector('.media').hasAttribute('data-ripple-image-only'));
    }
  });
}

test('the scroll reveal only hides content where a script can show it again', () => {
  const css = [...walk(dist).filter((f) => f.endsWith('.css')).map((f) => readFileSync(f, 'utf8')), ...Object.values(html)].join('\n');
  const hidden = [...css.matchAll(/\.animate-on-scroll\s*\{[^}]*opacity:\s*0/g)];
  assert.ok(hidden.length > 0, 'no reveal rule found');
  for (const { index } of hidden) assert.match(css.slice(Math.max(0, index - 40), index), /@media \(scripting:\s*enabled\)\s*\{\s*$/);
});

test('hero copy is painted from the first frame (its entrance never animates opacity)', () => {
  const css = walk(dist).filter((f) => f.endsWith('.css')).map((f) => readFileSync(f, 'utf8')).join('\n');
  const names = [...css.matchAll(/\.hero-enter[^{}]*\{[^}]*animation:([^};]+)/g)].map((m) => m[1]).filter((v) => v.trim() !== 'none');
  assert.ok(names.length > 0, 'no hero entrance rule found');
  for (const value of names) {
    const name = value.trim().split(/\s+/).find((t) => /^[a-z][\w-]*$/i.test(t) && css.includes(`@keyframes ${t}`));
    assert.ok(name, `no keyframes in "${value}"`);
    const body = css.slice(css.indexOf(`@keyframes ${name}`)).match(/\{(.*?\})\s*\}/s)[1];
    assert.doesNotMatch(body, /opacity/, `${name} animates opacity`);
  }
});
