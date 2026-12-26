class SigElement extends HTMLElement {
  /** The constructable stylesheet adopted by the last adoptStyles call. */
  #sheet = null;
  /** The current anatomy root inside the shadow tree. */
  #root = null;
  /** Whether a microtask render is already queued. */
  #renderQueued = false;
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }
  /**
   * Adopt the shadow stylesheet — constructable CSSStyleSheet when the
   * engine has one (fast, document-independent), a <style> element
   * otherwise. Idempotent: a second call replaces the previous sheet.
   *
   * @param css The shadow style string (mirrors the package css/ anatomy).
   */
  adoptStyles(css) {
    const root = this.shadowRoot;
    if (typeof CSSStyleSheet === "function" && typeof CSSStyleSheet.prototype.replaceSync === "function") {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      const previous = this.#sheet;
      root.adoptedStyleSheets = previous !== null ? root.adoptedStyleSheets.map((existing) => existing === previous ? sheet : existing) : [...root.adoptedStyleSheets, sheet];
      this.#sheet = sheet;
      return;
    }
    let styleEl = root.querySelector("style[data-sig-adopted]");
    if (styleEl === null) {
      styleEl = document.createElement("style");
      styleEl.setAttribute("data-sig-adopted", "");
      root.prepend(styleEl);
    }
    styleEl.textContent = css;
  }
  /**
   * Swap the anatomy root for a freshly built node (attribute-safe:
   * the style sheet and any non-root nodes stay put).
   *
   * @param node The new anatomy root from buildAnatomy().
   */
  mountAnatomy(node) {
    node.setAttribute("data-sig-root", "");
    if (this.#root !== null) this.#root.replaceWith(node);
    else this.shadowRoot.appendChild(node);
    this.#root = node;
  }
  /**
   * Queue one debounced render — a microtask per attribute batch.
   * Multiple attributeChangedCallback calls in the same task coalesce.
   */
  queueRender() {
    if (this.#renderQueued) return;
    this.#renderQueued = true;
    queueMicrotask(() => {
      this.#renderQueued = false;
      this.render();
    });
  }
  /** The first render + every debounced re-render land here. */
  render() {
    this.mountAnatomy(this.buildAnatomy());
  }
  /** First render on insertion. */
  connectedCallback() {
    this.queueRender();
  }
  /** Debounced re-render on attribute change (base coalesces the batch). */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    this.queueRender();
  }
}
function boolAttr(value) {
  return value !== null && value !== "false";
}
function numAttr(value, fallback) {
  if (value === null) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
function clamp(value, min, number_max) {
  return Math.min(number_max, Math.max(min, value));
}
const FONT_MONO = 'var(--font-mono, ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace)';
const REDUCED_MOTION = `
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
const SURFACE_CSS = `
:host { display: block; min-width: 0; }
.card {
  background: var(--bg-surface);
  border: 1px solid color-mix(in srgb, var(--text-muted) 15%, transparent);
  border-radius: var(--radius-ui);
  padding: var(--space-section);
  display: flex;
  flex-direction: column;
  gap: var(--space-standard);
  min-width: 0;
  contain: layout style paint;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 12px 32px rgba(0, 0, 0, 0.42);
}
.card[data-elevation-equivalent="flat"] { box-shadow: none; }
.card[data-elevation-equivalent="raised"] {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 12px 32px rgba(0, 0, 0, 0.42);
}
.card[data-elevation-equivalent="floating"] {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.10),
    0 22px 52px rgba(0, 0, 0, 0.60);
}
.meta {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-tight);
}
.eyebrow {
  color: var(--color-cake-secondary);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.card[data-accent] .eyebrow { color: var(--sig-accent); }
.path {
  font-family: ${FONT_MONO};
  color: var(--text-muted);
  font-size: 0.75rem;
}
.title {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--text-main);
  margin: 0 0 var(--space-standard);
  padding-bottom: var(--space-tight);
  border-bottom: 1px solid color-mix(in srgb, var(--text-muted) 10%, transparent);
}
.card[data-accent] .title { border-bottom: 2px solid var(--sig-accent); }
:host([interactive]) .card {
  /* 4.2.0 Chunk 2 — the motion-treaty retarget (mirrors css/surface.css):
     only the composited transform transitions. The old box-shadow +
     transition-standard segment was a dead composite (the var expands
     to a full transition list) AND a shadow is never a transition
     target — the hover shadow swap is an instant paint change now.
     4.2.1 dead-composite fix: the SAME trap bit this line — prefixing
     transform before var(--transition-transform) doubled the keyword
     and dropped the declaration (computed transition fell back to
     all/0s, the hover lift snapped). The bare var is the sanctioned
     spelling (css/viz.css was already correct). */
  transition: var(--transition-transform);
}
:host([interactive]) .card:hover {
  transform: translateY(-2px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 16px 40px rgba(0, 0, 0, 0.5);
}
:host([interactive]) .card[data-elevation-equivalent="flat"]:hover {
  transform: translateY(-2px);
  box-shadow: none;
}
:host([interactive]) .card[data-elevation-equivalent="floating"]:hover {
  transform: translateY(-4px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.10),
    0 22px 52px rgba(0, 0, 0, 0.60);
}
:host([interactive]) .card[data-accent]:hover {
  transform: translateY(-2px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 16px 40px rgba(0, 0, 0, 0.5),
    0 0 0 1px color-mix(in srgb, var(--sig-accent) 35%, transparent),
    0 8px 32px color-mix(in srgb, var(--sig-accent) 18%, transparent);
}
:host([interactive]) .card[data-accent][data-elevation-equivalent="floating"]:hover {
  transform: translateY(-4px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.10),
    0 22px 52px rgba(0, 0, 0, 0.60),
    0 0 0 1px color-mix(in srgb, var(--sig-accent) 35%, transparent),
    0 8px 32px color-mix(in srgb, var(--sig-accent) 18%, transparent);
}
slot { display: block; }
${REDUCED_MOTION}
`;
class SigSurfaceCard extends SigElement {
  static get observedAttributes() {
    return ["eyebrow", "meta", "title", "accent-token", "elevation", "interactive"];
  }
  constructor() {
    super();
    this.adoptStyles(SURFACE_CSS);
  }
  /** @returns The shadow anatomy: meta row + ruled title + content slot. */
  buildAnatomy() {
    const card = document.createElement("section");
    card.className = "card";
    const accent = this.getAttribute("accent-token");
    if (accent !== null) {
      card.setAttribute("data-accent", "");
      card.style.setProperty("--sig-accent", `var(${accent})`);
    }
    const elevation = this.getAttribute("elevation");
    card.setAttribute("data-elevation-equivalent", elevation ?? "raised");
    const meta = document.createElement("div");
    meta.className = "meta";
    const eyebrow = document.createElement("span");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = this.getAttribute("eyebrow") ?? "";
    const path = document.createElement("span");
    path.className = "path";
    path.textContent = this.getAttribute("meta") ?? "";
    if (eyebrow.textContent !== "" || path.textContent !== "") meta.append(eyebrow, path);
    const title = document.createElement("h2");
    title.className = "title";
    title.textContent = this.getAttribute("title") ?? "";
    const slot = document.createElement("slot");
    card.append(meta, title, slot);
    return card;
  }
}
const BADGE_VARIANTS = {
  peach: "--sig-peach",
  sky: "--sig-sky",
  green: "--sig-green",
  cobalt: "--sig-cobalt",
  lavender: "--sig-lavender",
  "mauve-soft": "--sig-mauve-soft",
  "pink-bright": "--sig-pink-bright",
  yellow: "--sig-yellow",
  orchid: "--sig-orchid"
};
const BADGE_CSS = `
:host { display: inline-flex; }
.pill {
  display: inline-flex;
  align-items: center;
  padding: var(--space-tight) var(--space-standard);
  border-radius: var(--radius-ui);
  font-weight: 500;
  font-size: 0.75rem;
  line-height: 1;
  color: var(--text-main);
  background: color-mix(in srgb, var(--sig-accent, var(--text-muted)) 18%, transparent);
  border: 1px solid color-mix(in srgb, var(--sig-accent, var(--text-muted)) 45%, transparent);
}
${REDUCED_MOTION}
`;
class SigBadge extends SigElement {
  static get observedAttributes() {
    return ["label", "variant", "accent-token"];
  }
  constructor() {
    super();
    this.adoptStyles(BADGE_CSS);
  }
  /** @returns The token the pill paints with (accent-token wins). */
  #token() {
    const accent = this.getAttribute("accent-token");
    if (accent !== null && accent !== "") return accent;
    const variant = this.getAttribute("variant");
    if (variant !== null && variant in BADGE_VARIANTS) {
      return BADGE_VARIANTS[variant] ?? "--text-muted";
    }
    return "--text-muted";
  }
  /** @returns The flat pill: one span, the label text. */
  buildAnatomy() {
    const pill = document.createElement("span");
    pill.className = "pill";
    pill.style.setProperty("--sig-accent", `var(${this.#token()})`);
    pill.textContent = this.getAttribute("label") ?? "";
    return pill;
  }
}
const PROGRESS_CSS = `
:host { display: block; }
.track {
  height: 8px;
  border-radius: var(--radius-ui);
  background: var(--bg-inset);
  border: 1px solid color-mix(in srgb, var(--text-muted) 20%, transparent);
  overflow: hidden;
}
.fill {
  height: 100%;
  width: 100%;
  border-radius: inherit;
  clip-path: inset(0 0 0 0);
  transition: clip-path 0.3s ease-out;
}
.caption {
  font-family: ${FONT_MONO};
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
  font-size: 0.75rem;
  margin-top: var(--space-tight);
}
${REDUCED_MOTION}
`;
class SigProgressBar extends SigElement {
  static get observedAttributes() {
    return ["value", "max", "label", "limit-text", "accent-token"];
  }
  constructor() {
    super();
    this.adoptStyles(PROGRESS_CSS);
  }
  /** @returns The clamped percent the fill paints. */
  #percent() {
    const max = Math.max(numAttr(this.getAttribute("max"), 100), 1);
    const value = numAttr(this.getAttribute("value"), 0);
    return clamp(value / max * 100, 0, 100);
  }
  /** @returns track + fill + optional limit caption. */
  buildAnatomy() {
    const wrap = document.createElement("div");
    wrap.className = "wrap";
    const track = document.createElement("div");
    track.className = "track";
    const fill = document.createElement("div");
    fill.className = "fill";
    const accent = this.getAttribute("accent-token");
    fill.style.background = `var(${accent ?? "--sig-cobalt"})`;
    fill.style.clipPath = `inset(0 ${100 - this.#percent()}% 0 0)`;
    track.appendChild(fill);
    wrap.appendChild(track);
    const limitText = this.getAttribute("limit-text");
    if (limitText !== null) {
      const caption = document.createElement("div");
      caption.className = "caption";
      caption.textContent = limitText;
      wrap.appendChild(caption);
    }
    this.setAttribute("role", "progressbar");
    this.setAttribute("aria-valuemin", "0");
    this.setAttribute("aria-valuemax", "100");
    this.setAttribute("aria-valuenow", String(Math.round(this.#percent())));
    const label = this.getAttribute("label");
    if (label !== null) this.setAttribute("aria-label", label);
    return wrap;
  }
}
const RING_RADIUS = 44;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const RING_CSS = `
:host { display: inline-block; }
.dial { display: block; }
.dial > svg { display: block; width: 100%; height: 100%; }
.arc { transition: stroke-dashoffset 0.6s cubic-bezier(0.2, 0.8, 0.2, 1); }
.readout {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  fill: var(--text-main);
}
${REDUCED_MOTION}
`;
class SigStatRing extends SigElement {
  static get observedAttributes() {
    return ["value", "total", "unit", "size", "accent-token", "show-value", "label"];
  }
  constructor() {
    super();
    this.adoptStyles(RING_CSS);
  }
  /** @returns The clamped percent (total present → value is the part). */
  #percent() {
    const value = numAttr(this.getAttribute("value"), 0);
    const total = this.getAttribute("total");
    if (total === null) return clamp(value, 0, 100);
    const denominator = Math.max(numAttr(total, 0), 1);
    return clamp(value / denominator * 100, 0, 100);
  }
  /** @returns The centered readout text ("85%" default; unit overrides). */
  #readout() {
    if (!boolAttr(this.getAttribute("show-value") ?? "true")) return "";
    const unit = this.getAttribute("unit") ?? "%";
    return `${Math.round(this.#percent())}${unit}`;
  }
  /** @returns The SVG dial: hairline boundary over track over arc + text. */
  buildAnatomy() {
    const size = Math.max(numAttr(this.getAttribute("size"), 120), 16);
    const percent = this.#percent();
    const strokeWidthUnits = 8 / size * 100;
    const dial = document.createElement("div");
    dial.className = "dial";
    dial.style.width = `${size}px`;
    dial.style.height = `${size}px`;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-hidden", "true");
    const hairline = document.createElementNS(NS, "circle");
    hairline.setAttribute("cx", "50");
    hairline.setAttribute("cy", "50");
    hairline.setAttribute("r", "47.5");
    hairline.setAttribute("fill", "none");
    hairline.setAttribute("stroke", "color-mix(in srgb, var(--text-muted) 20%, transparent)");
    hairline.setAttribute("stroke-width", "1.5");
    const track = document.createElementNS(NS, "circle");
    track.setAttribute("cx", "50");
    track.setAttribute("cy", "50");
    track.setAttribute("r", String(RING_RADIUS));
    track.setAttribute("fill", "none");
    track.setAttribute("stroke", "var(--bg-inset)");
    track.setAttribute("stroke-width", String(strokeWidthUnits));
    const accent = this.getAttribute("accent-token");
    const arc = document.createElementNS(NS, "circle");
    arc.setAttribute("class", "arc");
    arc.setAttribute("cx", "50");
    arc.setAttribute("cy", "50");
    arc.setAttribute("r", String(RING_RADIUS));
    arc.setAttribute("fill", "none");
    arc.setAttribute("stroke", `var(${accent ?? "--sig-cobalt"})`);
    arc.setAttribute("stroke-width", String(strokeWidthUnits));
    arc.setAttribute("stroke-linecap", "round");
    arc.setAttribute("stroke-dasharray", String(RING_CIRCUMFERENCE));
    arc.setAttribute("stroke-dashoffset", String(RING_CIRCUMFERENCE * (1 - percent / 100)));
    arc.setAttribute("transform", "rotate(-90 50 50)");
    const text = document.createElementNS(NS, "text");
    text.setAttribute("class", "readout");
    text.setAttribute("x", "50");
    text.setAttribute("y", "50");
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "central");
    text.setAttribute("font-size", "14");
    text.textContent = this.#readout();
    svg.append(hairline, track, arc, text);
    dial.appendChild(svg);
    this.setAttribute("role", "progressbar");
    this.setAttribute("aria-valuemin", "0");
    this.setAttribute("aria-valuemax", "100");
    this.setAttribute("aria-valuenow", String(Math.round(percent)));
    const ringLabel = this.getAttribute("label");
    if (ringLabel !== null) this.setAttribute("aria-label", ringLabel);
    return dial;
  }
}
const CALLOUT_STATUSES = {
  info: "--sig-sky",
  success: "--sig-green",
  warning: "--sig-peach"
};
const CALLOUT_CSS = `
:host { display: block; }
.callout {
  border-left: 4px solid var(--sig-accent, var(--sig-sky));
  background: var(--bg-inset);
  border-radius: var(--radius-ui);
  padding: var(--space-standard);
  color: var(--text-main);
  font-size: 0.875rem;
}
.callout[status="info"] { border-left-color: var(--sig-sky); }
${REDUCED_MOTION}
`;
class SigCallout extends SigElement {
  static get observedAttributes() {
    return ["status"];
  }
  constructor() {
    super();
    this.adoptStyles(CALLOUT_CSS);
  }
  /** @returns The note: the status strip + the slotted body. */
  buildAnatomy() {
    this.setAttribute("role", "note");
    const note = document.createElement("div");
    note.className = "callout";
    const status = this.getAttribute("status");
    const token = status !== null && status in CALLOUT_STATUSES ? CALLOUT_STATUSES[status] ?? "--sig-sky" : "--sig-sky";
    note.style.setProperty("--sig-accent", `var(${token})`);
    note.setAttribute("status", status ?? "info");
    const slot = document.createElement("slot");
    note.appendChild(slot);
    return note;
  }
}
const CAROUSEL_CSS = `
:host { display: block; }
.track {
  display: flex;
  gap: var(--space-standard);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  padding-bottom: var(--space-tight);
}
.track::-webkit-scrollbar { display: none; }
.track:focus-visible {
  outline: 1px solid color-mix(in srgb, var(--color-cake-secondary) 60%, transparent);
  outline-offset: 2px;
}
::slotted(*) {
  flex: 0 0 auto;
  scroll-snap-align: start;
}
.controls {
  display: flex;
  align-items: center;
  gap: var(--space-standard);
  margin-top: var(--space-tight);
}
.ghost {
  appearance: none;
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--text-muted) 20%, transparent);
  border-radius: var(--radius-ui);
  color: var(--text-main);
  font: inherit;
  font-size: 0.875rem;
  padding: var(--space-tight) var(--space-standard);
  cursor: pointer;
}
.ghost:hover { background: var(--bg-inset); }
.ghost:disabled { opacity: 0.4; cursor: default; }
.dots { display: flex; gap: var(--space-tight); }
.dot {
  appearance: none;
  width: 8px;
  height: 8px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--text-muted) 45%, transparent);
  background: transparent;
  cursor: pointer;
}
.dot[aria-current="true"] {
  background: var(--color-cake-secondary);
  border-color: var(--color-cake-secondary);
}
.indicator {
  font-family: ${FONT_MONO};
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
  font-size: 0.75rem;
  margin-left: auto;
}
${REDUCED_MOTION}
`;
class SigCarousel extends SigElement {
  static get observedAttributes() {
    return ["mode", "label"];
  }
  /** The assigned light-DOM items (element nodes only). */
  #items = [];
  /** The active index (majority-visible item). */
  #index = 0;
  /** @returns "paged" | "free". */
  get #mode() {
    return this.getAttribute("mode") === "paged" ? "paged" : "free";
  }
  /** @returns The smooth-scroll behavior (reduced motion → auto). */
  get #scrollBehavior() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  }
  constructor() {
    super();
    this.adoptStyles(CAROUSEL_CSS);
  }
  /** @returns The full anatomy: track + slot, then the control bar. */
  buildAnatomy() {
    const wrap = document.createElement("div");
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-roledescription", "carousel");
    const track = document.createElement("div");
    track.className = "track";
    track.tabIndex = 0;
    track.setAttribute("aria-label", this.getAttribute("label") ?? "carousel items");
    const slot = document.createElement("slot");
    slot.addEventListener("slotchange", () => this.#onSlotChange(slot, track));
    track.appendChild(slot);
    track.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        this.#advance(1, track);
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        this.#advance(-1, track);
      }
    });
    wrap.appendChild(track);
    wrap.appendChild(this.#controls(track));
    return wrap;
  }
  /**
   * The docked control bar: prev · dots · next · "1 / N" indicator.
   *
   * @param track The scroll track the buttons drive.
   * @returns The controls row (dots rebuilt from #items).
   */
  #controls(track) {
    const controls = document.createElement("div");
    controls.className = "controls";
    const prev = document.createElement("button");
    prev.type = "button";
    prev.className = "ghost";
    prev.textContent = "‹ Prev";
    prev.setAttribute("aria-label", "‹ Prev — previous items");
    prev.addEventListener("click", () => this.#advance(-1, track));
    const dots = document.createElement("div");
    dots.className = "dots";
    dots.setAttribute("aria-label", "carousel dots");
    this.#items.forEach((_, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "dot";
      dot.setAttribute("aria-label", `go to item ${index + 1}`);
      dot.setAttribute("aria-current", index === this.#index ? "true" : "false");
      dot.addEventListener("click", () => this.#scrollToIndex(index, track));
      dots.appendChild(dot);
    });
    const next = document.createElement("button");
    next.type = "button";
    next.className = "ghost";
    next.textContent = "Next ›";
    next.setAttribute("aria-label", "Next › — next items");
    next.addEventListener("click", () => this.#advance(1, track));
    const indicator = document.createElement("span");
    indicator.className = "indicator";
    indicator.setAttribute("aria-live", "polite");
    indicator.textContent = `${this.#index + 1} / ${Math.max(this.#items.length, 1)}`;
    controls.append(prev, dots, next, indicator);
    return controls;
  }
  /**
   * slotchange: recount the assigned nodes, rebuild the control bar.
   *
   * @param slot The anatomy slot.
   * @param track The scroll track (kept for the control bar wiring).
   */
  #onSlotChange(slot, track) {
    this.#items = slot.assignedNodes({ flatten: true }).filter((node) => node.nodeType === Node.ELEMENT_NODE);
    const anatomy = this.shadowRoot?.querySelector("[data-sig-root]");
    if (anatomy === null) return;
    const controls = anatomy.querySelector(".controls");
    if (controls !== null) controls.replaceWith(this.#controls(track));
    this.#observeItems(track);
  }
  /**
   * IntersectionObserver sync — the majority-visible item is active.
   *
   * @param track The scroll track (the IO root).
   */
  #observeItems(track) {
    if (typeof IntersectionObserver === "undefined" || this.#items.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        let bestIndex = -1;
        let bestRatio = 0;
        entries.forEach((entry) => {
          const index = this.#items.indexOf(entry.target);
          if (index >= 0 && entry.intersectionRatio > bestRatio) {
            bestIndex = index;
            bestRatio = entry.intersectionRatio;
          }
        });
        if (bestIndex >= 0 && bestRatio >= 0.5 && bestIndex !== this.#index) {
          this.#setIndex(bestIndex, track);
        }
      },
      { root: track, threshold: [0.5] }
    );
    this.#items.forEach((item) => observer.observe(item));
  }
  /**
   * Advance by one item (free) or one track width (paged).
   *
   * @param direction -1 = previous, 1 = next.
   * @param track The scroll track.
   */
  #advance(direction, track) {
    const behavior = this.#scrollBehavior;
    if (this.#mode === "paged") {
      track.scrollBy({ left: direction * track.clientWidth, behavior });
      return;
    }
    const step = (this.#items[0]?.getBoundingClientRect().width ?? track.clientWidth) + parseFloat(getComputedStyle(track).columnGap || "0");
    track.scrollBy({ left: direction * step, behavior });
  }
  /**
   * Jump the track to a dot's item.
   *
   * @param index The item index.
   * @param track The scroll track.
   */
  #scrollToIndex(index, track) {
    const step = (this.#items[0]?.getBoundingClientRect().width ?? track.clientWidth) + parseFloat(getComputedStyle(track).columnGap || "0");
    track.scrollTo({ left: index * step, behavior: this.#scrollBehavior });
    this.#setIndex(index, track);
  }
  /**
   * Sync the active dot + the "1 / N" indicator.
   *
   * @param index The active item index.
   * @param track The scroll track (for locating the controls row).
   */
  #setIndex(index, track) {
    this.#index = index;
    const anatomy = this.shadowRoot?.querySelector("[data-sig-root]");
    if (anatomy === null) return;
    anatomy.querySelectorAll(".dot").forEach((dot, dotIndex) => {
      dot.setAttribute("aria-current", dotIndex === index ? "true" : "false");
    });
    const indicator = anatomy.querySelector(".indicator");
    if (indicator !== null) {
      indicator.textContent = `${index + 1} / ${Math.max(this.#items.length, 1)}`;
    }
  }
}
const REGISTRY = [
  ["sig-surface-card", SigSurfaceCard],
  ["sig-badge", SigBadge],
  ["sig-progress-bar", SigProgressBar],
  ["sig-stat-ring", SigStatRing],
  ["sig-callout", SigCallout],
  ["sig-carousel", SigCarousel]
];
for (const [name, ctor] of REGISTRY) {
  if (customElements.get(name) === void 0) customElements.define(name, ctor);
}
export {
  SigBadge,
  SigCallout,
  SigCarousel,
  SigElement,
  SigProgressBar,
  SigStatRing,
  SigSurfaceCard
};
