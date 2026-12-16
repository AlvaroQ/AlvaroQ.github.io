import type { Localized } from '../i18n';

type HttpsUrl = `https://${string}`;

/** merged: the change is upstream · review: a PR is open · reported: a diagnosed issue, no PR yet. */
export type ContributionStatus = 'merged' | 'review' | 'reported';

export interface ContributionLink {
  /** Short label shown as the link text, e.g. "PR #743". */
  label: string;
  url: HttpsUrl;
}

export interface Contribution {
  repo: string;
  repoUrl: HttpsUrl;
  language: string;
  status: ContributionStatus;
  title: Localized;
  summary: Localized;
  links: ContributionLink[];
}

const SHELL = 'https://github.com/Gentleman-Programming/gentle-shell-gpui';

/** Curated by hand: update the status when a PR is merged. */
export const contributions: Contribution[] = [
  {
    repo: 'gentle-shell-gpui',
    repoUrl: SHELL,
    language: 'Rust',
    status: 'merged',
    title: {
      es: 'El acceso por Tailscale no arrancaba en macOS',
      en: 'Tailscale access never started on macOS',
    },
    summary: {
      es: 'El binario de la app de Tailscale se ejecutaba como GUI y el listener de la tailnet no llegaba a arrancar. Diagnostiqué la causa raíz y envié el fix, ya integrado.',
      en: 'The Tailscale app binary ran as a GUI, so the tailnet listener never started. I diagnosed the root cause and sent the fix, now merged.',
    },
    links: [
      { label: 'Issue #731', url: `${SHELL}/issues/731` },
      { label: 'PR #743', url: `${SHELL}/pull/743` },
    ],
  },
  {
    repo: 'gentle-shell-gpui',
    repoUrl: SHELL,
    language: 'Rust',
    status: 'review',
    title: {
      es: 'Móviles físicos en el panel de dispositivos',
      en: 'Physical phones in the device panel',
    },
    summary: {
      es: 'Propuse mostrar Android e iPhone conectados por cable y dejar que los agentes usen el Android si el usuario lo permite. Implementación de Android en revisión.',
      en: 'I proposed showing USB-connected Android phones and iPhones, and letting agents use the Android phone when the user opts in. The Android implementation is in review.',
    },
    links: [
      { label: 'PR #1062', url: `${SHELL}/pull/1062` },
      { label: 'Issue #1035', url: `${SHELL}/issues/1035` },
      { label: 'Issue #1036', url: `${SHELL}/issues/1036` },
      { label: 'Issue #1168', url: `${SHELL}/issues/1168` },
    ],
  },
  {
    repo: 'gmrtd',
    repoUrl: 'https://github.com/gmrtd/gmrtd',
    language: 'Go',
    status: 'merged',
    title: {
      es: 'Chip Authentication falla en chips 3DES',
      en: 'Chip Authentication fails on 3DES chips',
    },
    summary: {
      es: 'Diagnóstico a nivel de protocolo (ICAO 9303) en esta librería de lectura de pasaportes y DNI: el chip rechaza MSE:Set AT y solo implementa MSE:Set KAT. Envié el fallback a MSE:Set KAT, ya integrado y publicado en v1.11.8.',
      en: 'Protocol-level diagnosis (ICAO 9303) in this passport and ID card reading library: the chip refuses MSE:Set AT and only implements MSE:Set KAT. I sent the fallback to MSE:Set KAT, now merged and released in v1.11.8.',
    },
    links: [
      { label: 'Issue #651', url: 'https://github.com/gmrtd/gmrtd/issues/651' },
      { label: 'PR #653', url: 'https://github.com/gmrtd/gmrtd/pull/653' },
    ],
  },
];
