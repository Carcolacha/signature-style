/**
 * Vite config for the Bento Box Showcase playground (1.5.0).
 *
 * The playground is a TRUE consumer of the published exports map: it
 * imports "@carcolacha/signature-style/css" and "@carcolacha/signature-style/react"
 * through package.json `exports`, exactly like a downstream app would.
 * Root is this directory, so `vite --config playground/vite.config.ts`
 * (run from the repo root) serves playground/index.html.
 */
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

/**
 * 4.2.1 SECURITY — THE CSP BASELINE (build-only).
 *
 * THE POLICY: default-src 'self' · script-src 'self' (the build emits
 * exactly one external module script — no inline script exists) ·
 * style-src 'self' + 'unsafe-inline' + fonts.googleapis.com · font-src
 * fonts.gstatic.com (the signature-style.css:2 Inter @import chain) ·
 * img-src 'self' data: (vite inlines small assets) · connect-src 'self'
 * (the playground makes ZERO runtime fetches — the MotionLab runs the
 * deterministic offline sample; the only fetch( in playground source is
 * the COPYABLE TEACHING STRING in motion-snippets.ts, never executed) ·
 * object-src 'none' · base-uri 'self' · frame-src 'none'.
 *
 * WHY 'unsafe-inline' stays in style-src (the one deliberate grant):
 * react's inline style ATTRIBUTES and the ThemeProvider's runtime
 * style.setProperty calls are CSSOM writes — CSP never gates those —
 * but the VULN-2 patch INJECTS a <style> element (the @layer statement,
 * the first head style tag) via textContent at runtime, and <style>
 * elements ARE gated by style-src. Dropping 'unsafe-inline' would break
 * the ThemeProvider's layer-order re-injection in the BUILT app.
 *
 * WHY BUILD-ONLY: vite dev (npm run playground) streams HMR inline
 * scripts/styles per module — a strict meta would break dev mode. The
 * meta is injected into index.html ONLY on `npm run playground:build`
 * (transformIndexHtml, apply: "build"); dev mode is the documented
 * exemption (a dev server is a trusted-code context by definition).
 */
const CSP_POLICY =
  "default-src 'self'; " +
  "script-src 'self'; " +
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
  "font-src 'self' https://fonts.gstatic.com; " +
  "img-src 'self' data:; " +
  "connect-src 'self'; " +
  "object-src 'none'; " +
  "base-uri 'self'; " +
  "frame-src 'none'";

const sigCspMeta = {
  name: "sig-csp-meta",
  apply: "build" as const,
  transformIndexHtml(html: string): string {
    // The guard looks for the META ITSELF (http-equiv), not the bare
    // phrase — index.html's CSP documentation comment mentions the
    // policy and must not fool the check into skipping the injection.
    const meta = `<meta http-equiv="Content-Security-Policy" content="${CSP_POLICY}" />`;
    return html.includes('http-equiv="Content-Security-Policy"')
      ? html
      : html.replace("<head>", `<head>\n    ${meta}`);
  },
};

export default defineConfig({
  root: fileURLToPath(new URL("./", import.meta.url)),
  base: "./",
  plugins: [react(), sigCspMeta],
  server: {
    port: 5173,
    strictPort: true,
    // 3.6.0 (ops): polling file watching — this repo lives on a WSL
    // /mnt/c mount where inotify events never fire, so the dev server
    // would serve stale modules after edits (HMR silently dead). Polling
    // restores hot reload on drvfs; harmless on native filesystems.
    watch: { usePolling: true, interval: 300 },
  },
});
