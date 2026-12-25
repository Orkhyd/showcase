export type ProjectId =
  | "limblight"
  | "limb-rum"
  | "c-limb"
  | "records-recap"
  | "familly"
  | "az900-trainer"
  | "tone-coach"
  | "rdlc-studio"
  | "paragraffe"
  | "corpore"
  | "noodle"
  | "rubric";

export type ProjectCategory = "cinema" | "music" | "home" | "learning" | "workbench";

export type AccessTier = "pangolin" | "tailscale" | "lan";

export type ServiceState = "online" | "degraded" | "offline" | "demo";

export interface ProjectConnection {
  target: ProjectId;
  relation: string;
}

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: ProjectId;
  hotkey?: string;
  name: string;
  codename: string;
  tagline: string;
  summary: string;
  category: ProjectCategory;
  access: AccessTier;
  demoUrl?: string;
  repoUrl?: string;
  runtime: string;
  database: string;
  stack: readonly string[];
  highlights: readonly string[];
  metrics: readonly ProjectMetric[];
  connectsTo: readonly ProjectConnection[];
  palette: {
    accent: string;
    accentSoft: string;
    surface: string;
    ink: string;
    flood: string;
    onFlood: string;
  };
}

export interface ServiceStatus {
  id: ProjectId;
  state: ServiceState;
  latencyMs: number | null;
  httpStatus: number | null;
  checkedAt: string;
  liveUrl?: string;
  lanUrl?: string;
  demoUrl?: string;
}

export interface StatusPayload {
  mode: "live" | "demo";
  host: string;
  checkedAt: string;
  onlineCount: number;
  totalCount: number;
  services: Record<ProjectId, ServiceStatus>;
}
