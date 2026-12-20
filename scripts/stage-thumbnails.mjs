#!/usr/bin/env node
// Builds every project thumbnail onto one shared stage, so the work grid
// reads as one portfolio instead of twenty different crops.
//
// The stage is the frame the newest case studies already use (Ohio Golf
// Club, Simply Sheets, Shopping Agent, Unexpected Detail): a 1600 x 1000
// field in cool grey, with the work held in a 1200 x 780 window at
// (200, 110), 12px corners and one soft drop shadow. Those four already sit
// on the stage, so they are used as they are and not rebuilt here.
//
// Every other thumbnail is placed on the same stage as a plate: the original
// artwork, untouched, scaled to fill the window. Its own <style> is kept and
// scoped to the plate, so global rules in it (`svg`, `*`, `rect`, `text`)
// can't reach the stage. Animations, timings and reduced-motion guards come
// through unchanged, and the homepage can still pause and rewind them,
// because the artwork stays in the same SVG document.
//
// Originals in public/ are left alone: case study pages still use several of
// them full size. Output goes to public/thumbnails/<slug>.svg.
//
// Run: node scripts/stage-thumbnails.mjs

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const PUBLIC = new URL("../public/", import.meta.url).pathname;
const OUT = join(PUBLIC, "thumbnails");

/** The stage. Keep in step with the four hand-built browser thumbnails. */
const STAGE = {
  width: 1600,
  height: 1000,
  field: "#DCE2E7",
  window: { x: 200, y: 110, width: 1200, height: 780, radius: 12 },
  shadow: '<feDropShadow dx="0" dy="30" stdDeviation="40" flood-color="#000" flood-opacity=".55"/>',
};

/**
 * One entry per thumbnail placed on a plate.
 * - src: the original artwork in public/.
 * - title: what the thumbnail shows, read by screen readers when the SVG is
 *   opened on its own. Falls back to the artwork's own <title>.
 * - align: preserveAspectRatio for the artwork inside the window. The window
 *   is a touch wider than 16:10, so `slice` trims about 2% off each side of a
 *   16:10 artwork. Use a different anchor when the subject sits off-centre.
 */
const PLATES = [
  { slug: "making-web-animation-self-serve", src: "project-shadow-embed-thumbnail-animated.svg" },
  { slug: "commerce-multi-brand-system", src: "multi-brand-modes-animated.svg", align: "xMinYMid slice" },
  { slug: "feedonomics-rebrand-design-system", src: "feedonomics-data-journey-hover-animated.svg" },
  { slug: "brand-systems-claude-design", src: "brand-systems-deck-typing-animated.svg", align: "xMinYMin slice" },
  { slug: "rhow-coffee", src: "rhow-logo-spec-animated-dark.svg", title: "The RHOW Coffee swan mark drawing itself inside its construction grid" },
  { slug: "claude-design-case-study-pdfs", src: "claude-design-pdf-mizuno-typing-animated.svg" },
  { slug: "figma-project-starter", src: "skill-slash-command-animated-dark.svg", title: "A slash command palette in Claude, filtering skills down to the Figma project starter" },
  { slug: "bigcommerce-trial-signup", src: "bc-trial-signup-account-animated.svg", align: "xMidYMin slice" },
  { slug: "flow-stays", src: "flow-stays-logo-spec-animated.svg", title: "The Flow Stays mark, trees inside a roofline, drawn over its construction grid" },
  { slug: "new-office-blank-canvas", src: "New_Office_Animated.svg", title: "A geometric bird mural for the new office, built from arcs, stripes and circles" },
  { slug: "bynum-golf", src: "bynum-golf-booking-animated.svg" },
  { slug: "10-year-anniversary", src: "project-10-year1.webp", title: "The 10 Year Anniversary wordmark in blue and black" },
  { slug: "mc-salon-spa-studio", src: "mc-salon-featured-animated.svg" },
  { slug: "five-star-vacation-home-rental", src: "five-star-cms-animated.svg" },
  { slug: "bc-for-b2b-campaign", src: "project-b2b-campaign1.webp", title: "Isometric B2B campaign icons floating on a deep blue ground" },
  { slug: "a-quarter-in-design", src: "project-quarter-in-design1.webp", title: "Quarterly report spreads laid out at an angle" },
];

// ---------------------------------------------------------------------------

const escapeXml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Prefix every selector in a stylesheet with the plate's id, so the
 * artwork's rules only match inside the artwork. Keyframes are left alone;
 * @media blocks are scoped recursively.
 */
function scopeCss(css, scope) {
  // Comments go first: one sitting before an at-rule would otherwise be read
  // as part of its prelude, and the at-rule scoped as if it were a selector.
  css = css.replace(/\/\*[\s\S]*?\*\//g, "");
  let out = "";
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open === -1) { out += css.slice(i); break; }
    const prelude = css.slice(i, open);
    // Find the matching close brace.
    let depth = 1;
    let j = open + 1;
    while (j < css.length && depth) {
      if (css[j] === "{") depth++;
      else if (css[j] === "}") depth--;
      j++;
    }
    const body = css.slice(open + 1, j - 1);
    const head = prelude.trim();
    if (/^@(-webkit-)?keyframes/.test(head) || /^@font-face/.test(head)) {
      out += `${prelude}{${body}}`;
    } else if (head.startsWith("@")) {
      out += `${prelude}{${scopeCss(body, scope)}}`;
    } else {
      const scoped = head
        .split(",")
        .map((sel) => {
          const s = sel.trim();
          if (!s) return s;
          if (s === "svg" || s === ":root") return scope;
          if (/^(svg|:root)\s+/.test(s)) return s.replace(/^(svg|:root)\s+/, `${scope} `);
          return `${scope} ${s}`;
        })
        .join(",");
      out += `${prelude.slice(0, prelude.length - prelude.trimStart().length)}${scoped}{${body}}`;
    }
    i = j;
  }
  return out;
}

function plateFromSvg(source, scope, align) {
  const rootTag = source.match(/<svg\b[^>]*>/)[0];
  const attr = (name) => rootTag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  const viewBox = attr("viewBox") ?? `0 0 ${attr("width")} ${attr("height")}`;
  const namespaces = [...rootTag.matchAll(/\s(xmlns:[\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]);
  const ownTitle = source.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] ?? attr("aria-label");

  let inner = source.slice(source.indexOf(rootTag) + rootTag.length, source.lastIndexOf("</svg>"));
  inner = inner.replace(/<title[^>]*>[\s\S]*?<\/title>/, "");
  inner = inner.replace(/<style([^>]*)>([\s\S]*?)<\/style>/g, (_, a, css) => `<style${a}>${scopeCss(css, `#${scope}`)}</style>`);

  // Presentation attributes on the root (fill="none" is common) inherit into
  // the artwork, so they move to the nested <svg> with it.
  const carried = ["fill", "stroke", "font-family"]
    .map((name) => (attr(name) ? ` ${name}="${attr(name)}"` : ""))
    .join("");
  const { x, y, width, height } = STAGE.window;
  const body = `<svg id="${scope}" x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${viewBox}" preserveAspectRatio="${align}"${carried}>${inner}</svg>`;
  return { body, namespaces, ownTitle };
}

function plateFromRaster(file, align) {
  const ext = file.split(".").pop();
  const mime = ext === "jpg" ? "jpeg" : ext;
  const data = readFileSync(join(PUBLIC, file)).toString("base64");
  const { x, y, width, height } = STAGE.window;
  return {
    body: `<image x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="${align}" href="data:image/${mime};base64,${data}"/>`,
    namespaces: [],
    ownTitle: null,
  };
}

function stage({ slug, src, title, align = "xMidYMid slice" }) {
  const scope = "plate";
  // check:images compares this against the original to catch a stale stage.
  const hash = createHash("sha256").update(readFileSync(join(PUBLIC, src))).digest("hex").slice(0, 16);
  const plate = src.endsWith(".svg")
    ? plateFromSvg(readFileSync(join(PUBLIC, src), "utf8"), scope, align)
    : plateFromRaster(src, align);
  const label = title ?? plate.ownTitle ?? slug;
  const { x, y, width, height, radius } = STAGE.window;
  const ns = [["xmlns:xlink", "http://www.w3.org/1999/xlink"], ...plate.namespaces]
    .filter(([k], i, all) => all.findIndex(([n]) => n === k) === i)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join("");

  // Stage ids are prefixed so they can't collide with ids in the artwork.
  return `<svg xmlns="http://www.w3.org/2000/svg"${ns} width="${STAGE.width}" height="${STAGE.height}" viewBox="0 0 ${STAGE.width} ${STAGE.height}" role="img" aria-labelledby="stage-title">` +
    `<title id="stage-title">${escapeXml(label.trim())}</title>\n` +
    `<!-- Generated by scripts/stage-thumbnails.mjs from /${src} sha256:${hash}. Edit the original, then rerun. -->\n` +
    `<defs><filter id="stage-shadow" x="-20%" y="-20%" width="140%" height="150%">${STAGE.shadow}</filter>` +
    `<clipPath id="stage-window"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"/></clipPath></defs>\n` +
    `<rect width="${STAGE.width}" height="${STAGE.height}" fill="${STAGE.field}"/>\n` +
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="#fff" filter="url(#stage-shadow)"/>\n` +
    `<g clip-path="url(#stage-window)">${plate.body}</g>\n` +
    // A hairline keeps light artwork from bleeding into the field and gives
    // dark artwork the same crisp edge the browser windows have.
    `<rect x="${x + 0.5}" y="${y + 0.5}" width="${width - 1}" height="${height - 1}" rx="${radius - 0.5}" fill="none" stroke="#0B1220" stroke-opacity=".08"/>\n` +
    `</svg>\n`;
}

mkdirSync(OUT, { recursive: true });
for (const entry of PLATES) {
  const svg = stage(entry);
  writeFileSync(join(OUT, `${entry.slug}.svg`), svg);
  console.log(`staged  thumbnails/${entry.slug}.svg  (${Math.round(svg.length / 1024)} KB)  from ${entry.src}`);
}
