import type { ProjectId, ProjectItem, ServiceStatus, StatusPayload } from "./types.ts";

export const TOWER_PROJECTS: readonly ProjectItem[] = [
  {
    id: "limblight",
    hotkey: "1",
    name: "Limblight",
    codename: "effectbot",
    tagline: "Movie-night hub, Discord bot & media pipeline",
    summary:
      "Effect TS v4 Discord bot and web portal orchestrating friend-group movie nights: Radarr/Sonarr requests, SurrealDB watch history, sagas, French audio muxing, Blu-ray encoding, and watch-room ticket entry.",
    category: "cinema",
    access: "pangolin",
    demoUrl: "https://limblight-demo.orkhyd.com",
    repoUrl: "https://github.com/Orkhyd/limblight",
    runtime: "Bun · Effect TS v4",
    database: "SurrealDB",
    stack: ["Bun", "Effect TS", "Discord.js", "SurrealDB", "React", "FFmpeg"],
    highlights: [
      "Discord slash commands & interactive carousels for movie-night voting",
      "Signed ticket door (/room/<id>) authenticating friends into limb-rum",
      "Automated Radarr/Sonarr webhooks, UHD downscaling & French audio muxing",
      "Public static demo of the web portal on a scrambled, pseudonymous archive",
    ],
    metrics: [
      { label: "Gateway", value: "Pangolin" },
      { label: "Store", value: "SurrealDB" },
      { label: "Demo", value: "Static build" },
    ],
    connectsTo: [
      { target: "limb-rum", relation: "Issues signed watch-room tickets" },
      { target: "c-limb", relation: "Deep-links marked moments to editor" },
    ],
    palette: {
      accent: "#E5A00D",
      accentSoft: "rgba(229, 160, 13, 0.16)",
      surface: "#0F0D09",
      ink: "#F7F3EA",
    },
  },
  {
    id: "limb-rum",
    hotkey: "2",
    name: "limb-rum",
    codename: "limb-rum",
    tagline: "Zero-screen-share synchronized cinema rooms",
    summary:
      "Watch-party server streaming original movie files directly from the Unraid library in frame-locked sync over WebSockets, with Intel Quick Sync adaptive fallback, moment markers, and live Shazam song recognition.",
    category: "cinema",
    access: "pangolin",
    runtime: "Bun · HLS · WebSockets",
    database: "SQLite",
    stack: ["Bun", "HLS.js", "Quick Sync", "FFmpeg", "Shazamio", "WebSockets"],
    highlights: [
      "Streams DIRECT/REMUX originals by default with 720p H.264 COMPAT fallback",
      "Sub-30 ms median WebSocket sync through Pangolin + Newt tunnel",
      "One-tap Mark button records timestamps directly onto c-limb's timeline",
      "Built-in Shazam audio fingerprinting identifies soundtrack cues live",
    ],
    metrics: [
      { label: "Codec", value: "Direct / QSV" },
      { label: "Sync", value: "~24 ms WS" },
      { label: "Cache", value: "60 GB SSD" },
    ],
    connectsTo: [
      { target: "c-limb", relation: "Streams saved moment markers" },
      { target: "limblight", relation: "Reports room attendance & history" },
    ],
    palette: {
      accent: "#FFBC00",
      accentSoft: "rgba(255, 188, 0, 0.16)",
      surface: "#15181D",
      ink: "#E8ECF2",
    },
  },
  {
    id: "c-limb",
    hotkey: "3",
    name: "c-limb",
    codename: "c-limb",
    tagline: "Frame-accurate library clip cutter for Discord",
    summary:
      "Browser-based clip studio wired straight into the home movie library with DaVinci Resolve-style keyboard shortcuts, lossless preview, and instant share links that embed inline inside Discord.",
    category: "cinema",
    access: "pangolin",
    runtime: "Bun · FFmpeg · QSV",
    database: "SQLite",
    stack: ["Bun", "TypeScript", "FFmpeg", "Intel QSV", "OpenGraph MP4"],
    highlights: [
      "Frame-exact in/out trimming with J/K/L & I/O Resolve-inspired shortcuts",
      "Displays limb-rum watch-room markers as clickable ticks on the timeline",
      "Exports Discord-embeddable /c/* links with poster frames in seconds",
      "Read-only media mount & strict 20 GB clip storage budget",
    ],
    metrics: [
      { label: "Export", value: "Discord MP4" },
      { label: "Budget", value: "20 GB clips" },
      { label: "Accel", value: "iGPU QSV" },
    ],
    connectsTo: [{ target: "limb-rum", relation: "Reads watch-room timeline markers" }],
    palette: {
      accent: "#FFBC00",
      accentSoft: "rgba(255, 188, 0, 0.14)",
      surface: "#15181D",
      ink: "#D8DBE0",
    },
  },
  {
    id: "records-recap",
    hotkey: "4",
    name: "Records Recap",
    codename: "records-recap",
    tagline: "Last.fm full-album detector & RYM diary companion",
    summary:
      "Personal music companion polling Last.fm every 5 minutes to detect completed non-single album listens, sending 1-tap Telegram rating prompts on RYM's 10-step scale and syncing a Firefox/Chrome WXT sidebar.",
    category: "music",
    access: "tailscale",
    runtime: "Bun Workspaces · Hono",
    database: "bun:sqlite",
    stack: ["Bun", "Hono", "bun:sqlite", "WXT MV3", "Telegram Bot", "MusicBrainz"],
    highlights: [
      "Detects >=80% full-album listens with automatic Deluxe/Remaster cleanup",
      "1-tap Telegram rating nudges on RateYourMusic's exact 0.5★–5.0★ scale",
      "Append-only 2026 Listener's Diary sync docked inside Firefox & Chrome",
      "Zero public ports—served privately over Tailscale Serve TLS",
    ],
    metrics: [
      { label: "Exposure", value: "Tailnet TLS" },
      { label: "Scale", value: "10-step RYM" },
      { label: "Client", value: "WXT + TG" },
    ],
    connectsTo: [],
    palette: {
      accent: "#8B5CF6",
      accentSoft: "rgba(139, 92, 246, 0.16)",
      surface: "#161224",
      ink: "#F3EEFF",
    },
  },
  {
    id: "familly",
    hotkey: "5",
    name: "Familly",
    codename: "familly",
    tagline: "Private family calendar, wishlists & shared folders",
    summary:
      "Self-hosted family portal combining a color-coded shared calendar with birthdays and live ICS feeds, spoiler-free gift wishlists where owners never see buyers, and array-backed photo & PDF folders.",
    category: "home",
    access: "pangolin",
    runtime: "Bun · FullCalendar · PWA",
    database: "bun:sqlite",
    stack: ["Bun", "SQLite", "FullCalendar", "Web Push", "Sharp", "PDF.js"],
    highlights: [
      "Live ICS subscription feed for iPhone, Google & Outlook calendars",
      "Spoiler-free gift wishlists hiding reservations from the recipient",
      "Shared event & idea folders backed onto parity-protected Unraid array",
      "Nightly SQLite backups (30 daily + 12 monthly) with read-only container",
    ],
    metrics: [
      { label: "Sync", value: "Live ICS" },
      { label: "Backups", value: "30d + 12m" },
      { label: "App", value: "Installable PWA" },
    ],
    connectsTo: [],
    palette: {
      accent: "#FF4F1A",
      accentSoft: "rgba(255, 79, 26, 0.16)",
      surface: "#1C1411",
      ink: "#FFF4E0",
    },
  },
  {
    id: "az900-trainer",
    hotkey: "6",
    name: "AZ-900 Trainer",
    codename: "az900-trainer",
    tagline: "FSRS spaced-repetition Azure Fundamentals coach",
    summary:
      "Adaptive Microsoft Azure AZ-900 certification trainer pairing FSRS memory scheduling with Gemini-assisted explanations and domain mastery analytics inside a fast React/Vite PWA.",
    category: "learning",
    access: "pangolin",
    demoUrl: "https://az-trainer-demo.orkhyd.com",
    repoUrl: "https://github.com/Orkhyd/az-trainer",
    runtime: "Bun · Hono · React PWA",
    database: "bun:sqlite",
    stack: ["Bun", "Hono", "ts-fsrs", "Gemini AI", "React 19", "Tailwind v4"],
    highlights: [
      "Scientifically scheduled review queues powered by ts-fsrs v6",
      "Syllabus-mapped exam drills with targeted @google/genai explanations",
      "Shared TypeScript contracts between Hono API and Vite Tailwind PWA",
      "Hardened non-root Unraid container with live /api/health probe",
    ],
    metrics: [
      { label: "Memory", value: "FSRS v6" },
      { label: "AI Tutor", value: "Gemini API" },
      { label: "Stack", value: "Hono + React" },
    ],
    connectsTo: [],
    palette: {
      accent: "#38BDF8",
      accentSoft: "rgba(56, 189, 248, 0.16)",
      surface: "#071324",
      ink: "#E6F4FE",
    },
  },
  {
    id: "tone-coach",
    hotkey: "7",
    name: "Tone Coach",
    codename: "tone-coach",
    tagline: "Mandarin pitch-tracking & tone-pair studio",
    summary:
      "Local Mandarin Chinese tone studio pairing Praat/Parselmouth F0 pitch tracking, a 4×5 tone-pair mastery matrix with sandhi rules, native Edge TTS references, and a live Chao inkstone pitch scope.",
    category: "learning",
    access: "pangolin",
    demoUrl: "https://tone-coach-demo.orkhyd.com",
    repoUrl: "https://github.com/Orkhyd/tone-coach-demo",
    runtime: "Python 3.14 · FastAPI",
    database: "Disk TTS cache",
    stack: ["FastAPI", "Parselmouth", "NumPy", "SciPy", "Edge TTS", "SVG Chao"],
    highlights: [
      "Real-time ink ribbon plotting voice energy and pitch across a 5-level Chao staff",
      "4×5 Mandarin tone-pair drill matrix with automatic half-3rd and 3+3 sandhi cues",
      "Per-syllable scoring (great, close, off) against cached native TTS reference curves",
      "Hardened read-only Unraid container with voice-range calibration",
    ],
    metrics: [
      { label: "Pitch", value: "Praat F0" },
      { label: "Matrix", value: "4×5 pairs" },
      { label: "Audio", value: "Edge TTS" },
    ],
    connectsTo: [],
    palette: {
      accent: "#D64527",
      accentSoft: "rgba(214, 69, 39, 0.18)",
      surface: "#1B1B22",
      ink: "#ECE9E2",
    },
  },
  {
    id: "rdlc-studio",
    hotkey: "8",
    name: "RDLC Studio",
    codename: "rdlc-studio",
    tagline: "WYSIWYG designer for Business Central reports",
    summary:
      "Visual designer for Business Central and NAV RDLC layouts with a live PDF preview from the real ReportViewerCore engine, sample data built from the AL source, a VB expression editor, and an MCP server so AI agents can edit a layout and diff it against a target PDF.",
    category: "workbench",
    access: "pangolin",
    demoUrl: "https://rdlc-studio-demo.orkhyd.com",
    repoUrl: "https://github.com/Orkhyd/rdlc-studio",
    runtime: ".NET 8 · React",
    database: "RDLC files on disk",
    stack: ["React", ".NET 8", "ReportViewerCore", "PDFium", "MCP"],
    highlights: [
      "Lossless editor: untouched RDLC XML stays byte-identical after every edit",
      "Live ReportViewerCore PDF with click-to-select spots on the rendered page",
      "Sample data built from the AL report, its dataset filters or a BC import",
      "MCP server and VS Code extension let agents render, edit and diff a layout against a PDF",
    ],
    metrics: [
      { label: "Preview", value: "Live PDF" },
      { label: "Diff", value: "99% match" },
      { label: "Agents", value: "MCP server" },
    ],
    connectsTo: [],
    palette: {
      accent: "#0F6CBD",
      accentSoft: "rgba(15, 108, 189, 0.12)",
      surface: "#F3F4F6",
      ink: "#1D2129",
    },
  },
] as const;

export const PROJECT_CATEGORIES = [
  { id: "all", label: "All Systems" },
  { id: "cinema", label: "Cinema Stack" },
  { id: "music", label: "Music Lab" },
  { id: "home", label: "Household" },
  { id: "learning", label: "Study" },
  { id: "workbench", label: "Workbench" },
] as const;

export function getDemoStatusPayload(): StatusPayload {
  const checkedAt = new Date().toISOString();
  const latencies: Record<ProjectId, number> = {
    limblight: 18,
    "limb-rum": 11,
    "c-limb": 14,
    "records-recap": 9,
    familly: 16,
    "az900-trainer": 8,
    "tone-coach": 12,
    "rdlc-studio": 21,
  };
  const services = Object.fromEntries(
    TOWER_PROJECTS.map((project) => {
      const status: ServiceStatus = {
        id: project.id,
        state: "demo",
        latencyMs: latencies[project.id],
        httpStatus: 200,
        checkedAt,
        ...(project.demoUrl === undefined ? {} : { demoUrl: project.demoUrl }),
      };
      return [project.id, status];
    }),
  ) as Record<ProjectId, ServiceStatus>;

  return {
    mode: "demo",
    host: "tower",
    checkedAt,
    onlineCount: TOWER_PROJECTS.length,
    totalCount: TOWER_PROJECTS.length,
    services,
  };
}
