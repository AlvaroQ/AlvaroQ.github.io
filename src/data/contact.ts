import { EMAIL, GITHUB_URL, LINKEDIN_URL } from './site';

export interface Contact {
  email: string;
  linkedinUrl: string;
  linkedinUser: string;
  githubUrl: string;
  githubUser: string;
}

export const contact: Contact = {
  email: EMAIL,
  linkedinUrl: LINKEDIN_URL,
  linkedinUser: 'alvaro-quintana-palacios',
  githubUrl: GITHUB_URL,
  githubUser: 'AlvaroQ',
};
