# Security Audit & Hardening Report (`v4.4.0`)

This document defines the threat model, the 7-point security verification rubric, dependency remediations, and code-level hardening applied across every surface in `D:\AI\projects\signature-style`.

---

## 1. Threat Model & Trust Boundaries

Even though `@carcolacha/signature-style` is primarily a client-side design system and studio suite, several surfaces cross untrusted boundaries:

| Surface | Untrusted Inputs / Exposure | Primary Risks |
|---|---|---|
| **Built SPAs (`playground/`, `studio-v5/`, `v2/`)** | Tampered `localStorage`, imported JSON workspace files, external resource links, XSS sinks | Prototype pollution (`__proto__`), arbitrary `javascript:`/`data:` links, DOM injection, inline script execution |
| **Exported Artifacts (`v2/src/engine/exporters.ts`)** | User-edited token names/values, flavor strings, downloaded filenames | HTML/script injection inside standalone HTML decks, filename path/character injection |
| **CLI Scaffolder (`bin/cli.mjs`)** | `--dir`, `--theme`, `--template` CLI flags, target `package.json` | Prototype-key lookup (`constructor`, `toString`), null-byte path tricks, malformed JSON crash |
| **Visual Cortex MCP (`packages/signature-mcp/`)** | Tool parameters (`url`, `selectors`, `sanctioned`, `viewports`, `path`) | SSRF to internal non-loopback hosts, arbitrary filesystem writes outside temp/CWD, browser OOM from huge viewports |
| **FastAPI Starter (`examples/fastapi-starter/`)** | HTTP headers (`Content-Length`), chunked POST bodies, CORS origins, Pydantic payloads, SQLite constraint errors | Unbounded chunked body memory exhaustion, permissive CORS credentials/headers, SQLite error string leakage |
| **Dependencies (`package-lock.json`, `packages/signature-mcp/package-lock.json`)** | Dev/build tooling & MCP SDK transitive packages | Dev server RCE/request leakage (`vite`, `esbuild`), parser DoS (`zod`), middleware bugs (`hono`) |

---

## 2. Seven-Point Security Rubric

Every surface (`v2/`, `studio-v5/`, `playground/`, `bin/`, `packages/signature-mcp/`, `examples/fastapi-starter/`) is audited against all seven checks:

1. **Zero Dependency Advisories**: `npm audit` (root) and `npm audit --prefix packages/signature-mcp` must report **0 vulnerabilities** across critical, high, moderate, and low severities.
2. **XSS & DOM Injection Prevention**: Zero `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval`, `new Function`, string `setTimeout`/`setInterval`, or `document.write` (enforced statically by `scripts/verify-style-guard.mjs` rules `sg-sec-01` and `sg-sec-02`). All interpolated values in exported HTML pass through `escapeHtml`.
3. **Content Security Policy & Security Headers**: Production Vite builds inject strict `<meta http-equiv="Content-Security-Policy">` tags; dev servers bind localhost-only (no `host: true` / `0.0.0.0`); FastAPI emits `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and scoped `/docs` CSP.
4. **Input Validation & Prototype-Pollution Defense**: All `JSON.parse` callers (`localStorage`, workspace imports, CLI reads) enforce size caps, type/enum validation, and recursive `hasUnsafeKeys` checks rejecting `__proto__`, `constructor`, and `prototype`.
5. **Path Traversal & Command Injection Defense**: File reads/writes validate against expected roots (`isWithinDir`, null-byte rejection, `Object.hasOwn` lookups, allowlisted filenames). Zero `shell: true` calls with user input.
6. **Backend & MCP Resource Limits**: Bounded payload sizes (including chunked streaming bodies), loopback-only default URL policy, strict CORS (`allow_credentials=False`, explicit headers), parameterized SQL, and masked database exception messages.
7. **Secret Hygiene**: Zero committed credentials, API keys, `.env` files, tokens, or private keys.

---

## 3. Dependency Vulnerability Remediations (`npm audit`)

### Root Package (`package.json` + `package-lock.json`)
- **Prior Findings**: `vite ^5.4.11` (locked `5.4.21`) and `@vitejs/plugin-react ^4.3.4` carried Critical/High/Moderate advisories (`GHSA-p4f5-76q4-ffq7` network-exposed dev server RCE, `esbuild <=0.24.2` `GHSA-67mh-4wv8-2f99` request leak, path traversal, and `launch-editor` advisories).
- **Remediation**: Upgraded `vite` to `^7.3.2` and `@vitejs/plugin-react` to `^5.1.4` (retaining Rollup bundling so `dist/wc/signature-wc.es.js` remains deterministic and `@tailwindcss/vite@4.3.5` stays compatible), updated `allowScripts` for the resolved `esbuild@0.28.2`, and regenerated `package-lock.json`.
- **Result**: `npm audit` reports **0 vulnerabilities**.

### Visual Cortex MCP (`packages/signature-mcp/package.json` + `package-lock.json`)
- **Prior Findings**: `zod ^3.25.0` carried a High severity memory exhaustion advisory (`GHSA-mrhx-c7xc-m3w5`, `<4.6.6`), and `hono 4.13.18` carried a Low severity advisory (`GHSA-fchq-xxfc-3c5m`, `<4.13.26`).
- **Remediation**: Upgraded `zod` to `^4.6.7` (supported by `@modelcontextprotocol/sdk@^1.32.2`) and updated `hono` to `>=4.13.26` (`4.13.28` in lockfile), then rebuilt with `tsc` to confirm `zod` v4 schema compatibility.
- **Result**: `npm audit --prefix packages/signature-mcp` reports **0 vulnerabilities**.

---

## 4. Code-Level Hardening by Surface

### 1. Signature Style v2 (`v2/`)
- **CSP Meta Injection (`v2/vite.config.ts`)**: `sigV2CspMeta` (`apply: "build"`) injects:
  ```text
  default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-src 'none'
  ```
- **Standalone Exported Deck CSP (`v2/src/engine/exporters.ts`)**: `exportStandaloneDeckHtml` escapes all interpolated tokens/labels with `escapeHtml` and injects a conservative CSP:
  ```text
  default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none';
  ```
  *Why `'unsafe-inline'` here*: A self-contained single-file HTML presentation runs its own inline `<style>` and navigation `<script>`. Locking `default-src 'none'`, `connect-src 'none'`, `object-src 'none'`, and `form-action 'none'` prevents external network exfiltration or active embedding while keeping offline slide navigation functional.
- **Persistence & Download Safety (`v2/src/engine/tokens.ts`, `exporters.ts`, `DiagramsDecksView.tsx`)**:
  - `loadPersistedState` enforces `raw.length <= 65536`, runs recursive `hasUnsafeKeys(parsed)`, validates every enum axis (`flavor`, `radius`, `density`, `font`, `motionMode`, `motionScale`), and checks `Object.hasOwn` on `FLAVORS` and `overrides` (validating 6-digit hex values).
  - `triggerTextDownload` and `exportSvg` sanitize filenames (`/[^a-zA-Z0-9._-]/g`).

### 2. Studio v5 (`studio-v5/`)
- **Workspace Storage & Import Caps (`studio-v5/src/data/workspace.ts`)**:
  - `readStored` enforces a `2 MiB` byte cap (`MAX_STORED_BYTES`), runs `hasUnsafeKeys(parsed)`, and validates every persisted key (`graph`, `links`, `positions`, `timeline`, `layout`) with schema guards (`isSnapshotGraphNode`, `isSnapshotLink`, `isSnapshotLegacyLink`, `isSnapshotTimelineItem`, `isRecord`, `MAX_SNAPSHOT_ITEMS`).
  - `importSnapshot` checks `file.size <= 2 * 1024 * 1024` before reading `file.text()`, and runs `sanitizeWorkspaceSnapshot` from `shared/schema.ts`.
- **Safe Link Guard (`safeHref`)**: `CodexConsoleView.tsx`, `EcosystemHubView.tsx`, and `KnowledgeSuiteView.tsx` pass dynamic URLs through `safeHref()` (permitting `http:`, `https:`, and single-leading-`/` relative paths; rejecting `javascript:`/`data:` with `"#"`) and pair external links with `rel="noopener noreferrer"`.
- **Build CSP (`studio-v5/vite.config.ts`)**: `sigCspMeta` injects strict `default-src 'self'; script-src 'self'; object-src 'none'; frame-src 'none'` on production builds.

### 3. Playground (`playground/`)
- **Legacy & Merged Prefs Validation (`playground/use-sig-theme.ts`)**: `legacyPrefsSeed` validates both `sig.workspace.v3.prefs` and legacy `THEME_STORAGE_KEY` / `RADIUS_STORAGE_KEY` strictly against `THEME_NAMES`, `RADIUS_NAMES`, and `LAYOUT_NAMES` with `hasUnsafeKeys`.
- **Repository Read Guard (`playground/workspace-repository.ts`)**: `isPrefsRecord` checks `hasUnsafeKeys`, `isRecord`, and exact string membership in `PREF_THEMES`, `PREF_RADII`, and `PREF_LAYOUTS`.
- **Unconditional Pollution Check (`playground/persistence.ts`)**: `usePersistentState` runs `hasUnsafeKeys(parsed)` unconditionally on `localStorage` hydration even when a caller omits a custom `validate` callback.

### 4. CLI Scaffolder (`bin/cli.mjs`)
- **Flag & Path Validation**: Rejects null bytes (`\0`) and empty `--dir` arguments in `parseArgv` / `runInit`.
- **Prototype-Safe Lookups**: Replaces `in` operator lookups with `Object.hasOwn(PAGE_TEMPLATES, opts.template)` and `Object.hasOwn(THEMES, opts.theme)` so prototype properties (`constructor`, `toString`) can never resolve as valid templates or themes.
- **Safe `package.json` Inspection**: `hasDependency` guards JSON parsing with `try/catch` and `hasUnsafeKeys`.

### 5. Visual Cortex MCP (`packages/signature-mcp/src/server.ts`)
- **Loopback URL Policy (`assertSafeTargetUrl`)**: Restricts protocol to `http:`/`https:` and restricts hosts to `localhost`, `127.0.0.1`, `::1`, `[::1]` unless `SIGNATURE_MCP_ALLOW_REMOTE=1` is explicitly set.
- **Bounded Output Directories (`assertSafeOutputDir`, `persistPng`)**: Rejects screenshot paths outside `os.tmpdir()` or `process.cwd()`, bounds `urlSlug` to 80 characters, and sanitizes `basename(outPath)` before fallback writes.
- **Tightened Zod v4 Bounds**:
  - `url`: `z.string().url().max(2048)`
  - `selectors` / `sanctioned`: `z.array(z.string().min(1).max(512)).max(100)`
  - `minRatio`: `z.number().min(1).max(21)`
  - `viewports`: `z.array(z.tuple([z.number().int().min(100).max(7680), z.number().int().min(100).max(4320)])).min(1).max(12)`
  - `path`: `z.string().min(1).max(512)`

### 6. FastAPI Starter (`examples/fastapi-starter/main.py`, `models.py`)
- **Strict CORS**: `allow_origins=["http://localhost:5173"]`, `allow_credentials=False`, `allow_methods=["GET", "POST"]`, `allow_headers=["Content-Type", "Accept"]`.
- **Chunked & Content-Length 1 MiB Limit (`RequestSizeLimitMiddleware`)**: Rejects invalid/oversized `Content-Length` headers AND wraps ASGI `receive` to count streamed `http.request` body chunks incrementally, returning `413` with baseline security headers before buffering more than `1 MiB` (`1,048,576` bytes) in memory.
- **SQLite Error Masking**: `create_matchup` catches constraint exceptions and returns a fixed domain validation message instead of leaking raw SQLite `str(error)` internals.
- **Pydantic Field Bounds (`models.py`)**: All string fields (`id`, `title`, `name`, `label`, `note`, `memo`, `description`, `stakes`, `front`, `back`) and `tags` lists (`max_length=50`) carry explicit length limits to prevent in-memory SQLite exhaustion.

---

## 5. Verification Checklist

Run the following commands to confirm the security posture after any change:

```powershell
npm audit
npm audit --prefix packages/signature-mcp
npm run verify:style        # confirms zero sg-sec-01/02 HTML/eval sinks
npm run verify:standalone   # confirms working-tree purity
npm run verify:examples     # confirms FastAPI starter compiles cleanly
```
