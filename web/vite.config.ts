import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { type Plugin, defineConfig, loadEnv } from "vite";

const DEMO_CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "connect-src 'self'",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

function demoCsp(): Plugin {
  return {
    name: "demo-csp",
    transformIndexHtml(html) {
      const meta = `<meta http-equiv="Content-Security-Policy" content="${DEMO_CSP}" />`;
      return html.replace("<head>", `<head>\n    ${meta}`);
    },
  };
}

export default defineConfig(({ mode }) => {
  const demo = process.env.VITE_DEMO_MODE === "true";
  const fileEnv = loadEnv(mode, resolve(import.meta.dirname, ".."), "PORT");
  const port = process.env.PORT ?? fileEnv.PORT ?? "8080";
  return {
    base: demo ? (process.env.DEMO_BASE ?? "/") : "/",
    plugins: [react(), tailwindcss(), ...(demo ? [demoCsp()] : [])],
    server: {
      port: 5173,
      proxy: {
        "/api": `http://127.0.0.1:${port}`,
      },
    },
    build: {
      assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined),
      outDir: demo ? "dist-demo" : "dist",
      emptyOutDir: true,
    },
  };
});
