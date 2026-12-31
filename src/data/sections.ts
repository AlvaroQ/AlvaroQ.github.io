// Page sections in order: the single source for section ids, the navigation label
// and the heading title.
import type { Strings } from '../i18n';

type StringKey = keyof Strings;

export interface SectionDef {
  id: 'about' | 'career' | 'projects' | 'opensource' | 'skills' | 'contact';
  /** No navKey: the section has a heading but no entry in the navigation pill. */
  navKey?: StringKey;
  titleKey: StringKey;
}

export type SectionId = SectionDef['id'];

export const sections: SectionDef[] = [
  { id: 'about', navKey: 'navAbout', titleKey: 'hiImAlvaro' },
  { id: 'career', navKey: 'navCareer', titleKey: 'careerTimeline' },
  { id: 'projects', navKey: 'navProjects', titleKey: 'latestAiProjects' },
  { id: 'opensource', titleKey: 'openSourceTitle' },
  { id: 'skills', navKey: 'navSkills', titleKey: 'skillsMatrix' },
  { id: 'contact', navKey: 'navContact', titleKey: 'contactLead' },
];

/** Navigation entries: the hero first, then every section. */
export const navItems: { id: string; navKey: StringKey }[] = [
  { id: 'header', navKey: 'navHome' },
  ...sections.flatMap(({ id, navKey }) => (navKey ? [{ id, navKey }] : [])),
];

/** Ruler entries: the name for the hero, then every section, open source included. */
export const railItems: { id: string; labelKey: StringKey }[] = [
  { id: 'header', labelKey: 'name' },
  ...sections.map(({ id, navKey, titleKey }) => ({ id, labelKey: navKey ?? titleKey })),
];

export function sectionById(id: SectionId) {
  const found = sections.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown section: ${id}`);
  return found;
}
