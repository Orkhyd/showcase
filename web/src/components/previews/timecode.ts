export function clock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((part) => String(part).padStart(2, "0")).join(":");
}

export function frames(frame: number, fps: number, offsetSeconds: number): string {
  const whole = Math.floor(frame / fps) + offsetSeconds;
  const ff = String(frame % fps).padStart(2, "0");
  return `${clock(whole)}:${ff}`;
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
