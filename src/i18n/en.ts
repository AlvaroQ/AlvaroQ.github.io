import type { Strings } from './es';
import { YEARS_IN_TECH } from '../data/site';

export const en: Strings = {
  // Page metadata
  pageTitle: "Álvaro Quintana | AI Engineer with a mobile background (Kotlin/KMP)",
  pageDescription: `Álvaro Quintana, AI Engineer in Madrid with over ${YEARS_IN_TECH} years in mobile (Android, iOS, Kotlin/KMP), security and identity. App Development Lead at B-FY.`,
  skipLink: "Skip to content",
  portraitAlt: "Álvaro Quintana, AI Engineer with a mobile background, in Madrid",
  ogImageAlt: "Álvaro Quintana in ink on dark paper: AI Engineer with a mobile background, in Madrid",
  location: "Madrid, Spain (remote or hybrid)",

  // Header (ink signature hero)
  name: "Álvaro Quintana",
  heroEyebrow: `Madrid · ${YEARS_IN_TECH}+ years · Mobile · WEB · AI`,
  heroHeadline: "AI Engineer",
  heroHeadlineEm: "with a mobile background",
  platforms: "AI agents · Kotlin · KMP · Swift · CI/CD",
  heroCtaEmail: "Email me",
  emailSubject: "Contact from alvaroq.github.io",
  inkPause: "Pause",
  inkResume: "Resume",

  // Presentation
  hiImAlvaro: "Hi, I'm Álvaro",
  jobTitle: "AI Engineer with a mobile background — Kotlin/KMP, security & identity",
  linkedIn: "LinkedIn",
  github: "GitHub",
  bioP1: `AI Engineer with a mobile background and over <strong>${YEARS_IN_TECH} years</strong> building digital products end to end — from native apps (Android, iOS) to web platforms and CI/CD pipelines. Deep expertise in the <strong>Kotlin</strong> ecosystem: Jetpack Compose, Compose Multiplatform and <strong>KMP</strong> to share business logic across Android, iOS, web and desktop. I design scalable, secure architectures with clean code built to last, and implement biometric solutions, encryption and authentication protocols. My hands-on <strong>IDaaS</strong> experience gives me a unique perspective on security, privacy and regulatory compliance.`,
  bioP2: 'Today I am <strong>App Development Lead at B-FY</strong>, a passwordless IDaaS platform against identity fraud, where I own the SDKs and apps on Android, iOS and desktop with KMP. There I built an AI agent-driven flow that plans, implements and verifies: Appium E2E tests on a physical device (happy path and failure cases, from enrollment to operations), APK security analysis, signed Android and iOS releases, and Jira documentation with screenshots and evidence. A process that could take weeks now finishes in <strong>just over half an hour</strong>.',
  bioP3: `My current focus: <strong>AI Agent Orchestration</strong> with Skills, LangChain, MCP... I build intelligent systems that integrate AI into real workflows — from code assistants to automated data pipelines. I am currently comparing Orca and HERDR to optimise my multi-environment workflows across mobile, Mac and PC, pairing different orchestrators with different models to cover the whole flow: brainstorming, cross-checking data between agents, planning, implementing and verifying, with a <strong>continuous learning system</strong> that keeps failure points in memory so they are not repeated. Humans are the only animal that trips over the same stone twice; I try to keep my agents from doing it. Is it something we run again and again? We build a pipeline: in the cloud or at the edge? Let’s put the focus on the product. Getting better every day in this revolution.`,

  platformsNum: "4",
  platformsUnit: "environments",
  platformsLabel: "ANDROID · iOS · WEB · DESKTOP",
  builtWithTech: "Built with",
  techName: "Astro + Tailwind CSS",

  // Evolution
  careerTimeline: "Career",
  present: "present",
  careerSubtitle: "From mobile developer to AI Engineer, with security as the common thread",
  yearsUnit: "years",
  yearsInTechLabel: "in Tech",
  yearsAtBfyLabel: "at B-FY",

  // AI Projects
  latestAiProjects: "Projects",
  showcasingProjects: "My latest AI-powered applications, from idea to product.",
  projectLabel: "Project",
  viewCase: "See the full case",
  viewOnGithub: "View on GitHub",
  liveBadge: "LIVE",
  tryIt: "Try it",
  discontinuedBadge: "Discontinued",

  // Case study modal
  caseContentLabel: "Case study content",
  caseHighlights: "Key highlights",
  caseArchitecture: "Architecture",
  caseTechStack: "Tech stack",
  caseScreenshots: "Screenshots",
  caseClose: "Close",
  caseOpenDemo: "Open demo",
  caseCourse: "AI Expert course · DevExpert",
  screenshotAlt: "Screenshot {n} of {title}",
  lightboxLabel: "Enlarged screenshot",
  lightboxPrev: "Previous image",
  lightboxNext: "Next image",
  lightboxClose: "Close image",
  lightboxCounter: "{n} of {total}",

  // Chat widget
  chatTitle: "Chat with Álvaro",
  chatOpen: "Open chat",
  chatClose: "Close chat",
  chatGreeting: "Hi! I'm Álvaro's virtual assistant. Ask me about his experience, projects or skills.",
  chatInputLabel: "Your question",
  chatPlaceholder: "Ask about my experience…",
  chatSend: "Send",
  chatTyping: "Thinking…",
  chatError: "I couldn't process your question. Please try again.",
  chatRateLimited: "Too many questions in a row. Wait a minute and try again.",
  chatSuggestion1: "Kotlin experience?",
  chatSuggestion2: "AI projects?",
  chatSuggestion3: "Years of experience?",
  chatPrivacy: "Your question and language are sent to an external service to generate the answer. Do not include personal data.",

  // Skills
  skillsMatrix: "Skills",
  depthCore: "Core",
  depthSolid: "Solid",
  depthFamiliar: "Familiar",
  yearsShort: "yrs",

  // Contact
  connect: "Contact",
  contactLead: "I live in Madrid and work remotely or hybrid. Write to me.",
  whoami: "$ whoami",
  whoamiResult: "alvaro_quintana",
  catContact: "$ cat contact.txt",
  emailLabel: "Email: ",
  locationLabel: "Location: ",
  catLinks: "$ cat links.txt",
  // Availability: full segments for the contact line, short ones for the hero chips
  availabilityLabel: "Availability",
  availableRole: "Open to Senior/Staff roles",
  availableRoleShort: "Open to Senior/Staff",
  availableWhere: "Remote or hybrid in Madrid",
  availableWhereShort: "Madrid · remote or hybrid",
  availableTrack: "AI Engineer / Mobile",
  availableLangs: "English & Spanish",
  // Theme/Language
  lightMode: "Light",
  darkMode: "Dark",

  // Banner
  bannerText: "I live in Madrid but work remotely, you can contact me via ",
  bannerTextShort: "Remote from Madrid: write to me by ",
  bannerEmail: "email",

  // Navigation
  navHome: "Home",
  navAbout: "About",
  navCareer: "Career",
  navProjects: "Projects",
  navSkills: "Skills",
  navContact: "Contact",

  // Accessibility
  a11yThemeToggle: "toggle theme",
  altLanguageName: "Español",
  a11yNavigation: "Navigation menu",
  a11yCopyEmail: "copy to clipboard",
  a11yEmailCopied: "Email copied",
};
