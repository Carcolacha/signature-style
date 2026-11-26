/**
 * shared/schema — THE DATA ARCHITECTURE BLUEPRINT (3.0.0 "16-Color
 * Chromatic System, Obsidian Graph, 3×3 Carousel, Symmetrical Forms &
 * 60fps").
 *
 * Zero-dependency TypeScript DTO interfaces shared by the playground
 * frontend AND the future FastAPI backend. This file is the 1:1 mirror
 * of the Pydantic v2 models in docs/SCHEMA_V3.md — change one, change
 * both (the docs carry the DDL + the API contract table).
 *
 * WHY integer cents for money (the Money-in-Cents rule): floats drift
 * (`0.1 + 0.2 !== 0.3`) and a the budget ledger sums REAL allocations
 * — a cent lost to float rounding in a sum is a wrong total nobody can
 * reconcile. Integer cents (12000 = $120.00) make every amount an
 * exact INTEGER in JS, SQLite (INTEGER) and PostgreSQL (BIGINT); all
 * arithmetic (sums, splits, percent buckets) stays in the integer
 * domain; the "$" formatting happens ONCE at the display boundary
 * (`amountCents / 100`). The frontend's in-memory `allocation` field
 * (playground/App.tsx `Member`) stays in whole dollars for the demo's
 * ergonomics; the PERSISTED wire format is cents.
 *
 * EVERY field below traces to a real frontend usage — the citation is
 * in the per-field docs and consolidated in docs/SCHEMA_V3.md.
 */

/* ==========================================================================
   CORE ENTITIES
   ========================================================================== */

/**
 * The account holder. The playground is single-user (the owner), but a
 * backend needs the actor for auth + ownership FKs.
 * Traces to: the GlobalNav session context (react/nav.tsx renders the
 * signed-in chrome) and every owner-scoped entity below.
 */
export interface User {
  id: string;
  /** Display name — renders as the Avatar initials source. */
  name: string;
  email: string;
  /** ISO 8601 instant. */
  createdAt: string;
}

/**
 * One planned event (a workstream milestone). Traces to:
 *   - `mockEvents` / `TimelineEvent` (playground/App.tsx: id, month, title,
 *     time, colorToken, iconName, description?) — the owner's real
 *     source-data contract;
 *   - `SEED_TIMELINE` month buckets (playground/App.tsx) — the
 *     TimelineManager groups by the month string.
 * `month` is the human bucket ("December 2026") the timeline renders;
 * `date` is the machine ISO date the backend sorts by.
 */
export interface Event {
  id: string;
  /** The owner (User.id) — every event belongs to exactly one user. */
  ownerId: string;
  title: string;
  /** The timeline's group bucket, verbatim from the UI ("December 2026"). */
  month: string;
  /** ISO 8601 date (the sortable truth behind `month`). */
  date: string;
  /** "18:00" — the EventModal About row (react/timeline.tsx renders it). */
  time?: string;
  /**
   * The event's theme token — a `--sig-*` content token (Rule of
   * Engagement). Traces to `MockEvent.colorToken` → `TimelineEvent.category`
   * (playground/App.tsx CATEGORY_LABELS).
   */
  colorToken: string;
  /** A lucide icon key ("MapPin", "AudioLines"). Traces to iconName. */
  iconName?: string;
  /** The EventModal description paragraph. Traces to `description?`. */
  description?: string;
  createdAt: string;
}

/** The attendance contract — the three-word ledger state (playground/App.tsx Member["attendance"]). */
export type AttendanceStatus = "confirmed" | "pending" | "declined";

/**
 * One enrolled person on one event. Traces to `Member`
 * (playground/App.tsx: id, name, attendance, allocation) — the live
 * bento's one reactive array (SEED_MEMBERS → allocate →
 * derived.ledgerRows). `allocationCents` is the PERSISTED twin of the
 * demo's whole-dollar `allocation` (120 → 12000).
 */
export interface Attendee {
  id: string;
  /** FK → Event.id (an attendee is enrolled in exactly one event). */
  eventId: string;
  name: string;
  attendance: AttendanceStatus;
  /** Integer cents — the Money-in-Cents rule (see the file header). */
  allocationCents: number;
  createdAt: string;
}

/**
 * One money movement on the shared pot. The playground DERIVES the
 * ledger from `Member.allocation` (derived.ledgerRows,
 * playground/App.tsx); a backend normalizes it into rows so an
 * attendee's allocation history is append-only and auditable.
 */
export interface LedgerEntry {
  id: string;
  /** FK → Event.id — the pot this movement lands in. */
  eventId: string;
  /** FK → Attendee.id — who moved the money. */
  attendeeId: string;
  /** Integer cents (positive = in, negative = refund). */
  amountCents: number;
  /** The why — e.g. "deposit", "top-up", "refund". */
  memo?: string;
  createdAt: string;
}

/**
 * One planner milestone. Traces to `TimelineItem extends TimelineEvent`
 * (react/timeline-manager.d.ts: date, title, category, categoryLabel?,
 * settled?) — the Milestone Manager's controlled array
 * (sig.workspace.v3.timeline, playground/App.tsx SEED_TIMELINE).
 */
export interface Milestone {
  id: string;
  /** FK → Event.id. */
  eventId: string;
  title: string;
  /** The group bucket month ("November 2026"). */
  month: string;
  /** A `--sig-*` token — the SigBadge chip color. Traces to `category`. */
  categoryToken: string;
  /** The badge's short word ("Infra", "Reviews"). Traces to `categoryLabel`. */
  categoryLabel?: string;
  /** The settle state (the aria-pressed toggle). Traces to `settled?`. */
  settled?: boolean;
  createdAt: string;
}

/* ==========================================================================
   WORKSPACE ENTITIES (the sig.workspace.v3.* persisted shapes, normalized)
   ========================================================================== */

/**
 * One node on the knowledge graph. Traces to `GraphNode`
 * (react/graph.d.ts: id, label, categoryToken, note?, parentId?) — the
 * persisted `sig.workspace.v3.graph` array (playground/App.tsx usePersistentState).
 * Workspace-scoped: graph nodes hang off the workspace (the owner's
 * planning board), optionally tagged to an event.
 */
export interface GraphNodeRecord {
  id: string;
  /** The owning workspace = the owner's User.id (single-user today). */
  workspaceId: string;
  /** FK → Event.id, nullable — a node MAY tag an event. */
  eventId?: string;
  label: string;
  /** A `--sig-*` content token — the node ring (Rule of Engagement). */
  categoryToken: string;
  /** The footer inspect strip copy. Traces to `note?`. */
  note?: string;
  /** FK → GraphNodeRecord.id, nullable — undefined/null renders a root. */
  parentId?: string;
  /**
   * 3.6.0 — the Graph Studio inspector's free-form tags (Traces to
   * `GraphNode.tags`, the comma-separated HUD field → chips preview).
   * ENUMERATED contract: an array of non-empty strings (no length cap
   * at the type level; the UI suggests short single words). Omit for
   * untagged nodes — the field is additive, older snapshots import clean.
   */
  tags?: string[];
}

/**
 * A deck of study flashcards. Traces to the `<FlipCard front back>`
 * usage (playground/App.tsx: "Dare: ship it on Friday" / "…or write
 * the postmortem") and the Pattern Studio gateway — the deck is the
 * persistable form of the flip-card pair.
 */
export interface FlashcardDeck {
  id: string;
  title: string;
  /** FK → User.id. */
  ownerId: string;
  /** FK → Event.id, nullable — a deck MAY be event-themed. */
  eventId?: string;
  createdAt: string;
}

/** One card in a deck: the FlipCard pair, persisted. */
export interface Flashcard {
  id: string;
  /** FK → FlashcardDeck.id. */
  deckId: string;
  /** The prompt side. Traces to FlipCardProps.front (react/cards.d.ts). */
  front: string;
  /** The reveal side. Traces to FlipCardProps.back (react/cards.d.ts). */
  back: string;
  position: number;
}

/**
 * One benchmark matchup. Traces to `MatchupCardProps` (react/cards.d.ts:
 * title?, left/right { name, ringToken }, stakes?) — the A-vs-B
 * comparison card the bento and the index render; `mode` extends the
 * card's 1fr auto 1fr grid to the 2-vs-2 case.
 */
export interface GameMatchup {
  id: string;
  /** FK → Event.id — matchups happen inside one event. */
  eventId: string;
  /** FK → Attendee.id (side A). Traces to MatchupSide.name. */
  playerAId: string;
  /** FK → Attendee.id (side B). Traces to MatchupSide.name. */
  playerBId?: string;
  /** 2v2 partner of A (mode "2v2" only). */
  partnerAId?: string;
  /** 2v2 partner of B (mode "2v2" only). */
  partnerBId?: string;
  /** The mono stakes footer. Traces to MatchupCardProps.stakes. */
  stakes?: string;
  mode: "1v1" | "2v2";
  createdAt: string;
}

/* ==========================================================================
   API ENVELOPE TYPES (the REST contract's error + paging shapes)
   ========================================================================== */

/** The every-error body — FastAPI returns this shape verbatim. */
export interface ApiError {
  /** Machine code ("not_found", "validation_error", "conflict"). */
  code: string;
  /** Human message, safe to render. */
  message: string;
  /** Field-level validation details, keyed by dotted path. */
  details?: Record<string, string[]>;
}

/** A successful list page. */
export interface Paginated<T> {
  data: T[];
  /** The page's item count (≤ limit). */
  total: number;
  limit: number;
  offset: number;
}

/* ==========================================================================
   RUNTIME GUARDS — import-validation reuse (the snapshot shape gate).
   The playground's isGraphNodeish/isTimelineItemish
   (playground/App.tsx) graduate into shared, exhaustive guards so the
   frontend and the backend validate the SAME wire contract.

   4.2.1 SECURITY HARDENING — the guards went EXHAUSTIVE and the
   shallow `ish` pair is RETIRED. Everything a snapshot import carries
   is now validated field-by-field (the sanitizer below), the
   categoryToken is locked to the exact chromatic allowlist (the 26
   --sig-* names tokens.json sigPalette pins — a CSS-injection string
   like "--sig-x);} body{…" cannot pass), tags are length/charset
   capped, and any payload carrying __proto__ / constructor /
   prototype keys anywhere is rejected outright (prototype-pollution
   safety). The (sch-import) gate in playground/verify-playground.mjs
   proves the retirement + runs the hostile fixture against this
   module; its allowlist↔sigPalette parity half keeps the SET below in
   lockstep with tokens.json.
   ========================================================================== */

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The chromatic category-token allowlist — the 26 official --sig-*
 * fill/series names, mirroring tokens.json `sigPalette` EXACTLY (the
 * (b7) family-freeze + the (sch-import) parity gate pin the pair).
 * This is the ONLY set an imported node/timeline category may carry;
 * `strokeFor` (react/graph.tsx) clamps independently with a shape
 * regex — belt and suspenders at both ends of the flow.
 */
export const SIG_TOKEN_ALLOWLIST: readonly string[] = [
  "--sig-pink-bright", "--sig-pink-soft", "--sig-pink-alt",
  "--sig-mauve-bright", "--sig-mauve-soft", "--sig-lavender",
  "--sig-sky", "--sig-cobalt", "--sig-peach", "--sig-green", "--sig-yellow",
  "--sig-orchid", "--sig-cyan", "--sig-magenta", "--sig-mint",
  "--sig-spring", "--sig-citron", "--sig-violet-glow", "--sig-pink-glow",
  "--sig-rose-glow", "--sig-lime-glow", "--sig-mint-glow",
  "--sig-crimson", "--sig-azure", "--sig-tangerine", "--sig-neon-green",
] as const;

const SIG_TOKEN_SET: ReadonlySet<string> = new Set(SIG_TOKEN_ALLOWLIST);

/** The token SHAPE (the package-side clamp mirrors this regex). */
const SIG_TOKEN_SHAPE = /^--sig-[a-z0-9-]{1,40}$/;

/**
 * True when `value` is a chromatic category token this build knows:
 * exact allowlist membership AND the `--sig-*` shape. Anything else —
 * a structural token, a typo, or a CSS-injection payload — fails.
 */
export function isSigCategoryToken(value: unknown): value is string {
  return typeof value === "string" && SIG_TOKEN_SHAPE.test(value) && SIG_TOKEN_SET.has(value);
}

/** Hard cap for one imported tag (chips render single words). */
export const MAX_TAG_LENGTH = 64;

/** Control chars + angle brackets never belong in display copy. */
const TAG_UNSAFE = /[<>\u0000-\u001f\u007f]/;

/**
 * Imported tags: a non-empty string[] (isStringArray) with a per-tag
 * 64-char cap and no angle brackets/control characters. Rendering is
 * textContent/React-text today — the cap is defense in depth, not the
 * only line.
 */
export function isSnapshotTags(value: unknown): value is string[] {
  return (
    isStringArray(value) &&
    value.every((tag) => tag.length <= MAX_TAG_LENGTH && !TAG_UNSAFE.test(tag))
  );
}

/** The keys a JSON payload may NEVER carry (prototype pollution). */
const UNSAFE_KEYS: ReadonlySet<string> = new Set(["__proto__", "constructor", "prototype"]);

/** The walk's depth cap — no legitimate workspace nests this deep. */
const UNSAFE_WALK_DEPTH = 12;

/**
 * True when ANY object/array in the parsed value carries a
 * __proto__/constructor/prototype own key. JSON.parse lands these as
 * plain own properties (DefineOwnProperty semantics), so Object.keys
 * sees them; this rejects the payload BEFORE any hydration.
 */
export function hasUnsafeKeys(value: unknown, depth = 0): boolean {
  if (depth > UNSAFE_WALK_DEPTH) return true; // absurd nesting = hostile
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeKeys(item, depth + 1));
  }
  if (!isRecord(value)) return false;
  for (const key of Object.keys(value)) {
    if (UNSAFE_KEYS.has(key)) return true;
    if (hasUnsafeKeys(value[key], depth + 1)) return true;
  }
  return false;
}

/* -- the sig.workspace.v3 wire shapes (the sanitizer's output types) -- */

/** The graph node as persisted/imported (react GraphNode minus its type alias). */
export interface SnapshotGraphNode {
  id: string;
  label: string;
  categoryToken: string;
  note?: string;
  parentId?: string;
  tags?: string[];
  nodeKind?: "root" | "branch" | "leaf" | "note";
}

/** The timeline item as persisted/imported (TimelineItem minus its alias). */
export interface SnapshotTimelineItem {
  id: string;
  date: string;
  dateKey?: string;
  time?: string;
  title: string;
  category: string;
  categoryLabel: string;
  icon?: string;
  description?: string;
  settled?: boolean;
}

/** The explicit edge (the GraphEdge shape). */
export interface SnapshotLink {
  id: string;
  fromId: string;
  toId: string;
}

/** String field cap for display copy (label/title/month style fields). */
const MAX_FIELD_LENGTH = 200;
/** Cap for the long-form copy fields (note/description). */
const MAX_LONG_FIELD_LENGTH = 2000;

/** A bounded display string: non-empty, capped, no control characters. */
function isBoundedText(value: unknown, max: number): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= max &&
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

/** An id/pointer string: bounded text (references other item ids). */
function isId(value: unknown): value is string {
  return isBoundedText(value, 128);
}

/** The node KIND union (react GraphNodeKind). */
function isNodeKind(value: unknown): value is SnapshotGraphNode["nodeKind"] {
  return value === "root" || value === "branch" || value === "leaf" || value === "note";
}

/**
 * EXHAUSTIVE per-node guard — the graduate of isGraphNodeish. Every
 * field is typed, bounded and allowlisted; optional fields must be
 * WELL-FORMED when present (a hostile note or one oversized tag drops
 * the node — no partial trust).
 */
export function isSnapshotGraphNode(value: unknown): value is SnapshotGraphNode {
  if (!isRecord(value)) return false;
  return (
    isId(value.id) &&
    isBoundedText(value.label, MAX_FIELD_LENGTH) &&
    isSigCategoryToken(value.categoryToken) &&
    (value.note === undefined || (typeof value.note === "string" && value.note.length <= MAX_LONG_FIELD_LENGTH && !TAG_UNSAFE.test(value.note))) &&
    (value.parentId === undefined || isId(value.parentId)) &&
    (value.tags === undefined || isSnapshotTags(value.tags)) &&
    (value.nodeKind === undefined || isNodeKind(value.nodeKind))
  );
}

/**
 * EXHAUSTIVE per-item guard — the graduate of isTimelineItemish. The
 * category rides the SAME chromatic allowlist as graph nodes; the
 * label/copy fields are bounded.
 */
export function isSnapshotTimelineItem(value: unknown): value is SnapshotTimelineItem {
  if (!isRecord(value)) return false;
  return (
    isId(value.id) &&
    isBoundedText(value.date, MAX_FIELD_LENGTH) &&
    isBoundedText(value.title, MAX_FIELD_LENGTH) &&
    isSigCategoryToken(value.category) &&
    isBoundedText(value.categoryLabel, MAX_FIELD_LENGTH) &&
    (value.dateKey === undefined || isBoundedText(value.dateKey, MAX_FIELD_LENGTH)) &&
    (value.time === undefined || isBoundedText(value.time, 32)) &&
    (value.icon === undefined || isBoundedText(value.icon, 64)) &&
    (value.description === undefined || (typeof value.description === "string" && value.description.length <= MAX_LONG_FIELD_LENGTH && !TAG_UNSAFE.test(value.description))) &&
    (value.settled === undefined || typeof value.settled === "boolean")
  );
}

/**
 * One link, CURRENT { id, fromId, toId } shape only — the LEGACY
 * { from, to } migration lives in the sanitizer (an import payload
 * from before 3.6.0 migrates; junk with numeric ids never passes).
 */
export function isSnapshotLink(value: unknown): value is SnapshotLink {
  return isRecord(value) && isId(value.id) && isId(value.fromId) && isId(value.toId);
}

/**
 * A legacy { from, to } pair (the 3.0.0 shapeless edge). The SANITIZER
 * migrates these on import; the read-path validators accept them so a
 * stored legacy links array survives hydration (the runtime normalized
 * view performs the actual migration).
 */
export function isSnapshotLegacyLink(value: unknown): value is { from: string; to: string } {
  return isRecord(value) && isId(value.from) && isId(value.to);
}

/** A legacy { from, to } pair (the 3.0.0 shapeless edge). */
function isLegacyLinkPair(value: unknown): value is { from: string; to: string } {
  return isSnapshotLegacyLink(value);
}

/** The persisted graph/timeline arrays may never exceed this — a 10⁶-node "snapshot" is a DoS, not data. */
export const MAX_SNAPSHOT_ITEMS = 5000;

export type WorkspaceSnapshotParse =
  | {
      status: "ok";
      graph: SnapshotGraphNode[];
      timeline: SnapshotTimelineItem[];
      links: SnapshotLink[];
      /** Per-item drops (hostile/malformed entries), reported to the user. */
      droppedGraph: number;
      droppedTimeline: number;
      droppedLinks: number;
      /** True when the payload carried NO links array (pre-3.6.0 snapshot). */
      linksAbsent: boolean;
    }
  | { status: "invalid"; reason: string };

/**
 * THE SNAPSHOT SANITIZER — parse `sig.workspace.v3` import payloads
 * end-to-end. Top-level shape breaks (wrong version, non-array
 * sections, > MAX_SNAPSHOT_ITEMS) reject WHOLE — no partial hydration
 * of a corrupt envelope. Per-ITEM failures drop that item and count it
 * (drop-not-default: a hostile half-node never lands half-formed).
 * Legacy { from, to } links migrate to the GraphEdge shape with the
 * synthetic `legacy:from:to` id (the 3.6.0 contract, snapshot.ts).
 */
export function sanitizeWorkspaceSnapshot(value: unknown): WorkspaceSnapshotParse {
  if (!isRecord(value)) {
    return { status: "invalid", reason: "not a JSON object" };
  }
  if (value.version !== "sig.workspace.v3") {
    return { status: "invalid", reason: `unsupported version ${JSON.stringify(value.version)}` };
  }
  if (!Array.isArray(value.graph) || !Array.isArray(value.timeline)) {
    return { status: "invalid", reason: "graph and timeline must be arrays" };
  }
  if (value.graph.length > MAX_SNAPSHOT_ITEMS || value.timeline.length > MAX_SNAPSHOT_ITEMS) {
    return { status: "invalid", reason: `payload exceeds the ${MAX_SNAPSHOT_ITEMS}-item cap` };
  }
  const linksAbsent = value.links === undefined;
  if (!linksAbsent && !Array.isArray(value.links)) {
    return { status: "invalid", reason: "links must be an array when present" };
  }
  const links: unknown[] = linksAbsent ? [] : (value.links as unknown[]);
  if (links.length > MAX_SNAPSHOT_ITEMS) {
    return { status: "invalid", reason: `payload exceeds the ${MAX_SNAPSHOT_ITEMS}-item cap` };
  }

  const graph: SnapshotGraphNode[] = [];
  let droppedGraph = 0;
  for (const node of value.graph as unknown[]) {
    if (isSnapshotGraphNode(node)) graph.push(node);
    else droppedGraph += 1;
  }
  const timeline: SnapshotTimelineItem[] = [];
  let droppedTimeline = 0;
  for (const item of value.timeline as unknown[]) {
    if (isSnapshotTimelineItem(item)) timeline.push(item);
    else droppedTimeline += 1;
  }
  const cleanLinks: SnapshotLink[] = [];
  let droppedLinks = 0;
  for (const link of links) {
    if (isSnapshotLink(link)) {
      cleanLinks.push({ id: link.id, fromId: link.fromId, toId: link.toId });
      continue;
    }
    // The legacy { from, to } migration (synthetic id — snapshot.ts:78-88).
    if (isLegacyLinkPair(link)) {
      cleanLinks.push({ id: `legacy:${link.from}:${link.to}`, fromId: link.from, toId: link.to });
      continue;
    }
    droppedLinks += 1;
  }
  return {
    status: "ok",
    graph,
    timeline,
    links: cleanLinks,
    droppedGraph,
    droppedTimeline,
    droppedLinks,
    linksAbsent,
  };
}

export function isAttendanceStatus(value: unknown): value is AttendanceStatus {
  return (
    value === "confirmed" || value === "pending" || value === "declined"
  );
}

export function isAttendee(value: unknown): value is Attendee {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.eventId === "string" &&
    typeof value.name === "string" &&
    isAttendanceStatus(value.attendance) &&
    typeof value.allocationCents === "number" &&
    Number.isInteger(value.allocationCents) &&
    typeof value.createdAt === "string"
  );
}

export function isEvent(value: unknown): value is Event {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.ownerId === "string" &&
    typeof value.title === "string" &&
    typeof value.month === "string" &&
    typeof value.date === "string" &&
    typeof value.colorToken === "string" &&
    typeof value.createdAt === "string"
  );
}

export function isLedgerEntry(value: unknown): value is LedgerEntry {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.eventId === "string" &&
    typeof value.attendeeId === "string" &&
    typeof value.amountCents === "number" &&
    Number.isInteger(value.amountCents) &&
    typeof value.createdAt === "string"
  );
}

export function isMilestone(value: unknown): value is Milestone {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.eventId === "string" &&
    typeof value.title === "string" &&
    typeof value.month === "string" &&
    typeof value.categoryToken === "string" &&
    typeof value.createdAt === "string"
  );
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string" && item.length > 0);
}

export function isGraphNodeRecord(value: unknown): value is GraphNodeRecord {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.workspaceId === "string" &&
    typeof value.label === "string" &&
    typeof value.categoryToken === "string" &&
    (value.tags === undefined || isStringArray(value.tags))
  );
}

export function isFlashcardDeck(value: unknown): value is FlashcardDeck {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.ownerId === "string" &&
    typeof value.createdAt === "string"
  );
}

export function isFlashcard(value: unknown): value is Flashcard {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.deckId === "string" &&
    typeof value.front === "string" &&
    typeof value.back === "string" &&
    typeof value.position === "number" &&
    Number.isInteger(value.position)
  );
}

export function isGameMatchup(value: unknown): value is GameMatchup {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.eventId === "string" &&
    typeof value.playerAId === "string" &&
    (value.mode === "1v1" || value.mode === "2v2") &&
    typeof value.createdAt === "string"
  );
}

export function isApiError(value: unknown): value is ApiError {
  return (
    isRecord(value) &&
    typeof value.code === "string" &&
    typeof value.message === "string"
  );
}

export function isPaginated<T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): value is Paginated<T> {
  return (
    isRecord(value) &&
    Array.isArray(value.data) &&
    value.data.every(isItem) &&
    typeof value.total === "number" &&
    typeof value.limit === "number" &&
    typeof value.offset === "number"
  );
}
