import { resolve } from "node:path";

interface Step {
  name: string;
  cmd: string[];
  cwd: string;
}

interface StepResult {
  step: Step;
  ok: boolean;
  output: string;
  ms: number;
}

const MAX_LINES = 40;
const root = resolve(import.meta.dir, "..");
const web = resolve(root, "web");
const args = new Set(Bun.argv.slice(2));
const quiet = args.has("--quiet");
const fast = args.has("--fast");
const full = args.has("--full");

const biome: Step = {
  name: "biome",
  cmd: ["bunx", "biome", "check", "--error-on-warnings", "."],
  cwd: root,
};
const tscRoot: Step = {
  name: "tsc",
  cmd: ["bunx", "tsc", "--noEmit", "-p", "tsconfig.json"],
  cwd: root,
};
const tscWeb: Step = {
  name: "tsc:web",
  cmd: ["bunx", "tsc", "--noEmit", "-p", "tsconfig.json"],
  cwd: web,
};
const tests: Step = { name: "test", cmd: ["bun", "test"], cwd: root };
const viteBuild: Step = { name: "vite:build", cmd: ["bunx", "vite", "build"], cwd: web };

const steps: Step[] = fast ? [biome, tests] : [biome, tscRoot, tscWeb, tests];
if (full) {
  steps.push(viteBuild);
}

function ensureContainerTools(): void {
  if (Bun.which("git") && Bun.which("bash")) {
    return;
  }
  if (!Bun.which("apk")) {
    return;
  }
  Bun.spawnSync(["apk", "add", "--no-cache", "--quiet", "git", "bash"], {
    stdout: "pipe",
    stderr: "pipe",
  });
}

async function run(step: Step): Promise<StepResult> {
  const started = performance.now();
  const proc = Bun.spawn(step.cmd, {
    cwd: step.cwd,
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
  });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return {
    step,
    ok: code === 0,
    output: `${stdout}${stderr}`.trim(),
    ms: Math.round(performance.now() - started),
  };
}

function clip(output: string): string {
  const lines = output.split("\n").filter((line) => line.trim().length > 0);
  if (lines.length <= MAX_LINES) {
    return lines.join("\n");
  }
  const head = lines.slice(0, MAX_LINES - 1);
  return [...head, `… ${lines.length - head.length} lignes de plus`].join("\n");
}

ensureContainerTools();
const results = await Promise.all(steps.map(run));
const failed = results.filter((r) => !r.ok);

if (!quiet) {
  for (const r of results) {
    console.log(`${r.ok ? "ok  " : "FAIL"} ${r.step.name} (${r.ms} ms)`);
  }
}

for (const r of failed) {
  console.error(`\n=== ${r.step.name} : échec ===`);
  console.error(clip(r.output));
}

process.exit(failed.length === 0 ? 0 : 1);
