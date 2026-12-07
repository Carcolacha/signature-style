import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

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
    port: 5174,
    strictPort: true,
    watch: { usePolling: true, interval: 300 },
    fs: { allow: [".."] },
  },
});
