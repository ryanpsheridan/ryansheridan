/**
 * The blueprint: the page drawing its own specs over itself, in the site's
 * blueprint blue. Columns, type specs, frame sizes, and spacing are measured
 * off the page as it renders, so resizing the window changes the numbers, and
 * a spacing value is named after the site's --space token when it lands on
 * one.
 *
 * This module is the shared engine: the canvas layers, tags and measuring
 * lines, the nav and footer specs, the toggles, and the shortcuts. Each page
 * hands it a `measure` function that draws what is particular to its own
 * layout and returns the content box the gutters are measured against.
 * Blueprint.astro supplies the markup and styles, and a default `measure` for
 * pages marked up with [data-spec-columns] and [data-spec-flow].
 *
 * Tags go into the nearest [data-blueprint-scope] that holds a direct
 * .blueprint-tags child, so tags on a sticky block travel with it. Anything
 * outside a scope is drawn on the document layer, which scrolls with the page.
 */

export type Box = { left: number; right: number; top: number; bottom: number; width: number; height: number };

export type BlueprintKit = {
  page: HTMLElement;
  columns: HTMLElement;
  docLayer: HTMLElement;
  px: (value: number) => number;
  at: (el: Element) => Box;
  outline: (el: Element | null | undefined, kind: "type" | "box") => void;
  typeLabel: (el: HTMLElement, name?: string) => string;
  tag: (layer: HTMLElement, text: string, x: number, y: number, shift?: string) => HTMLElement;
  vertical: (layer: HTMLElement, x: number, top: number, length: number) => void;
  /** Where to draw a tag for `el`: its scope's layer, and that layer's origin on screen. */
  scopeOf: (el: Element) => { layer: HTMLElement; x: number; y: number };
  /** Sets the fixed column bands to the given widths across `inner`. */
  setColumns: (inner: DOMRect, widths: number[]) => void;
  /** Outlines and tags every [data-spec="type"] and [data-spec="box"] in main. */
  drawSpecs: () => void;
};

/** Draws the page's own specs and returns the content box (for the gutters). */
export type Measure = (kit: BlueprintKit) => DOMRect;

export function initBlueprint(measure: Measure) {
  const page = document.querySelector<HTMLElement>("main");
  const toggles = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-blueprint-toggle]"));
  const columns = document.querySelector<HTMLElement>("[data-blueprint-columns]");
  if (!page || !toggles.length || !columns) return;

  const root = document.documentElement;
  const tokens = getComputedStyle(root);
  const space = new Map<number, string>();
  for (let n = 1; n <= 8; n++) {
    const value = parseFloat(tokens.getPropertyValue(`--space-${n}`));
    if (!Number.isNaN(value)) space.set(value, `space-${n}`);
  }

  const px = (value: number) => Math.round(value);

  // The bar, the column bands, and the canvas layers hang off the body, above
  // the sticky nav, so they cover the whole canvas rather than just main: one
  // layer fixed to the screen (gutters, nav), one that scrolls with the
  // document (footer, and anything in main outside a scope).
  const bar = document.querySelector<HTMLElement>("[data-blueprint-bar]");
  if (bar) document.body.append(bar);
  document.body.append(columns);
  const [screenLayer, docLayer] = ["bp-screen", "bp-doc"].map((name) => {
    const layer = document.createElement("div");
    layer.className = `blueprint-tags ${name}`;
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    return layer;
  });

  const nav = document.querySelector<HTMLElement>("nav:not(.footer-nav)");
  const footer = document.querySelector<HTMLElement>("footer");

  const outlined: Element[] = [];
  function outline(el: Element | null | undefined, kind: "type" | "box") {
    if (!el) return;
    el.classList.add(`bp-outline-${kind}`);
    outlined.push(el);
  }

  // Bounds in document coordinates, so the doc layer scrolls with the page.
  function at(el: Element): Box {
    const b = el.getBoundingClientRect();
    return { left: b.left + scrollX, right: b.right + scrollX, top: b.top + scrollY, bottom: b.bottom + scrollY, width: b.width, height: b.height };
  }

  function spacingLabel(distance: number) {
    const d = px(distance);
    if (space.has(d)) return `${space.get(d)} · ${d}`;
    // Two paddings meeting, top of one row against the bottom of the last.
    if (d % 2 === 0 && space.has(d / 2)) return `${space.get(d / 2)} × 2 · ${d}`;
    return `${d}`;
  }

  function typeLabel(el: HTMLElement, name?: string) {
    const s = getComputedStyle(el);
    const size = parseFloat(s.fontSize);
    const lineHeight = s.lineHeight === "normal" ? "auto" : px(parseFloat(s.lineHeight));
    const tracking = parseFloat(s.letterSpacing);
    const em = Number.isNaN(tracking) ? "0" : (tracking / size).toFixed(2);
    const family = s.fontFamily.split(",")[0].replace(/["']/g, "");
    return `${name ?? el.dataset.specName ?? "Text"} · ${family} ${s.fontWeight} · ${px(size)}/${lineHeight} · ${em}em`;
  }

  function tag(layer: HTMLElement, text: string, x: number, y: number, shift = "") {
    const el = document.createElement("span");
    el.className = "blueprint-tag";
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    if (shift) el.style.transform = shift;
    layer.appendChild(el);
    return el;
  }

  function vertical(layer: HTMLElement, x: number, top: number, length: number) {
    const el = document.createElement("span");
    el.className = "blueprint-line";
    el.style.left = `${x}px`;
    el.style.top = `${top}px`;
    el.style.height = `${length}px`;
    layer.appendChild(el);
    tag(layer, spacingLabel(length), x + 8, top + length / 2, "translateY(-50%)");
  }

  function scopeOf(el: Element) {
    const scope = el.closest<HTMLElement>("[data-blueprint-scope]");
    const layer = scope?.querySelector<HTMLElement>(":scope > .blueprint-tags");
    if (!scope || !layer) return { layer: docLayer, x: -scrollX, y: -scrollY };
    const origin = scope.getBoundingClientRect();
    return { layer, x: origin.left, y: origin.top };
  }

  function setColumns(inner: DOMRect, widths: number[]) {
    columns!.style.left = `${inner.left}px`;
    columns!.style.width = `${inner.width}px`;
    columns!.style.gridTemplateColumns = widths.length > 1 ? widths.map((w) => `${w}px`).join(" ") : "minmax(0, 1fr)";
    if (columns!.childElementCount !== widths.length) {
      columns!.replaceChildren(...widths.map(() => document.createElement("span")));
    }
  }

  // Type tags sit just above the text, at its start, or at its end with
  // data-spec-align="end". Box tags sit inside the frame's bottom corner.
  function drawSpecs() {
    page!.querySelectorAll<HTMLElement>('[data-spec="type"]').forEach((el) => {
      const { layer, x, y } = scopeOf(el);
      const box = el.getBoundingClientRect();
      const end = el.dataset.specAlign === "end";
      outline(el, "type");
      tag(layer, typeLabel(el), (end ? box.right : box.left) - x, box.top - y - 24, end ? "translateX(-100%)" : "");
    });

    page!.querySelectorAll<HTMLElement>('[data-spec="box"]').forEach((el) => {
      const { layer, x, y } = scopeOf(el);
      const box = el.getBoundingClientRect();
      outline(el, "box");
      tag(layer, `${px(box.width)} × ${px(box.height)}`, box.right - x - 8, box.bottom - y - 8, "translate(-100%, -100%)");
    });
  }

  const kit: BlueprintKit = { page, columns, docLayer, px, at, outline, typeLabel, tag, vertical, scopeOf, setColumns, drawSpecs };

  const isOn = () => root.classList.contains("blueprint-on");

  function build() {
    page!.querySelectorAll(".blueprint-tag, .blueprint-line").forEach((el) => el.remove());
    screenLayer.replaceChildren();
    docLayer.replaceChildren();
    outlined.splice(0).forEach((el) => el.classList.remove("bp-outline-type", "bp-outline-box"));
    if (!isOn()) return;
    drawCanvas(measure(kit));
  }

  function drawCanvas(inner: DOMRect) {
    const vw = root.clientWidth;
    const vh = window.innerHeight;
    const pad = parseFloat(tokens.getPropertyValue("--page-padding")) || 0;

    // Gutters, edge of the screen to the content on each side: the page
    // padding next to the content, and whatever auto margin centers the
    // layout beyond it. Labeled up the middle, since a gutter is narrow.
    for (const [from, to] of [[0, inner.left], [inner.right, vw]]) {
      const width = to - from;
      if (width < 1) continue;
      const band = document.createElement("span");
      band.className = "bp-gutter";
      band.style.left = `${from}px`;
      band.style.width = `${width}px`;
      const strip = document.createElement("span");
      strip.className = "bp-pad";
      strip.style.left = `${from === 0 ? to - Math.min(pad, width) : from}px`;
      strip.style.width = `${Math.min(pad, width)}px`;
      screenLayer.append(band, strip);
      const margin = width - pad;
      const label = margin > 1 ? `page-padding ${px(pad)} + margin ${px(margin)}` : `page-padding · ${px(pad)}`;
      tag(screenLayer, label, from + width / 2, vh / 2, "translate(-50%, -50%) rotate(-90deg)");
    }

    // The nav: sticky, so it is drawn on the screen layer and stays put.
    if (nav) {
      const box = nav.getBoundingClientRect();
      const navInner = nav.querySelector(".nav-inner")?.getBoundingClientRect();
      const logo = nav.querySelector<HTMLElement>(".logo");
      const menu = nav.querySelector<HTMLElement>(".hamburger");
      outline(nav, "box");
      if (logo) {
        outline(logo, "type");
        const b = logo.getBoundingClientRect();
        // On a phone there's no room beside the logo, and below it is where
        // the column tag sits, so the outline speaks for itself there.
        if (vw > 700) tag(screenLayer, typeLabel(logo, "Logo"), b.right + 12, b.top + b.height / 2, "translateY(-50%)");
      }
      if (menu) {
        outline(menu, "box");
        const b = menu.getBoundingClientRect();
        tag(screenLayer, `${px(b.width)} × ${px(b.height)}`, b.left - 10, b.top + b.height / 2, "translate(-100%, -50%)");
      }
      if (navInner && vw > 700) {
        const lx = navInner.left + navInner.width * 0.6;
        vertical(screenLayer, lx, box.top, navInner.top - box.top);
        vertical(screenLayer, lx, navInner.bottom, box.bottom - navInner.bottom);
      }
    }

    // The footer, in document coordinates so it scrolls with the page.
    if (footer) {
      const f = at(footer);
      const fInner = footer.querySelector(".footer-inner");
      const fTop = footer.querySelector(".footer-top");
      const fBottom = footer.querySelector(".footer-bottom");
      outline(footer, "box");
      if (fInner && fTop && fBottom) {
        const fi = at(fInner);
        const ft = at(fTop);
        const fb = at(fBottom);
        const lx = fi.left + fi.width * 0.36;
        const main = at(page!);
        if (f.top - main.bottom > 1) vertical(docLayer, lx, main.bottom, f.top - main.bottom);
        // Measured inside the top border, so it reads as the padding.
        const inside = f.top + footer.clientTop;
        vertical(docLayer, lx, inside, fi.top - inside);
        vertical(docLayer, lx, ft.bottom, fb.top - ft.bottom);
        vertical(docLayer, lx, fb.bottom, f.bottom - fb.bottom);
      }
      const texts: [string, string, boolean][] = [
        [".footer-logo", "Logo", false],
        [".footer-nav a", "Link", true],
        [".footer-copyright", "Meta", false],
      ];
      for (const [selector, name, end] of texts) {
        const el = footer.querySelector<HTMLElement>(selector);
        if (!el) continue;
        outline(el, "type");
        const b = at(el);
        tag(docLayer, typeLabel(el, name), end ? b.right : b.left, b.top - 24, end ? "translateX(-100%)" : "");
      }
    }
  }

  // Cmd on a Mac, Ctrl on other desktops. The page ships saying Cmd and
  // corrects itself here, so the label always matches the key that works.
  // Touch screens keep Cmd, since there the shortcut is only tapped.
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
  const isTouch = matchMedia("(hover: none) and (pointer: coarse)").matches;
  const mod = isMac || isTouch ? "Cmd" : "Ctrl";
  document.querySelectorAll("[data-shortcut-mod]").forEach((el) => (el.textContent = mod));

  function setBlueprint(on: boolean) {
    root.classList.toggle("blueprint-on", on);
    toggles.forEach((button) => button.setAttribute("aria-pressed", String(on)));
    build();
  }

  toggles.forEach((button) => button.addEventListener("click", () => setBlueprint(!isOn())));
  document.querySelector("[data-blueprint-off]")?.addEventListener("click", () => setBlueprint(false));

  // Escape puts it away from anywhere, like any overlay, without moving focus.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOn()) setBlueprint(false);
  });

  // Cmd + I (Ctrl + I off a Mac) toggles it in place, from anywhere on the
  // page. Left alone while typing, where it means italic, and with Shift or
  // Alt held, so Cmd + Opt + I still opens the dev tools.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "i" && event.key !== "I") return;
    if (!(isMac ? event.metaKey : event.ctrlKey)) return;
    if (event.shiftKey || event.altKey || event.repeat) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    setBlueprint(!isOn());
  });

  // Measurements are taken off the live page, so they redraw whenever it
  // changes size, one frame at a time.
  let queued = false;
  const rebuild = () => {
    if (queued || !isOn()) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      build();
    });
  };
  addEventListener("resize", rebuild);
  new ResizeObserver(rebuild).observe(document.body);
  document.fonts?.ready.then(rebuild);
}
