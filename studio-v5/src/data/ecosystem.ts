import type { SigTokenName } from "@carcolacha/signature-style/react";

export type EcosystemCategory =
  | "UI & Icons"
  | "Data & Public APIs"
  | "Backend & Auth"
  | "Motion & 3D"
  | "Deployment & Edge"
  | "Testing & Audits"
  | "AI & Agents"
  | "Fonts & Media";

export type EcosystemTier = "Free Tier" | "Open Source" | "Self-Hostable";

export interface EcosystemItem {
  id: string;
  name: string;
  category: EcosystemCategory;
  tier: EcosystemTier;
  token: SigTokenName;
  summary: string;
  installCmd: string;
  npmPkg?: string;
  docsUrl: string;
  signaturePairing: string;
  aiRule: string;
  starterSnippet: string;
}

export const ECOSYSTEM_CATEGORIES: ReadonlyArray<EcosystemCategory> = [
  "UI & Icons",
  "Data & Public APIs",
  "Backend & Auth",
  "Motion & 3D",
  "Deployment & Edge",
  "Testing & Audits",
  "AI & Agents",
  "Fonts & Media",
];

export const ECOSYSTEM_ITEMS: ReadonlyArray<EcosystemItem> = [
  // UI & Icons
  {
    id: "lucide-react",
    name: "Lucide React",
    category: "UI & Icons",
    tier: "Open Source",
    token: "--sig-cyan",
    summary: "Tree-shakeable SVG icon set used natively by Signature Style buttons, tiles, and timelines.",
    installCmd: "npm i lucide-react",
    npmPkg: "lucide-react",
    docsUrl: "https://lucide.dev/guide/packages/lucide-react",
    signaturePairing: "Pass Lucide icon names to <Icon name=\"...\" /> or Button leftIcon/rightIcon; tint content icons with var(--sig-*).",
    aiRule: "Verify every Lucide icon name against lucide-react before rendering; avoid decorative sparkle or wand icons.",
    starterSnippet: `import { Icon } from "@carcolacha/signature-style/react";\n\n<Icon name="Compass" size={18} />`,
  },
  {
    id: "radix-ui",
    name: "Radix UI Primitives",
    category: "UI & Icons",
    tier: "Open Source",
    token: "--sig-lavender",
    summary: "Unstyled, WAI-ARIA compliant headless primitives (Popover, Tooltip, DropdownMenu) for complex overlays.",
    installCmd: "npm i @radix-ui/react-popover @radix-ui/react-tooltip",
    npmPkg: "@radix-ui/react-popover",
    docsUrl: "https://www.radix-ui.com/primitives",
    signaturePairing: "Style Radix Content slots with var(--bg-surface), 1px hairline border, var(--radius-card), and var(--z-modal).",
    aiRule: "Style headless Radix primitives exclusively with --bg-*, --text-*, and 1px hairlines (zero box-shadow).",
    starterSnippet: `// Pair Radix Popover.Content with Signature tokens:\n// background: var(--bg-surface); border: 1px solid color-mix(in srgb, var(--text-muted) 20%, transparent); z-index: var(--z-modal);`,
  },
  {
    id: "tanstack-table",
    name: "TanStack Table",
    category: "UI & Icons",
    tier: "Open Source",
    token: "--sig-sky",
    summary: "Headless sorting, filtering, and pagination engine when datasets outgrow Signature DataTable.",
    installCmd: "npm i @tanstack/react-table",
    npmPkg: "@tanstack/react-table",
    docsUrl: "https://tanstack.com/table/latest",
    signaturePairing: "Render TanStack column definitions inside .sig-data-table markup with tabular-nums right alignment.",
    aiRule: "Use tabular-nums and align: right on numeric TanStack Table columns, wrapped in a horizontal scroll container.",
    starterSnippet: `import { useReactTable, getCoreRowModel } from "@tanstack/react-table";\n// Render rows inside <table className="sig-data-table">...</table>`,
  },

  // Data & Public APIs
  {
    id: "tanstack-query",
    name: "TanStack Query",
    category: "Data & Public APIs",
    tier: "Open Source",
    token: "--sig-tangerine",
    summary: "Async server-state cache with background refetching, retries, and optimistic UI updates.",
    installCmd: "npm i @tanstack/react-query",
    npmPkg: "@tanstack/react-query",
    docsUrl: "https://tanstack.com/query/latest",
    signaturePairing: "Render <SkeletonCard /> or <SkeletonTableRow /> inside fixed-height slots while query.isLoading is true.",
    aiRule: "Pair TanStack Query loading states with <SkeletonCard /> inside fixed-height containers to prevent layout shift.",
    starterSnippet: `const { data, isLoading } = useQuery({ queryKey: ["metrics"], queryFn: loadMetrics });\nif (isLoading) return <SkeletonCard />;`,
  },
  {
    id: "zod",
    name: "Zod",
    category: "Data & Public APIs",
    tier: "Open Source",
    token: "--sig-cobalt",
    summary: "TypeScript-first schema validation for API responses, JSON imports, and FormField validation.",
    installCmd: "npm i zod",
    npmPkg: "zod",
    docsUrl: "https://zod.dev",
    signaturePairing: "Pipe Zod safeParse field errors directly into <FormField error={...}> for peach-accented validation.",
    aiRule: "Validate all external JSON payloads and URL inputs with Zod schemas before passing data to Signature components.",
    starterSnippet: `import { z } from "zod";\nconst MemberSchema = z.object({ name: z.string().min(2), allocation: z.number().min(0) });`,
  },
  {
    id: "open-meteo",
    name: "Open-Meteo Weather API",
    category: "Data & Public APIs",
    tier: "Free Tier",
    token: "--sig-azure",
    summary: "Zero-key public weather and telemetry REST API ideal for testing live Sparkline, AreaChart, and StatCard feeds.",
    installCmd: "# No package needed — HTTPS JSON endpoint",
    docsUrl: "https://open-meteo.com/en/docs",
    signaturePairing: "Map hourly temperature arrays into <AreaChart points={...} colorToken=\"--sig-sky\" /> with deterministic fallback data.",
    aiRule: "Always pair Open-Meteo responses with deterministic local fallback arrays so UI renders cleanly offline.",
    starterSnippet: `// Endpoint: https://api.open-meteo.com/v1/forecast?latitude=37.77&longitude=-122.41&hourly=temperature_2m`,
  },

  // Backend & Auth
  {
    id: "supabase",
    name: "Supabase",
    category: "Backend & Auth",
    tier: "Free Tier",
    token: "--sig-mint",
    summary: "Postgres database, authentication, storage, and realtime subscriptions with a generous free tier.",
    installCmd: "npm i @supabase/supabase-js",
    npmPkg: "@supabase/supabase-js",
    docsUrl: "https://supabase.com/docs",
    signaturePairing: "Feed Supabase Postgres rows into <DataTable> and use <PasswordInput> + <FormField> for auth forms.",
    aiRule: "Never expose service_role keys in client code; use Supabase anon keys with Postgres Row Level Security.",
    starterSnippet: `import { createClient } from "@supabase/supabase-js";\nexport const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);`,
  },
  {
    id: "neon-postgres",
    name: "Neon Serverless Postgres",
    category: "Backend & Auth",
    tier: "Free Tier",
    token: "--sig-green",
    summary: "Serverless Postgres with instant database branching for preview environments and edge functions.",
    installCmd: "npm i @neondatabase/serverless",
    npmPkg: "@neondatabase/serverless",
    docsUrl: "https://neon.tech/docs",
    signaturePairing: "Run Neon SQL queries in edge handlers and stream typed aggregates into <StatCard> sparklines.",
    aiRule: "Execute @neondatabase/serverless queries only on the server or edge worker, never in browser bundles.",
    starterSnippet: `import { neon } from "@neondatabase/serverless";\nconst sql = neon(process.env.DATABASE_URL!);`,
  },
  {
    id: "better-auth",
    name: "Better Auth",
    category: "Backend & Auth",
    tier: "Open Source",
    token: "--sig-orchid",
    summary: "Framework-agnostic TypeScript authentication with sessions, OAuth, and organization roles.",
    installCmd: "npm i better-auth",
    npmPkg: "better-auth",
    docsUrl: "https://www.better-auth.com/docs",
    signaturePairing: "Render Better Auth login flows using Signature <SurfaceCard>, <PasswordInput>, and <ToastProvider>.",
    aiRule: "Route auth state errors through <FormField error={...}> and <useToast> for consistent feedback.",
    starterSnippet: `import { betterAuth } from "better-auth";\nexport const auth = betterAuth({ database: ... });`,
  },

  // Motion & 3D
  {
    id: "motion",
    name: "Motion (Framer Motion)",
    category: "Motion & 3D",
    tier: "Open Source",
    token: "--sig-cyan",
    summary: "Declarative React spring physics and AnimatePresence exit choreography for UI overlays.",
    installCmd: "npm i motion",
    npmPkg: "motion",
    docsUrl: "https://motion.dev/docs/react-quick-start",
    signaturePairing: "Use motion/react for opacity and scale springs only; keep one animation engine per file.",
    aiRule: "Animate only transform, opacity, and clip-path with motion/react and respect reduced-motion preferences.",
    starterSnippet: `import { motion } from "motion/react";\n<motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} />`,
  },
  {
    id: "animejs",
    name: "Anime.js v4",
    category: "Motion & 3D",
    tier: "Open Source",
    token: "--sig-pink-bright",
    summary: "Lightweight SVG strokeDashoffset and timeline choreography engine.",
    installCmd: "npm i animejs",
    npmPkg: "animejs",
    docsUrl: "https://animejs.com/documentation/",
    signaturePairing: "Use Anime.js svg.createDrawable for SVG path draw-on sweeps without importing motion/react in the same file.",
    aiRule: "Keep Anime.js in its own dedicated module (never mix animejs and motion/react imports in one file).",
    starterSnippet: `import { animate, svg } from "animejs";\nanimate(svg.createDrawable(pathEl), { draw: "0 1", duration: 420, ease: "outCubic" });`,
  },
  {
    id: "react-three-fiber",
    name: "React Three Fiber",
    category: "Motion & 3D",
    tier: "Open Source",
    token: "--sig-violet-glow",
    summary: "Declarative Three.js renderer for interactive 3D hero stages and spatial product previews.",
    installCmd: "npm i three @react-three/fiber @react-three/drei",
    npmPkg: "@react-three/fiber",
    docsUrl: "https://r3f.docs.pmnd.rs/",
    signaturePairing: "Mount <Canvas> inside a 1px hairline <SurfaceCard> and tint scene materials from resolved --sig-* CSS vars.",
    aiRule: "Pause R3F frameloop or switch to static camera framing when reduced motion is active.",
    starterSnippet: `import { Canvas } from "@react-three/fiber";\n<Canvas dpr={[1, 2]}><ambientLight intensity={0.6} /></Canvas>`,
  },

  // Deployment & Edge
  {
    id: "cloudflare-workers",
    name: "Cloudflare Workers",
    category: "Deployment & Edge",
    tier: "Free Tier",
    token: "--sig-peach",
    summary: "Global edge compute and static asset hosting with KV, D1 SQLite, and zero cold starts.",
    installCmd: "npm i -D wrangler",
    npmPkg: "wrangler",
    docsUrl: "https://developers.cloudflare.com/workers/",
    signaturePairing: "Serve Vite builds plus /AGENTS.md and /llms.txt directly from Cloudflare static assets with cache headers.",
    aiRule: "Ensure /AGENTS.md and /llms.txt remain publicly readable static assets when deploying to Cloudflare.",
    starterSnippet: `// wrangler.jsonc: { "name": "signature-app", "assets": { "directory": "./dist" } }`,
  },
  {
    id: "vercel",
    name: "Vercel",
    category: "Deployment & Edge",
    tier: "Free Tier",
    token: "--sig-sky",
    summary: "Zero-config preview deployments, Edge Middleware, and analytics for Vite and React apps.",
    installCmd: "npm i -D vercel",
    npmPkg: "vercel",
    docsUrl: "https://vercel.com/docs",
    signaturePairing: "Preserve the build-time CSP header or meta tag when deploying Signature Style Vite bundles.",
    aiRule: "Set strict Content-Security-Policy headers in vercel.json matching Signature Style's font and style rules.",
    starterSnippet: `// vercel.json: { "buildCommand": "npm run studio:v5:build", "outputDirectory": "studio-v5/dist" }`,
  },
  {
    id: "netlify",
    name: "Netlify",
    category: "Deployment & Edge",
    tier: "Free Tier",
    token: "--sig-mint",
    summary: "Static hosting with edge functions, form handling, and branch deploy previews.",
    installCmd: "npm i -D netlify-cli",
    npmPkg: "netlify-cli",
    docsUrl: "https://docs.netlify.com/",
    signaturePairing: "Deploy studio-v5/dist with _headers enforcing CSP and CORS for /llms.txt discovery.",
    aiRule: "Configure Netlify redirects cleanly so hash routes and /AGENTS.md resolve without 404s.",
    starterSnippet: `// netlify.toml: [build]\ncommand = "npm run studio:v5:build"\npublish = "studio-v5/dist"`,
  },

  // Testing & Audits
  {
    id: "signature-mcp",
    name: "Signature MCP (Visual Cortex)",
    category: "Testing & Audits",
    tier: "Open Source",
    token: "--sig-cyan",
    summary: "Built-in MCP server that audits WCAG contrast, e1 shadows, GPU motion, and viewport matrices.",
    installCmd: "npm --prefix packages/signature-mcp run build",
    docsUrl: "https://modelcontextprotocol.io",
    signaturePairing: "Run audit_contrast, audit_e1_shadows, and audit_motion against your dev server before shipping.",
    aiRule: "After UI edits, run signature-mcp audit_contrast, audit_e1_shadows, and audit_motion and fix any violations.",
    starterSnippet: `// mcp_config.json: { "command": "node", "args": ["packages/signature-mcp/dist/server.js"] }`,
  },
  {
    id: "playwright",
    name: "Playwright",
    category: "Testing & Audits",
    tier: "Open Source",
    token: "--sig-green",
    summary: "Cross-browser E2E testing for responsive overflow checks, keyboard navigation, and live state.",
    installCmd: "npm i -D playwright",
    npmPkg: "playwright",
    docsUrl: "https://playwright.dev/docs/intro",
    signaturePairing: "Verify zero horizontal overflow at 375px and 1440px and assert zero console/page errors.",
    aiRule: "Include both desktop (1440x900) and mobile (375x812) overflow assertions in Playwright verification scripts.",
    starterSnippet: `const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);`,
  },
  {
    id: "axe-core",
    name: "Axe-Core",
    category: "Testing & Audits",
    tier: "Open Source",
    token: "--sig-yellow",
    summary: "Automated WCAG 2.1 accessibility rule engine for verifying focus order, contrast, and ARIA labels.",
    installCmd: "npm i -D axe-core",
    npmPkg: "axe-core",
    docsUrl: "https://github.com/dequelabs/axe-core",
    signaturePairing: "Validate Mocha, OLED, and Daylight themes plus interactive modals against serious/critical axe rules.",
    aiRule: "Never disable axe-core color-contrast or aria-progressbar-name checks; fix the underlying tokens or labels.",
    starterSnippet: `import axe from "axe-core";\nconst results = await axe.run(document);`,
  },

  // AI & Agents
  {
    id: "mcp-sdk",
    name: "Model Context Protocol (MCP)",
    category: "AI & Agents",
    tier: "Open Source",
    token: "--sig-orchid",
    summary: "Open standard connecting AI coding agents to live design tools, tokens, and verification audits.",
    installCmd: "npm i @modelcontextprotocol/sdk",
    npmPkg: "@modelcontextprotocol/sdk",
    docsUrl: "https://modelcontextprotocol.io/introduction",
    signaturePairing: "Expose design tokens and AGENTS.md via MCP Resources alongside browser audit tools.",
    aiRule: "Query signature://tokens and signature://agents-md MCP resources before generating new components.",
    starterSnippet: `server.registerResource("tokens", "signature://tokens", { mimeType: "application/json" }, async (uri) => ...);`,
  },
  {
    id: "llms-txt",
    name: "llms.txt & AGENTS.md",
    category: "AI & Agents",
    tier: "Open Source",
    token: "--sig-mint",
    summary: "Standardized markdown entrypoints so any LLM or coding agent reads your design system without guessing.",
    installCmd: "npm run studio:v5:context",
    docsUrl: "https://llmstxt.org/",
    signaturePairing: "Generated directly from tokens.json, SNIPPETS, and ecosystem.ts so docs and code never drift.",
    aiRule: "Regenerate /AGENTS.md and /llms.txt whenever tokens or curated ecosystem picks change.",
    starterSnippet: `// Served at /AGENTS.md, /llms.txt, /llms-full.txt, and /ecosystem.json`,
  },
  {
    id: "vercel-ai-sdk",
    name: "Vercel AI SDK",
    category: "AI & Agents",
    tier: "Open Source",
    token: "--sig-cobalt",
    summary: "Unified TypeScript toolkit for streaming text, structured JSON objects, and tool-calling UIs.",
    installCmd: "npm i ai",
    npmPkg: "ai",
    docsUrl: "https://sdk.vercel.ai/docs",
    signaturePairing: "Stream structured responses into <SurfaceCard>, <Callout>, and <AnimatedNumber> components.",
    aiRule: "Validate AI SDK generateObject outputs with Zod schemas matching Signature component props.",
    starterSnippet: `import { generateText } from "ai";\n// Pair streamed UI state with <SkeletonLine /> and <Callout />`,
  },

  // Fonts & Media
  {
    id: "fontsource",
    name: "Fontsource (Inter + Mono)",
    category: "Fonts & Media",
    tier: "Open Source",
    token: "--sig-lavender",
    summary: "Self-hosted open-source variable fonts eliminating external Google Fonts latency and CSP exceptions.",
    installCmd: "npm i @fontsource-variable/inter @fontsource/jetbrains-mono",
    npmPkg: "@fontsource-variable/inter",
    docsUrl: "https://fontsource.org/",
    signaturePairing: "Import once in main.tsx so --font-sans renders Inter locally even offline.",
    aiRule: "Prefer @fontsource-variable/inter for zero-network font loading when building offline-capable apps.",
    starterSnippet: `import "@fontsource-variable/inter";\nimport "@fontsource/jetbrains-mono";`,
  },
  {
    id: "sharp",
    name: "Sharp",
    category: "Fonts & Media",
    tier: "Open Source",
    token: "--sig-rose-glow",
    summary: "High-speed Node.js image processor for resizing avatars, generating WebP/AVIF assets, and thumbnails.",
    installCmd: "npm i -D sharp",
    npmPkg: "sharp",
    docsUrl: "https://sharp.pixelplumbing.com/",
    signaturePairing: "Pre-generate 16:9 WebP visuals for <ContentCard> and square crops for <Avatar>.",
    aiRule: "Resize and convert static media assets to WebP/AVIF at build time via Sharp.",
    starterSnippet: `import sharp from "sharp";\nawait sharp("hero.png").resize(1280, 720).webp({ quality: 82 }).toFile("hero.webp");`,
  },
  {
    id: "svgo",
    name: "SVGO",
    category: "Fonts & Media",
    tier: "Open Source",
    token: "--sig-citron",
    summary: "SVG optimizer that strips bloat and preserves viewBox scaling for crisp vector illustrations.",
    installCmd: "npm i -D svgo",
    npmPkg: "svgo",
    docsUrl: "https://svgo.dev/",
    signaturePairing: "Optimize custom SVG marks and wire stroke colors to var(--sig-*) or currentColor.",
    aiRule: "Preserve viewBox and replace hardcoded SVG hex fills with currentColor or var(--sig-*).",
    starterSnippet: `// Replace hardcoded fill/stroke with currentColor so theme swaps re-ink SVG assets automatically`,
  },
];

export function buildCombinedInstallCmd(selected: ReadonlyArray<EcosystemItem>): string {
  const pkgs = new Set<string>(["@carcolacha/signature-style"]);
  for (const item of selected) {
    if (item.npmPkg !== undefined && item.npmPkg !== "") {
      pkgs.add(item.npmPkg);
    }
  }
  return `npm i ${[...pkgs].join(" ")}`;
}

export function buildStackAgentsBlock(selected: ReadonlyArray<EcosystemItem>): string {
  const lines: string[] = [
    "# Project Stack Rules (Signature Style + Curated Ecosystem)",
    "",
    "## Core Design System Contract",
    "- Package: `@carcolacha/signature-style` (wrap root in `<ThemeProvider>` and `<ToastProvider>`).",
    "- Zero hex literals and zero `box-shadow` in stylesheets; use `var(--bg-*)`, `var(--text-*)`, `var(--color-cake-*)`, and `var(--sig-*)`.",
    "- Rule of Engagement: `--sig-*` tokens are for content only (badges, charts, nodes); Flamingo & Teal drive structural UI.",
    "- Motion: animate only `transform`, `opacity`, and `clip-path`, with `prefers-reduced-motion` stand-downs.",
    "",
  ];
  if (selected.length > 0) {
    lines.push("## Selected Stack & Agent Rules");
    for (const item of selected) {
      lines.push(`- **${item.name}** (${item.category}): ${item.aiRule}`);
    }
    lines.push("");
  }
  lines.push("## Install");
  lines.push("```bash");
  lines.push(buildCombinedInstallCmd(selected));
  lines.push("```");
  return lines.join("\n");
}
