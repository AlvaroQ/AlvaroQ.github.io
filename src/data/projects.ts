import type { Lang, Localized } from '../i18n';

export interface CaseStudy {
  longDescription: Localized;
  architecture: Localized;
  /** Image keys relative to src/assets, e.g. "projects/rag-chatbot.webp". */
  screenshots: string[];
  keyHighlights: Localized[];
  /** Optional promo video, first block of the case; loaded only when the visitor presses play. */
  video?: CaseVideo;
}

export interface CaseVideo {
  /** Self-hosted file under public/videos (H.264 MP4 with the index at the start). */
  src: `/videos/${string}.mp4`;
  /** Image key relative to src/assets, shown until the video plays. */
  poster: string;
  /** Spoken language of the video. */
  lang: Lang;
  width: number;
  height: number;
  /** Accessible name; say the language when it differs from the page. */
  label: Localized;
}

/** External links must be https (checked by TypeScript here and by check-dist on the output). */
type HttpsUrl = `https://${string}`;

export interface ProjectLinks {
  github?: HttpsUrl;
  demo?: HttpsUrl;
  /** Where the project was published as coursework (e.g. the DevExpert AI Expert projects page). */
  course?: HttpsUrl;
}

export interface Project {
  /** Stable id: modal template key and history hash. */
  slug: string;
  title: string;
  subtitle: Localized;
  description: Localized;
  features: Localized[];
  techStack: string[];
  status?: 'live' | 'discontinued';
  links: ProjectLinks;
  caseStudy: CaseStudy;
}

export const projects: Project[] = [
  // Featured rows: acta-minutes, invirtiendo, Briefing Mundial, Chart Analyzer, Adivina Perro
  {
    slug: "acta-minutes",
    title: "acta-minutes",
    subtitle: {
      es: "Actas de reunión en macOS, transcritas en local",
      en: "Meeting minutes on macOS, transcribed locally"
    },
    description: {
      es: "Una herramienta de macOS que graba las reuniones a las que te unes (Teams, Meet en el navegador, Zoom o solo el micrófono), las transcribe en local con Whisper y hace que Claude redacte un acta limpia: resumen, decisiones, tabla de acciones con responsable y fecha, y temas abiertos. Cada punto cita el segundo en que se dijo. Sin bot en la llamada y sin que el audio salga del Mac.",
      en: "A macOS tool that records the meetings you join (Teams, Meet in the browser, Zoom or just your microphone), transcribes them locally with Whisper and has Claude draft clean minutes: summary, decisions, an action table with owners and dates, and open topics. Every point cites the second it was said. No bot in the call and no audio leaving your Mac."
    },
    features: [
      { es: "Transcripción 100% Local", en: "100% Local Transcription" },
      { es: "Sin Bot en la Llamada", en: "No Bot in the Call" },
      { es: "Cada Punto Cita su Segundo", en: "Every Point Cites its Second" },
      { es: "App de Barra de Menús", en: "Menu Bar App" }
    ],
    techStack: ["Swift", "SwiftUI", "Core Audio", "Python", "whisper.cpp", "ffmpeg", "Claude Code"],
    links: { github: "https://github.com/AlvaroQ/acta-minutes" },
    caseStudy: {
      longDescription: {
        es: "acta-minutes convierte cualquier reunión en un acta lista para compartir sin escribir una línea: grabas, cuelgas y sales con el borrador hecho.\n\n## Captura sin Bot\nUn process tap de Core Audio captura el audio de la app de la reunión, así que nadie ve un notetaker pidiendo entrar. El micrófono y la reunión se graban como dos pistas alineadas, de modo que la transcripción sabe qué dijiste tú y qué dijeron los demás.\n\n## Local Primero\nGrabación, transcripción y audio se quedan en el Mac: whisper.cpp transcribe en local y solo el texto de la transcripción va a Claude. Con el modo solo local, ni eso.\n\n## Actas Verificables\nCada `[hh:mm:ss]` del acta enlaza con su línea de la transcripción y con el audio, así que cualquier afirmación se comprueba en segundos antes de compartirla. Copiar para compartir quita la transcripción, las marcas de tiempo y las notas privadas, y conserva las tablas al pegar en el correo.\n\n## Historial en la Barra de Menús\nUna app de SwiftUI guarda cada reunión por meses, con una búsqueda sobre asuntos, actas y transcripciones, reproductor de audio y edición del Markdown con guardado automático. Es una capa fina: cada clic ejecuta la CLI `acta`.\n\n## Instalación en un Paso\nUn instalador comprueba macOS y las herramientas, instala lo que falta con Homebrew, compila los grabadores, descarga los modelos de Whisper y, si quieres, firma la app con un certificado local.",
        en: "acta-minutes turns any meeting into minutes ready to share without writing a line: record, hang up and walk out with the draft done.\n\n## Capture Without a Bot\nA Core Audio process tap captures the meeting app's audio, so nobody sees a notetaker asking to be admitted. Microphone and meeting are recorded as two aligned tracks, so the transcript knows what you said and what the others said.\n\n## Local First\nRecording, transcription and audio stay on the Mac: whisper.cpp transcribes locally and only the transcript text goes to Claude. In solo-local mode, not even that.\n\n## Minutes You Can Verify\nEvery `[hh:mm:ss]` in the minutes links to its transcript line and to the audio, so any claim can be checked in seconds before sharing. Copy for sharing strips the transcript, timestamps and private notes, and keeps tables intact when pasted into email.\n\n## History in the Menu Bar\nA SwiftUI app keeps every meeting by month, with one search across subjects, minutes and transcripts, an audio player and Markdown editing with autosave. It is a thin layer: every click runs the `acta` CLI.\n\n## One-Step Install\nAn installer checks macOS and the tools, installs what is missing with Homebrew, builds the recorders, downloads the Whisper models and, if you want, signs the app with a local certificate."
      },
      architecture: {
        es: "CLI: Python (sin dependencias externas) que orquesta grabación, transcripción y acta\nCaptura: dos grabadores en Swift, micrófono y process tap de Core Audio (macOS 14.2+)\nTranscripción: whisper.cpp en local con glosario de términos\nActa: Claude Code sin herramientas, sin MCP y sin ajustes personales\nApp: SwiftUI en la barra de menús sobre la CLI, con salida JSON\nAudio: ffmpeg, mezcla mono AAC alineada con la transcripción\nInstalación: script único con Homebrew y firma local",
        en: "CLI: Python (no external dependencies) orchestrating recording, transcription and minutes\nCapture: two Swift recorders, microphone and Core Audio process tap (macOS 14.2+)\nTranscription: local whisper.cpp with a terms glossary\nMinutes: Claude Code with no tools, no MCP and no personal settings\nApp: SwiftUI menu bar app over the CLI, using JSON output\nAudio: ffmpeg, mono AAC mix aligned with the transcript\nInstall: single script with Homebrew and local signing"
      },
      video: {
        src: "/videos/acta-minutes-promo-es.mp4",
        poster: "projects/acta-minutes-promo-poster.webp",
        lang: "es",
        width: 1280,
        height: 720,
        label: { es: "Vídeo de acta-minutes", en: "acta-minutes video (in Spanish)" }
      },
      screenshots: [
        "projects/acta-minutes.webp",
        "projects/acta-minutes-translation.webp",
        "projects/acta-minutes-menu-settings.webp"
      ],
      keyHighlights: [
        { es: "Captura el audio de la reunión con un process tap de Core Audio: sin bot en la llamada", en: "Captures meeting audio with a Core Audio process tap: no bot in the call" },
        { es: "Micrófono y reunión en dos pistas alineadas: la transcripción distingue quién habla", en: "Microphone and meeting on two aligned tracks: the transcript knows who spoke" },
        { es: "Transcripción local con whisper.cpp; el audio nunca sale del Mac", en: "Local transcription with whisper.cpp; audio never leaves the Mac" },
        { es: "Claude redacta resumen, decisiones, acciones con responsable y temas abiertos", en: "Claude drafts summary, decisions, owned actions and open topics" },
        { es: "Cada marca de tiempo enlaza con la transcripción y reproduce ese segundo", en: "Every timestamp links to the transcript and plays that second" },
        { es: "Copiar para compartir sin transcripción ni notas privadas, con tablas que sobreviven al pegar", en: "Copy for sharing without transcript or private notes, with tables that survive a paste" },
        { es: "Reuniones y actas en español o inglés, por separado", en: "Spoken and minutes language chosen separately, Spanish or English" },
        { es: "Instalador en un paso, sin sudo y seguro de repetir", en: "One-step installer, no sudo and safe to re-run" }
      ],
    }
  },
  {
    slug: "invirtiendo-site",
    title: "invirtiendo",
    subtitle: {
      es: "Monitor de Mercado y Cartera en Tiempo Real",
      en: "Real-Time Market Monitor & Portfolio Tracker"
    },
    description: {
      es: "Lo que empezó como el dashboard de mi cartera es hoy un centro de mando del mercado en tiempo real: índices globales, amplitud del S&P 500, rotación sectorial de ~436 empresas, macro y valoración de un vistazo, sin login. Rastrea las mejores oportunidades con un ranking GARP semanal, señales técnicas, el smart money de los 13F y mercados de predicción, y sigue tu cartera de acciones y ETFs al detalle: CAGR, Sharpe, drawdown, rayos X de ETFs y solapamientos.",
      en: "What began as my portfolio dashboard is now a real-time market command centre: global indices, S&P 500 breadth, sector rotation across ~436 companies, macro and valuation at a glance, no login. It tracks the best opportunities with a weekly GARP ranking, technical signals, 13F smart money and prediction markets, and follows your stock and ETF portfolio in depth: CAGR, Sharpe, drawdown, ETF X-ray and overlap."
    },
    features: [
      { es: "Mercado en Tiempo Real", en: "Real-Time Market" },
      { es: "Ranking GARP y Señales", en: "GARP Ranking & Signals" },
      { es: "Smart Money 13F", en: "13F Smart Money" },
      { es: "Cartera y Rayos X de ETFs", en: "Portfolio & ETF X-Ray" }
    ],
    techStack: ["Next.js 16", "React 19", "Firebase", "TanStack Query", "Zustand", "Lightweight Charts", "Yahoo Finance", "SEC EDGAR"],
    status: 'live',
    links: {},
    caseStudy: {
      longDescription: {
        es: "invirtiendo nació como el dashboard de mi cartera y ha crecido hasta convertirse en un monitor completo del mercado: qué se mueve, por qué y dónde están las mejores oportunidades, junto a un seguimiento a fondo de una cartera de acciones o ETFs.\n\n## El Mercado de un Vistazo\nÍndices globales, amplitud del S&P 500, rotación sectorial, macroeconomía y valoración en una sola pantalla y sin login. El mapa sectorial cubre 19 industrias y ~436 empresas cotizadas en EE. UU. con valoración Fair PE relativa, y cada empresa tiene su ficha con DCF interactivo y tesis de inversión.\n\n## Rastreo de Oportunidades\nRanking GARP cuantitativo recalculado cada semana (crecimiento, valoración, calidad y momentum), señales técnicas de compra (golden cross, ruptura de 52 semanas, pullback, recuperación de RSI, MACD alcista), movimientos de los superinversores en sus 13F, probabilidades de los mercados de predicción y una agenda de Fed, BCE, macro y resultados.\n\n## Tu Cartera al Detalle\nImporta tu CSV y obtén CAGR, volatilidad, Sharpe y máximo drawdown, rayos X de ETFs con detección de solapamientos, exposición a divisas, correlaciones, alertas de precio y tax-loss harvesting, con exportación a PDF y Excel.\n\n## Ingeniería\n85 módulos de feature con la misma estructura (tipos, servicios, hooks y componentes), pipelines de datos nocturnos y semanales que alimentan Firestore y un quality gate con type-check, lint, tests, escaneo de secretos y presupuestos de rendimiento en Playwright.",
        en: "invirtiendo started as my portfolio dashboard and has grown into a complete market monitor: what is moving, why, and where the best opportunities are, together with in-depth tracking of a stock or ETF portfolio.\n\n## The Market at a Glance\nGlobal indices, S&P 500 breadth, sector rotation, macroeconomics and valuation on a single screen, no login. The sector map covers 19 industries and ~436 US-listed companies valued on relative Fair P/E, and every company has its own page with an interactive DCF and an investment thesis.\n\n## Opportunity Tracking\nA quantitative GARP ranking recalculated every week (growth, valuation, quality and momentum), technical buy signals (golden cross, 52-week breakout, pullback, RSI recovery, bullish MACD), superinvestor moves from their 13F filings, prediction-market odds and a calendar of Fed, ECB, macro and earnings events.\n\n## Your Portfolio in Depth\nImport your CSV and get CAGR, volatility, Sharpe and maximum drawdown, an ETF X-ray with overlap detection, currency exposure, correlations, price alerts and tax-loss harvesting, with PDF and Excel export.\n\n## Engineering\n85 feature modules with the same structure (types, services, hooks and components), nightly and weekly data pipelines feeding Firestore, and a quality gate with type-check, lint, tests, secret scanning and Playwright performance budgets."
      },
      architecture: {
        es: "Frontend: Next.js 16 App Router + React 19 + React Compiler\nUI: Tailwind CSS 4 + Lightweight Charts + Recharts + Framer Motion\nEstado: Zustand (cliente) + TanStack Query (servidor)\nBackend: Firebase (Auth + Firestore, reglas con tests en emulador)\nDatos: Yahoo Finance, SEC EDGAR (13F), FRED, EODHD, Polymarket, AAII y RSS\nPipelines: jobs nocturnos en VPS + GitHub Actions semanales\nDespliegue: Vercel (PWA)\nTesting: Vitest (~650 ficheros de test) + Playwright con presupuestos de rendimiento",
        en: "Frontend: Next.js 16 App Router + React 19 + React Compiler\nUI: Tailwind CSS 4 + Lightweight Charts + Recharts + Framer Motion\nState: Zustand (client) + TanStack Query (server)\nBackend: Firebase (Auth + Firestore, rules tested in the emulator)\nData: Yahoo Finance, SEC EDGAR (13F), FRED, EODHD, Polymarket, AAII and RSS\nPipelines: nightly jobs on a VPS + weekly GitHub Actions\nDeployment: Vercel (PWA)\nTesting: Vitest (~650 test files) + Playwright with performance budgets"
      },
      video: {
        src: "/videos/invirtiendo-promo-es.mp4",
        poster: "projects/invirtiendo-promo-poster.webp",
        lang: "es",
        width: 1280,
        height: 720,
        label: { es: "Vídeo de invirtiendo", en: "invirtiendo video (in Spanish)" }
      },
      screenshots: [
        "projects/invirtiendo-site.webp",
        "projects/market-breadth-investing.webp",
        "projects/signals-investing.webp",
        "projects/sector-stats-investing.webp",
        "projects/smart-money-investing.webp"
      ],
      keyHighlights: [
        { es: "Monitor de mercado en tiempo real sin login: índices, amplitud, sectores, macro y valoración", en: "Real-time market monitor with no login: indices, breadth, sectors, macro and valuation" },
        { es: "Mapa de 19 industrias y ~436 empresas con valoración Fair PE relativa", en: "Map of 19 industries and ~436 companies valued on relative Fair P/E" },
        { es: "Ranking GARP cuantitativo semanal y escáner de señales técnicas", en: "Weekly quantitative GARP ranking and technical-signal screener" },
        { es: "Smart money: movimientos trimestrales de los superinversores en sus 13F", en: "Smart money: superinvestors' quarterly moves from their 13F filings" },
        { es: "Mercados de predicción y agenda de Fed, BCE, macro y resultados", en: "Prediction markets and a Fed, ECB, macro and earnings calendar" },
        { es: "Cartera de acciones y ETFs: CAGR, Sharpe, drawdown, rayos X y solapamientos", en: "Stock and ETF portfolio: CAGR, Sharpe, drawdown, X-ray and overlap" },
        { es: "85 módulos de feature y pipelines de datos nocturnos y semanales hacia Firestore", en: "85 feature modules and nightly and weekly data pipelines into Firestore" },
        { es: "Quality gate con ~650 ficheros de test, escaneo de secretos y presupuestos de rendimiento", en: "Quality gate with ~650 test files, secret scanning and performance budgets" }
      ],
    }
  },
  {
    slug: "briefing-mundial",
    title: "Briefing Mundial",
    subtitle: {
      es: "Los mercados del mundo, resumidos en tu bandeja cada mañana",
      en: "The world's markets, summed up in your inbox every morning"
    },
    description: {
      es: "Un briefing diario que llega por email cada mañana a las 09:00 con todo lo que importa antes de que abra Wall Street: índices de Europa, EE. UU. y Asia, sectores y los mejores y peores del S&P 500, movimientos tras resultados, la agenda macro y alertas fuera de umbral. Claude rastrea las noticias de las empresas de mi cartera, resume los correos de las últimas 24 horas y condensa la actualidad económica, tecnológica y geopolítica, todo en un email HTML oscuro cuidado al detalle para Gmail.",
      en: "A daily briefing that lands by email every morning at 09:00 with everything that matters before Wall Street opens: European, US and Asian indices, S&P 500 sectors and top and bottom movers, post-earnings moves, the macro calendar and out-of-range alerts. Claude tracks news on the companies in my portfolio, summarises the last 24 hours of email and condenses the economic, tech and geopolitical news, all in a dark HTML email crafted down to the detail for Gmail."
    },
    features: [
      { es: "Cada Mañana a las 09:00", en: "Every Morning at 09:00" },
      { es: "Noticias de Mi Cartera con IA", en: "AI News on My Portfolio" },
      { es: "Correo de 24 h Resumido", en: "24 h of Email Summarised" },
      { es: "Mercados, Macro y Alertas", en: "Markets, Macro & Alerts" }
    ],
    techStack: ["Python", "Claude Code", "Yahoo Finance", "Nasdaq", "ForexFactory", "Firestore", "Gmail", "cron"],
    status: 'live',
    links: {},
    caseStudy: {
      longDescription: {
        es: "Briefing Mundial es el email que abro cada mañana: un job desatendido en un VPS que a las 09:00 reúne mercados, noticias, macro, mi cartera y mi correo, y me lo entrega como un informe oscuro, por secciones y legible de un vistazo en el móvil.\n\n## El Mundo en una Pantalla\nÍndices de Europa, EE. UU. y Asia con su bandera, futuros, VIX, EUR/USD, dólar, bitcoin, oro, plata, petróleo y los bonos de EE. UU. a 2 y 10 años, el sentimiento de Fear & Greed y AAII, los sectores del S&P 500 y los cinco mejores y peores de sus 503 empresas. Las alertas saltan cuando algo se sale de su umbral y un resumen ejecutivo lo condensa todo en tres líneas.\n\n## Resultados y Agenda\nMovimientos tras resultados en el S&P 500 y el Nasdaq-100 con el BPA frente a la estimación, el after-hours y una línea que explica el porqué, junto a una agenda de datos macro y resultados de las empresas que sigo.\n\n## Mi Cartera y Mi Correo\n«Tu cartera hoy» calcula el movimiento de la sesión ponderado por posición y su impacto en euros a partir de mis operaciones en Firestore. Claude filtra por relevancia las noticias de cada empresa que tengo o sigo, y resume por categorías los correos de las últimas 24 horas sin marcar ninguno como leído.\n\n## Ingeniería\nPython con solo la biblioteca estándar, resúmenes de Claude por lotes y cacheados por URL, con alternativa sin IA cuando algo falla. El email es HTML con tablas, compatible con Gmail: tema oscuro, tarjetas por sección, dos columnas que se apilan en el móvil y versión de texto, cubierto por más de 240 tests.",
        en: "Briefing Mundial is the email I open every morning: an unattended job on a VPS that gathers markets, news, macro, my portfolio and my inbox at 09:00 and delivers them as a dark, sectioned report readable at a glance on a phone.\n\n## The World on One Screen\nEuropean, US and Asian indices with their flags, futures, VIX, EUR/USD, the dollar, bitcoin, gold, silver, oil and 2- and 10-year US Treasuries, Fear & Greed and AAII sentiment, the S&P 500 sectors and the five best and worst of its 503 companies. Alerts fire when anything leaves its range, and an executive summary condenses it all into three lines.\n\n## Earnings and Calendar\nPost-earnings moves across the S&P 500 and the Nasdaq-100 with EPS against the estimate, the after-hours move and a line explaining why, plus a calendar of macro releases and earnings from the companies I follow.\n\n## My Portfolio and My Inbox\n\"Tu cartera hoy\" works out the session's position-weighted move and its impact in euros from my trades in Firestore. Claude filters each holding's and watched company's news for relevance, and summarises the last 24 hours of email by category without marking a single message as read.\n\n## Engineering\nPython on the standard library alone, Claude summaries batched and cached by URL, with a no-AI fallback whenever something fails. The email is table-based HTML built for Gmail: dark theme, a card per section, two columns that stack on a phone and a plain-text version, covered by more than 240 tests."
      },
      architecture: {
        es: "Job: cron diario a las 09:00 (Europe/Madrid) en un VPS\nLenguaje: Python 3, solo biblioteca estándar\nMercados: Yahoo Finance (cotizaciones y RSS), Nasdaq, US Treasury\nAgenda: ForexFactory + EODHD\nSentimiento y cartera: Firestore (lector Node con firebase-admin)\nIA: Claude Code en modo headless (claude -p) para resúmenes, títulos y relevancia\nCorreo: bandeja leída con himalaya sin marcar nada como leído\nEnvío: Gmail SMTP, HTML con tablas + versión de texto\nTesting: unittest (240+ tests)",
        en: "Job: daily cron at 09:00 (Europe/Madrid) on a VPS\nLanguage: Python 3, standard library only\nMarkets: Yahoo Finance (quotes and RSS), Nasdaq, US Treasury\nCalendar: ForexFactory + EODHD\nSentiment and portfolio: Firestore (Node reader with firebase-admin)\nAI: Claude Code in headless mode (claude -p) for summaries, titles and relevance\nInbox: read with himalaya without marking anything as read\nDelivery: Gmail SMTP, table-based HTML + plain-text version\nTesting: unittest (240+ tests)"
      },
      video: {
        src: "/videos/briefing-mundial-promo-es.mp4",
        poster: "projects/briefing-mundial-promo-poster.webp",
        lang: "es",
        width: 1280,
        height: 720,
        label: { es: "Vídeo de Briefing Mundial", en: "Briefing Mundial video (in Spanish)" }
      },
      screenshots: [
        "projects/briefing-mundial-markets.webp",
        "projects/briefing-mundial-sectors.webp",
        "projects/briefing-mundial-sentiment.webp"
      ],
      keyHighlights: [
        { es: "Llega solo cada mañana a las 09:00: un cron en un VPS, sin intervención", en: "Arrives on its own every morning at 09:00: a cron job on a VPS, hands-free" },
        { es: "Índices de Europa, EE. UU. y Asia, divisas, materias primas, bitcoin y bonos", en: "European, US and Asian indices, currencies, commodities, bitcoin and Treasuries" },
        { es: "Sectores y mejores y peores de las 503 empresas del S&P 500, con alertas fuera de umbral", en: "Sectors and best and worst of the S&P 500's 503 companies, with out-of-range alerts" },
        { es: "Movimientos tras resultados con BPA frente a estimación y el porqué de cada uno", en: "Post-earnings moves with EPS against the estimate and the why behind each one" },
        { es: "Noticias de las empresas de mi cartera filtradas por relevancia con Claude", en: "News on my portfolio companies filtered for relevance by Claude" },
        { es: "Resumen por categorías del correo de las últimas 24 horas, sin marcar nada como leído", en: "The last 24 hours of email summarised by category, nothing marked as read" },
        { es: "HTML oscuro con tablas pensado para Gmail en el móvil, con versión de texto", en: "Dark, table-based HTML designed for Gmail on a phone, with a plain-text version" },
        { es: "Python con solo la biblioteca estándar y más de 240 tests con unittest", en: "Python on the standard library alone and more than 240 unittest tests" }
      ],
    }
  },
  {
    slug: "chart-analyzer",
    title: "Chart Analyzer",
    subtitle: { es: "Inteligencia de Mercado en Tiempo Real", en: "Real-time Market Intelligence" },
    description: {
      es: "Plataforma de análisis técnico de acciones cotizadas con agentes IA: uno rastrea en tiempo real las noticias de cualquier ticker y otro lee gráficos de velas para detectar patrones, soportes y resistencias. Eliges el proveedor con tu propia API key. Proyecto presentado en la primera edición de AI Expert de DevExpert a finales de 2025.",
      en: "Technical analysis platform for listed stocks with AI agents: one tracks real-time news for any ticker and the other reads candlestick charts to spot patterns, support and resistance. You pick the provider with your own API key. Project presented in the first edition of DevExpert's AI Expert course in late 2025."
    },
    features: [
      { es: "Noticias IA en Tiempo Real", en: "Real-time News AI" },
      { es: "Análisis de Gráficos", en: "Chart Analysis" },
      { es: "Detección de Patrones", en: "Pattern Detection" },
      { es: "4 Proveedores IA (BYOK)", en: "4 AI Providers (BYOK)" }
    ],
    techStack: ["Next.js", "React 19", "TypeScript", "Gemini", "Perplexity", "Claude", "OpenAI"],
    status: 'live',
    links: { github: "https://github.com/AlvaroQ/chart-analyzer-and-stock-news", demo: "https://chart-analyzer-and-stock-news.vercel.app/", course: "https://devexpert.io/cursos/expert/ai/proyectos#projectia" },
    caseStudy: {
      longDescription: {
        es: "Como inversor activo, necesitaba una herramienta que combinara análisis técnico con contexto de noticias en tiempo real. Este proyecto orquesta dos agentes IA, y cada usuario elige qué modelo potencia cada uno con su propia clave.\n\nProyecto presentado en la primera edición de AI Expert de DevExpert a finales de 2025: [Curso AI Expert · DevExpert](https://devexpert.io/cursos/expert/ai/proyectos#projectia).",
        en: "As an active investor, I needed a tool that combined technical analysis with real-time news context. This project orchestrates two AI agents, and each user chooses which model powers each one with their own key.\n\nProject presented in the first edition of DevExpert's AI Expert course in late 2025: [AI Expert course · DevExpert](https://devexpert.io/cursos/expert/ai/proyectos#projectia)."
      },
      architecture: {
        es: "Frontend: Next.js 16 App Router + React 19 + Tailwind CSS 4\nNews Agent: Perplexity sonar-pro, Claude u OpenAI (búsqueda web)\nChart Agent: Gemini 2.0 Flash, Claude u OpenAI (visión)\nClaves: BYOK en el navegador con un registro de proveedores\nDespliegue: Vercel",
        en: "Frontend: Next.js 16 App Router + React 19 + Tailwind CSS 4\nNews Agent: Perplexity sonar-pro, Claude or OpenAI (web search)\nChart Agent: Gemini 2.0 Flash, Claude or OpenAI (vision)\nKeys: BYOK in the browser with a provider registry\nDeployment: Vercel"
      },
      screenshots: ["projects/chart-analyzer-and-stock-news.webp", "projects/chart-analyzer-claude-analysis.webp"],
      keyHighlights: [
        { es: "Análisis multimodal: texto (noticias) + visión (gráficos)", en: "Multimodal analysis: text (news) + vision (charts)" },
        { es: "Trae tu propia clave: cada usuario usa su API key, guardada solo en su navegador", en: "Bring your own key: every user runs on their own API key, stored only in their browser" },
        { es: "Detecta patrones: head & shoulders, triángulos, canales", en: "Detects patterns: head & shoulders, triangles, channels" },
        { es: "Correlaciona noticias con movimientos de precio", en: "Correlates news with price movements" },
        { es: "100% TypeScript con tipos estrictos", en: "100% TypeScript with strict types" }
      ],
    }
  },
  {
    slug: "adivina-perro",
    title: "Adivina Perro",
    subtitle: {
      es: "Reconocimiento de Razas con IA On-Device",
      en: "On-Device AI Breed Recognition"
    },
    description: {
      es: "App Kotlin Multiplatform (Android + iOS) que combina un quiz de razas de perros con reconocimiento de raza por IA on-device en Android usando un modelo TFLite. Apunta la cámara a un perro y obtén la raza identificada en milisegundos, 100% offline.",
      en: "Kotlin Multiplatform app (Android + iOS) that combines a dog breed quiz with on-device AI breed recognition on Android using a TFLite model. Point the camera at a dog and get the breed identified in milliseconds, 100% offline."
    },
    features: [
      { es: "TFLite On-Device", en: "On-Device TFLite" },
      { es: "120 Razas Reconocibles", en: "120 Recognizable Breeds" },
      { es: "4 Modos de Juego", en: "4 Game Modes" },
      { es: "200+ Razas Catalogadas", en: "200+ Breed Catalogue" }
    ],
    techStack: ["Kotlin Multiplatform", "Compose Multiplatform", "TensorFlow Lite", "MobileNet V2", "CameraX", "Koin", "SQLDelight", "Firebase"],
    status: 'live',
    links: { github: "https://github.com/AlvaroQ/AdivinaRaza", demo: "https://play.google.com/store/apps/details?id=com.alvaroquintana.adivinaperro" },
    caseStudy: {
      longDescription: {
        es: "App KMP para Android y iOS que combina un juego de razas de perros con reconocimiento por IA en el dispositivo, sin servidor y sin coste por petición.\n\n## Edge AI: Reconocimiento de Razas\nUn modelo MobileNet V2 optimizado y compilado a TensorFlow Lite ejecuta inferencia 100% on-device. La cámara captura la foto vía CameraX, la imagen se escala a 224×224 y se normaliza a [0, 1], el intérprete TFLite clasifica entre 120 razas y se muestran las top 5 predicciones con porcentaje de confianza. Tap en cualquier resultado abre la ficha completa de la raza.\n\n## Catálogo y Gameplay\n200+ razas con info detallada (origen, temperamento, tamaño, pelaje, ejercicio, cuidados, entrenabilidad, ladrido, datos curiosos), clasificación FCI, guías de nutrición e higiene, enfermedades comunes y nombres alternativos. Cuatro modos de juego: quiz clásico de raza, comparativa de peso/altura, adivinar por descripción y trivia FCI. Sistema de vidas, progresión por etapas y tracking de rachas.\n\n## Arquitectura Multiplataforma\nClean Architecture en 4 módulos KMP: `app` (Compose Multiplatform + plataformas), `usecases` (Pure Kotlin), `data` (repos + SQLDelight + mappers) y `core` (entidades). El interfaz `BreedClassifier` vive en `commonMain`; Android aporta la implementación TFLite, dejando el ViewModel agnóstico de plataforma y listo para una futura implementación iOS.\n\n## Decisiones de Diseño\nSQLDelight como source of truth y Firebase como semilla: una sincronización inicial alimenta SQLite y todas las queries posteriores son locales. MVVM con StateFlow granular en lugar de MVI (los formularios son pequeños y ortogonales). Koin sobre Hilt por compatibilidad KMP nativa sin kapt/ksp.",
        en: "KMP app for Android and iOS combining a dog breed quiz with on-device AI recognition — no server, no per-request cost.\n\n## Edge AI: Breed Recognition\nA MobileNet V2 model optimised and compiled to TensorFlow Lite runs inference 100% on-device. CameraX captures the photo, the image is scaled to 224×224 and normalised to [0, 1], the TFLite interpreter classifies across 120 breeds and the top 5 predictions are displayed with confidence percentages. Tap any result to open the full breed details.\n\n## Catalogue and Gameplay\n200+ breeds with detailed info (origin, temperament, size, coat, exercise needs, grooming, trainability, barking level, fun facts), FCI classification, nutrition and hygiene guides, common diseases and alternative names. Four game modes: classic breed quiz, weight/height comparison, description guessing and FCI trivia. Lives system, stage progression and streak tracking.\n\n## Multiplatform Architecture\nClean Architecture across 4 KMP modules: `app` (Compose Multiplatform + platforms), `usecases` (Pure Kotlin), `data` (repos + SQLDelight + mappers) and `core` (entities). The `BreedClassifier` interface lives in `commonMain`; Android provides the TFLite implementation, keeping the ViewModel platform-agnostic and ready for a future iOS implementation.\n\n## Design Decisions\nSQLDelight as source of truth and Firebase as the seed: an initial sync feeds SQLite and every subsequent query stays local. MVVM with granular StateFlow over MVI (forms are small and orthogonal). Koin over Hilt for native KMP compatibility without kapt/ksp."
      },
      architecture: {
        es: "Lenguaje: Kotlin Multiplatform 2.3.20\nUI: Compose Multiplatform (BOM 2026.03.01) + Material3\nPlataformas: Android (API 23+) + iOS (iosArm64 + iosSimulatorArm64)\nArquitectura: Clean Architecture, 4 módulos KMP (app, usecases, data, core) + MVVM\nEstado: StateFlow + SharedFlow (Coroutines 1.10.2)\nNavegación: Navigation Compose KMP type-safe 2.9.2\nDI: Koin Multiplatform 4.2.1\nIA on-device: TensorFlow Lite 2.17.0 (MobileNet V2 — 120 razas)\nCámara: CameraX (Android)\nPersistencia: SQLDelight 2.0.2 (Multiplatform)\nBackend: Firebase BOM 34.12.0 (Firestore, Realtime DB, Auth, Analytics, Crashlytics)\nMonetización: AdMob 25.2.0 (banner + rewarded + interstitial) + UMP 4.0.0\nTesting: 59 unit tests JVM (JUnit 4 + MockK + Turbine)",
        en: "Language: Kotlin Multiplatform 2.3.20\nUI: Compose Multiplatform (BOM 2026.03.01) + Material3\nPlatforms: Android (API 23+) + iOS (iosArm64 + iosSimulatorArm64)\nArchitecture: Clean Architecture, 4 KMP modules (app, usecases, data, core) + MVVM\nState: StateFlow + SharedFlow (Coroutines 1.10.2)\nNavigation: Navigation Compose KMP type-safe 2.9.2\nDI: Koin Multiplatform 4.2.1\nOn-device AI: TensorFlow Lite 2.17.0 (MobileNet V2 — 120 breeds)\nCamera: CameraX (Android)\nPersistence: SQLDelight 2.0.2 (Multiplatform)\nBackend: Firebase BOM 34.12.0 (Firestore, Realtime DB, Auth, Analytics, Crashlytics)\nMonetisation: AdMob 25.2.0 (banner + rewarded + interstitial) + UMP 4.0.0\nTesting: 59 unit tests JVM (JUnit 4 + MockK + Turbine)"
      },
      screenshots: [
        "projects/adivina-perro-banner.webp"
      ],
      keyHighlights: [
        { es: "Reconocimiento de raza 100% on-device con TFLite — sin red, sin coste por petición", en: "100% on-device breed recognition with TFLite — no network, no per-request cost" },
        { es: "MobileNet V2 optimizado: 224×224 RGB, 120 clases, latencia en milisegundos", en: "Optimised MobileNet V2: 224×224 RGB, 120 classes, millisecond latency" },
        { es: "Top 5 predicciones con porcentaje de confianza y navegación directa al detalle", en: "Top 5 predictions with confidence percentages and direct navigation to detail" },
        { es: "Catálogo de 200+ razas con info de cuidados, FCI, dieta y enfermedades", en: "Catalogue of 200+ breeds with care info, FCI, diet and diseases" },
        { es: "4 modos de juego: quiz clásico, peso/altura, descripción y trivia FCI", en: "4 game modes: classic quiz, weight/height, description and FCI trivia" },
        { es: "Clean Architecture en 4 módulos KMP con interfaz BreedClassifier en commonMain", en: "Clean Architecture across 4 KMP modules with BreedClassifier interface in commonMain" },
        { es: "59 unit tests pasando en CI (32 ViewModels + 14 use cases + 13 data)", en: "59 unit tests passing in CI (32 ViewModels + 14 use cases + 13 data)" },
        { es: "SQLDelight como source of truth, Firebase como semilla — playable offline", en: "SQLDelight as source of truth, Firebase as seed — playable offline" }
      ],
    }
  },
  // Compact grid, row 1: RAG Chatbot, NFC Document Reader, Translation & Voice AI
  {
    slug: "rag-chatbot",
    title: "RAG Chatbot",
    subtitle: { es: "Asistente IA", en: "AI Assistant" },
    description: {
      es: "Chatbot inteligente que responde preguntas sobre mi trayectoria profesional, habilidades técnicas y proyectos. Usa arquitectura RAG con embeddings vectoriales para ofrecer respuestas precisas y contextuales a reclutadores y empresas.",
      en: "Smart chatbot that answers questions about my career, technical skills and projects. Uses RAG architecture with vector embeddings to provide accurate, contextual responses to recruiters and companies."
    },
    features: [
      { es: "Arquitectura RAG", en: "RAG Architecture" },
      { es: "Embeddings Vectoriales", en: "Vector Embeddings" },
      { es: "100% Serverless", en: "100% Serverless" },
      { es: "Respuestas Contextuales", en: "Contextual Answers" }
    ],
    techStack: ["Cloudflare Workers", "Vectorize", "Mistral Small 3.1", "EmbeddingGemma"],
    status: 'live',
    links: {},
    caseStudy: {
      longDescription: {
        es: "Este chatbot representa mi visión de cómo la IA puede transformar la experiencia de reclutamiento. En lugar de que los recruiters lean páginas de CV, pueden simplemente preguntar lo que necesitan saber. El sistema usa RAG (Retrieval-Augmented Generation) para buscar en mi base de conocimiento vectorizada y generar respuestas precisas y contextuales.",
        en: "This chatbot represents my vision of how AI can transform the recruitment experience. Instead of recruiters reading pages of CVs, they can simply ask what they need to know. The system uses RAG (Retrieval-Augmented Generation) to search my vectorized knowledge base and generate precise, contextual answers."
      },
      architecture: {
        es: "Frontend: Widget JS embebido en portfolio\nBackend: Cloudflare Workers (Edge Computing)\nVector DB: Cloudflare Vectorize\nLLM: Mistral Small 3.1 24B via Workers AI\nEmbeddings: EmbeddingGemma 300M (768d)\nRecuperación: top 5 filtrado por idioma (metadato lang)\nDatos: Markdown con CV, proyectos y skills en es/en",
        en: "Frontend: JS widget embedded in portfolio\nBackend: Cloudflare Workers (Edge Computing)\nVector DB: Cloudflare Vectorize\nLLM: Mistral Small 3.1 24B via Workers AI\nEmbeddings: EmbeddingGemma 300M (768d)\nRetrieval: top 5 filtered by language (lang metadata)\nData: Markdown with CV, projects and skills in es/en"
      },
      screenshots: ["projects/rag-chatbot.webp"],
      keyHighlights: [
        { es: "Respuestas en menos de un segundo gracias a edge computing", en: "Answers in under a second thanks to edge computing" },
        { es: "Coste $0 - 100% en free tier de Cloudflare", en: "Cost $0 - 100% on Cloudflare free tier" },
        { es: "Embeddings vectoriales para búsqueda semántica", en: "Vector embeddings for semantic search" },
        { es: "Recupera solo fuentes en el idioma de la pregunta", en: "Retrieves only sources in the question language" },
        { es: "Si no hay contexto, responde que no tiene datos en vez de inventarlos", en: "With no context it says it has no data instead of making it up" },
        { es: "Integrado directamente en este portfolio", en: "Integrated directly into this portfolio" }
      ]
    }
  },
  {
    slug: "nfc-document-reader",
    title: "NFC Document Reader",
    subtitle: { es: "Lectura y verificación de DNI y pasaportes", en: "ID card and passport reading and verification" },
    description: {
      es: "Librería Kotlin Multiplatform que lee por NFC el chip de pasaportes y DNI electrónicos (ICAO 9303) en Android e iOS, y informa por separado de qué pudo verificar del documento: lo que no se comprobó nunca aparece como aprobado.",
      en: "A Kotlin Multiplatform library that reads the chip of electronic passports and ID cards (ICAO 9303) over NFC on Android and iOS, and reports separately what it could verify about the document: what was not checked is never shown as passed."
    },
    features: [
      { es: "Android e iOS, una API", en: "Android and iOS, One API" },
      { es: "Cuatro Comprobaciones Separadas", en: "Four Separate Checks" },
      { es: "Privado por Defecto", en: "Private by Default" },
      { es: "Dos Motores: gmrtd y JMRTD", en: "Two Engines: gmrtd and JMRTD" }
    ],
    techStack: ["Kotlin Multiplatform", "Swift", "Go", "Compose Multiplatform", "NFC", "ICAO 9303"],
    links: { github: "https://github.com/AlvaroQ/nfc-document-reader" },
    caseStudy: {
      longDescription: {
        es: "nfc-document-reader abre el chip de un documento de viaje con la clave impresa en su zona MRZ (o con el CAN de seis dígitos), lee los datos y la foto, y devuelve un resultado por cada comprobación en lugar de un único «válido».\n\n## Resultados Honestos\nCuatro comprobaciones independientes: `dataGroupHashes` (cada fichero leído coincide con el hash del objeto de seguridad), `sodSignature` (ese objeto está firmado por el certificado que lleva), `trustChain` (el certificado lo emitió un ancla de confianza que aporta la app) y `chipAuthenticity` (el chip guarda la clave privada del documento: no es una copia). Una comprobación que no pudo ejecutarse es `NOT_AVAILABLE`, nunca `PASSED`, e `isAuthentic()` solo es `true` cuando pasan las cuatro.\n\n## Dos Motores, una API\nEl mismo modelo Kotlin en Android e iOS, con una capa Swift encima. Debajo eliges motor: gmrtd (Go, Android e iOS, MIT) o JMRTD (Java, solo Android, LGPL); el código de la app no cambia. El transporte es IsoDep en Android y Core NFC en iOS.\n\n## Privado por Defecto\nNada se registra, guarda ni envía. Un toque es un intento y una clave rechazada no se vuelve a presentar, para no bloquear el chip. Solo cruzan la radio los grupos de datos pedidos, más DG14 y DG15.\n\n## Probado contra un Chip Hostil\nUn chip simulado con criptografía real cubre lo que un pasaporte real no puede: resultados parciales, firmas rotas o chips clonados. La app de demostración en Compose Multiplatform escanea la MRZ con la cámara y enseña cada comprobación con su protocolo.",
        en: "nfc-document-reader opens a travel document's chip with the key printed in its MRZ (or with the six-digit CAN), reads the data and the face image, and returns one result per check instead of a single \"valid\".\n\n## Honest Results\nFour independent checks: `dataGroupHashes` (every file read matches the hash in the security object), `sodSignature` (that object is signed by the certificate it carries), `trustChain` (the certificate was issued by a trust anchor the app supplies) and `chipAuthenticity` (the chip holds the document's private key: it is not a copy). A check that could not run is `NOT_AVAILABLE`, never `PASSED`, and `isAuthentic()` is `true` only when all four passed.\n\n## Two Engines, One API\nThe same Kotlin model on Android and iOS, with a Swift layer on top. Underneath you pick an engine: gmrtd (Go, Android and iOS, MIT) or JMRTD (Java, Android only, LGPL); the app code stays the same. Transport is IsoDep on Android and Core NFC on iOS.\n\n## Private by Default\nNothing is logged, stored or sent. One tap is one attempt and a rejected key is never presented again, so the chip does not lock. Only the data groups asked for cross the radio, plus DG14 and DG15.\n\n## Tested Against a Hostile Chip\nA simulated chip with real cryptography covers what one real passport cannot: partial results, broken signatures or cloned chips. The Compose Multiplatform demo app scans the MRZ with the camera and shows each check with its protocol."
      },
      architecture: {
        es: "Librería: Kotlin Multiplatform (core + un motor)\nMotores: gmrtd (Go · Android + iOS · MIT) o JMRTD (Java · Android · LGPL)\nTransporte: IsoDep (Android) / Core NFC (iOS)\nAcceso: PACE, o BAC si el chip no ofrece PACE\nLectura: EF.SOD, DG1 (MRZ), DG2 (foto), DG14 y DG15\niOS: capa Swift + XCFramework (Swift Package Manager)\nApp demo: Compose Multiplatform con escaneo de la MRZ por cámara\nTests: chip simulado con criptografía real (./gradlew check)\nLicencia: Apache-2.0",
        en: "Library: Kotlin Multiplatform (core + one engine)\nEngines: gmrtd (Go · Android + iOS · MIT) or JMRTD (Java · Android · LGPL)\nTransport: IsoDep (Android) / Core NFC (iOS)\nAccess: PACE, or BAC when the chip offers no PACE\nReading: EF.SOD, DG1 (MRZ), DG2 (face), DG14 and DG15\niOS: Swift layer + XCFramework (Swift Package Manager)\nDemo app: Compose Multiplatform with camera MRZ scanning\nTests: simulated chip with real cryptography (./gradlew check)\nLicence: Apache-2.0"
      },
      video: {
        src: "/videos/nfc-document-reader-tech-en.mp4",
        poster: "projects/nfc-document-reader-promo-poster.webp",
        lang: "en",
        width: 1280,
        height: 720,
        label: { es: "Vídeo técnico de NFC Document Reader (en inglés)", en: "NFC Document Reader technical video" }
      },
      screenshots: [
        "projects/nfc-document-reader-1-bring-close.webp",
        "projects/nfc-document-reader-2-authentic.webp"
      ],
      keyHighlights: [
        { es: "Un resultado por comprobación: lo no comprobado es NOT_AVAILABLE, nunca PASSED", en: "One result per check: what was not checked is NOT_AVAILABLE, never PASSED" },
        { es: "Detecta chips copiados: chipAuthenticity comprueba que el chip guarda la clave privada", en: "Detects copied chips: chipAuthenticity checks the chip holds the private key" },
        { es: "Misma API Kotlin en Android e iOS, con capa Swift", en: "Same Kotlin API on Android and iOS, with a Swift layer" },
        { es: "Nada se registra, guarda ni envía; un toque, un intento", en: "Nothing logged, stored or sent; one tap, one attempt" },
        { es: "Leído en un pasaporte español real en dos Android y un iPhone", en: "Read on a real Spanish passport on two Android phones and an iPhone" },
        { es: "Chip simulado con criptografía real y comportamientos hostiles en CI", en: "Simulated chip with real cryptography and hostile behaviours in CI" }
      ]
    }
  },
  {
    slug: "translation-voice-ai",
    title: "Translation & Voice AI",
    subtitle: { es: "100% Procesamiento Local", en: "100% Local Processing" },
    description: {
      es: "App de escritorio que convierte documentos (PDF, Word, TXT) en audio de alta calidad usando modelos IA locales. Sin nube, sin costes, privacidad total.",
      en: "Desktop app that converts documents (PDF, Word, TXT) into high-quality speech using local AI models. No cloud, no costs, full privacy."
    },
    features: [
      { es: "50+ Voces Neurales", en: "50+ Neural Voices" },
      { es: "200+ Idiomas", en: "200+ Languages" },
      { es: "Procesamiento Offline", en: "Offline Processing" },
      { es: "Soporte Documentos", en: "Document Support" }
    ],
    techStack: ["Python", "PyTorch", "ONNX", "Kokoro-82M", "NLLB-200"],
    links: { github: "https://github.com/AlvaroQ/TranslationAndVoiceLocally" },
    caseStudy: {
      longDescription: {
        es: "Desarrollé esta herramienta para resolver un problema real: convertir documentación técnica y libros a audio para escucharlos mientras conduzco o hago ejercicio. A diferencia de servicios cloud como ElevenLabs o Google TTS, todo el procesamiento ocurre localmente, garantizando privacidad total y sin costes recurrentes.",
        en: "I developed this tool to solve a real problem: converting technical documentation and books to audio to listen while driving or exercising. Unlike cloud services like ElevenLabs or Google TTS, all processing happens locally, guaranteeing total privacy and no recurring costs."
      },
      architecture: {
        es: "UI: Python + Tkinter (cross-platform)\nTTS Engine: Kokoro-82M (neural voices)\nTranslation: NLLB-200 (Meta AI)\nOptimización: ONNX Runtime para inferencia rápida\nFormatos: PDF, DOCX, TXT, EPUB",
        en: "UI: Python + Tkinter (cross-platform)\nTTS Engine: Kokoro-82M (neural voices)\nTranslation: NLLB-200 (Meta AI)\nOptimization: ONNX Runtime for fast inference\nFormats: PDF, DOCX, TXT, EPUB"
      },
      screenshots: ["projects/translation-and-voice-locally.webp"],
      keyHighlights: [
        { es: "Voces neurales indistinguibles de humanos", en: "Neural voices indistinguishable from humans" },
        { es: "Traduce entre 200+ idiomas antes de sintetizar", en: "Translates between 200+ languages before synthesis" },
        { es: "Funciona 100% offline - sin internet requerido", en: "Works 100% offline - no internet required" },
        { es: "Optimizado con ONNX para GPUs consumer", en: "Optimized with ONNX for consumer GPUs" },
        { es: "Exporta a MP3, WAV, OGG con metadatos", en: "Exports to MP3, WAV, OGG with metadata" }
      ]
    }
  },
  // Compact grid, row 2: Web Scraper Pro, Lotto Scan, YouTube Downloader
  {
    slug: "web-scraper-pro",
    title: "Web Scraper Pro",
    subtitle: { es: "Scraper con Anti-Detección", en: "Scraper with Anti-Detection" },
    description: {
      es: "Web scraper moderno con capacidades anti-detección. Captura páginas renderizadas con JavaScript y exporta a PDF, HTML, TXT o JSON.",
      en: "Modern web scraper with anti-detection capabilities. Captures JavaScript-rendered pages and exports to PDF, HTML, TXT, or JSON."
    },
    features: [
      { es: "Anti-Detección", en: "Anti-Detection" },
      { es: "Renderizado JS", en: "JS Rendering" },
      { es: "Multi-Formato Export", en: "Multi-Format Export" },
      { es: "Camoufox Fallback", en: "Camoufox Fallback" }
    ],
    techStack: ["Python", "FastAPI", "Playwright", "Camoufox", "Docker"],
    links: { github: "https://github.com/AlvaroQ/web-scraper" },
    caseStudy: {
      longDescription: {
        es: "Herramienta profesional de web scraping diseñada para extraer contenido de sitios web modernos que usan JavaScript para renderizar contenido.",
        en: "Professional web scraping tool designed to extract content from modern websites that use JavaScript to render content."
      },
      architecture: {
        es: "Backend: Python + FastAPI\nScraping: Playwright (headless browser)\nAnti-bot: Camoufox (Firefox stealth)\nExport: PDF, HTML, TXT, JSON\nDespliegue: Docker containerizado",
        en: "Backend: Python + FastAPI\nScraping: Playwright (headless browser)\nAnti-bot: Camoufox (Firefox stealth)\nExport: PDF, HTML, TXT, JSON\nDeployment: Docker containerized"
      },
      screenshots: ["projects/scrapper_pro_cover.webp", "projects/scrapper_pro_preview.webp"],
      keyHighlights: [
        { es: "Captura páginas con contenido renderizado por JavaScript", en: "Captures pages with JavaScript-rendered content" },
        { es: "Sistema anti-detección con Camoufox para sitios protegidos", en: "Anti-detection system with Camoufox for protected sites" },
        { es: "Exportación a múltiples formatos: PDF, HTML, TXT, JSON", en: "Export to multiple formats: PDF, HTML, TXT, JSON" },
        { es: "Arquitectura containerizada con Docker", en: "Containerized architecture with Docker" }
      ]
    }
  },
  {
    slug: "lotto-scan",
    title: "Lotto Scan",
    subtitle: { es: "Escáner OCR con IA", en: "AI-Powered OCR Scanner" },
    description: {
      es: "App Kotlin Multiplatform que escanea y gestiona boletos de lotería española usando OCR con IA.",
      en: "Kotlin Multiplatform app that scans and manages Spanish lottery tickets using AI-powered OCR."
    },
    features: [
      { es: "Multi-Lotería", en: "Multi-Lottery Support" },
      { es: "OCR Offline", en: "Offline OCR" },
      { es: "Puntuación de Confianza", en: "Confidence Scoring" },
      { es: "Almacenamiento Local", en: "Local Storage" }
    ],
    techStack: ["Kotlin", "Compose MP", "PaddleOCR", "ONNX", "SQLDelight"],
    links: { github: "https://github.com/AlvaroQ/lotto-scan" },
    caseStudy: {
      longDescription: {
        es: "Este proyecto combina mi experiencia en Kotlin Multiplatform con IA on-device. La app escanea boletos de lotería española usando la cámara del dispositivo y extrae los números automáticamente con OCR.",
        en: "This project combines my expertise in Kotlin Multiplatform with on-device AI. The app scans Spanish lottery tickets using the device camera and automatically extracts numbers with OCR."
      },
      architecture: {
        es: "UI: Compose Multiplatform (Android + Desktop)\nOCR: PaddleOCR Lite optimizado para mobile\nInferencia: ONNX Runtime para cross-platform\nDB: SQLDelight (type-safe SQL)\nDI: Koin Multiplatform\nAsync: Kotlin Coroutines + Flow",
        en: "UI: Compose Multiplatform (Android + Desktop)\nOCR: PaddleOCR Lite optimized for mobile\nInference: ONNX Runtime for cross-platform\nDB: SQLDelight (type-safe SQL)\nDI: Koin Multiplatform\nAsync: Kotlin Coroutines + Flow"
      },
      screenshots: [
        "projects/lotto-scan-cover.webp",
        "projects/lotto-scan-camera.webp",
        "projects/lotto-scan-preview.webp"
      ],
      keyHighlights: [
        { es: "KMP real: mismo código en Android y Desktop", en: "Real KMP: same code on Android and Desktop" },
        { es: "OCR on-device con PaddleOCR optimizado", en: "On-device OCR with optimized PaddleOCR" },
        { es: "Puntuación de confianza por cada número detectado", en: "Confidence score for each detected number" },
        { es: "Historial de boletos con SQLDelight", en: "Ticket history with SQLDelight" },
        { es: "Comprobación automática de premios", en: "Automatic prize checking" }
      ]
    }
  },
  {
    slug: "youtube-downloader",
    title: "YouTube Downloader",
    subtitle: { es: "Descargador con Resúmenes IA", en: "Downloader with AI Summaries" },
    description: {
      es: "Descargador de YouTube moderno con resúmenes de video generados por IA. Interfaz glassmorphism, extracción de video/audio y soporte multi-proveedor IA.",
      en: "Modern YouTube downloader with AI-powered video summaries. Features a glassmorphism UI, video/audio extraction, and multi-provider AI support."
    },
    features: [
      { es: "Resúmenes con IA", en: "AI Summaries" },
      { es: "Extracción Video/Audio", en: "Video/Audio Extraction" },
      { es: "UI Glassmorphism", en: "Glassmorphism UI" },
      { es: "Multi-Formato", en: "Multi-Format" }
    ],
    techStack: ["Python", "FastAPI", "Perplexity AI", "JavaScript", "HTML/CSS"],
    links: { github: "https://github.com/AlvaroQ/youtube-downloader" },
    caseStudy: {
      longDescription: {
        es: "Herramienta de escritorio que combina descarga de contenido de YouTube con análisis inteligente mediante IA.",
        en: "Desktop tool that combines YouTube content downloading with intelligent AI analysis."
      },
      architecture: {
        es: "Backend: Python + FastAPI\nDescarga: yt-dlp\nIA: Perplexity AI para resúmenes\nFrontend: HTML/CSS/JavaScript con glassmorphism\nFormatos: MP4, MP3, WebM, múltiples calidades",
        en: "Backend: Python + FastAPI\nDownload: yt-dlp\nAI: Perplexity AI for summaries\nFrontend: HTML/CSS/JavaScript with glassmorphism\nFormats: MP4, MP3, WebM, multiple qualities"
      },
      screenshots: ["projects/youtube_downloader_cover.webp", "projects/youtube_downloader_preview.webp"],
      keyHighlights: [
        { es: "Resúmenes automáticos de videos con Perplexity AI", en: "Automatic video summaries with Perplexity AI" },
        { es: "Extracción de audio para podcasts y música", en: "Audio extraction for podcasts and music" },
        { es: "Interfaz moderna con efecto glassmorphism", en: "Modern interface with glassmorphism effect" },
        { es: "Soporte para múltiples formatos y calidades", en: "Support for multiple formats and qualities" }
      ]
    }
  }
];
