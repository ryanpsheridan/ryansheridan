#!/usr/bin/env node
// Verifies every project's featured images: the thumbnail on the work grid
// and project page, and the link-preview still (og:image).
//
// Fails on:
// - a thumbnail or link-preview file that doesn't exist;
// - a thumbnail that isn't 16:10, the shape of every card and of the stage
//   (scripts/stage-thumbnails.mjs);
// - a link-preview image that isn't a JPG or PNG (several social sites don't
//   read WebP or SVG), or whose shape is outside 1.5:1 to 2:1, where LinkedIn
//   and X start cropping into the work;
// - a staged thumbnail that is older than the original it was built from.
// Warns when a file is over its weight budget.
//
// Run: npm run check:images

import { readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const ROOT = new URL("../", import.meta.url).pathname;
const PUBLIC = join(ROOT, "public");
const BUDGET = { thumbnail: 400 * 1024, ogImage: 300 * 1024 };

const source = readFileSync(join(ROOT, "src/data/projects.ts"), "utf8");
const projects = source
  .split(/\n  \{\n    slug: "/)
  .slice(1)
  .map((block) => ({
    slug: block.slice(0, block.indexOf('"')),
    thumbnail: block.match(/\n    thumbnail: "([^"]+)"/)?.[1],
    ogImage: block.match(/\n    ogImage: "([^"]+)"/)?.[1],
  }));

function size(file) {
  const buf = readFileSync(file);
  if (file.endsWith(".svg")) {
    const tag = buf.toString("utf8", 0, 4000).match(/<svg[^>]*>/)?.[0] ?? "";
    const vb = tag.match(/viewBox="[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)"/);
    if (vb) return [Number(vb[1]), Number(vb[2])];
    const w = tag.match(/\bwidth="([\d.]+)/)?.[1];
    const h = tag.match(/\bheight="([\d.]+)/)?.[1];
    return w && h ? [Number(w), Number(h)] : null;
  }
  if (buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let o = 2;
    while (o < buf.length - 9) {
      if (buf[o] !== 0xff) { o++; continue; }
      const m = buf[o + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        return [buf.readUInt16BE(o + 7), buf.readUInt16BE(o + 5)];
      }
      o += 2 + buf.readUInt16BE(o + 2);
    }
  }
  if (buf.toString("ascii", 8, 12) === "WEBP") {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X") return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
    if (chunk === "VP8 ") return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
    if (chunk === "VP8L") {
      const bits = buf.readUInt32LE(21);
      return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
    }
  }
  return null;
}

// Staged thumbnails name their original and a hash of it in a comment; a
// different hash means someone edited the artwork and didn't rerun the
// stage script.
function staleStage(file) {
  const m = readFileSync(file, "utf8").match(/stage-thumbnails\.mjs from \/(\S+) sha256:([0-9a-f]+)/);
  if (!m) return null;
  const [, from, hash] = m;
  const original = join(PUBLIC, from);
  if (!existsSync(original)) return `built from /${from}, which no longer exists`;
  const now = createHash("sha256").update(readFileSync(original)).digest("hex").slice(0, hash.length);
  return now === hash ? null : `out of date with /${from}: rerun node scripts/stage-thumbnails.mjs`;
}

let failed = 0;
let warned = 0;
const kb = (n) => `${Math.round(n / 1024)} KB`;

for (const p of projects) {
  const problems = [];
  const warnings = [];

  for (const role of ["thumbnail", "ogImage"]) {
    const url = p[role];
    if (!url) {
      if (role === "thumbnail") problems.push("no thumbnail");
      continue;
    }
    const file = join(PUBLIC, url);
    if (!existsSync(file)) { problems.push(`${role} ${url} does not exist`); continue; }

    const dims = size(file);
    const ratio = dims ? dims[0] / dims[1] : null;
    if (role === "thumbnail") {
      if (!ratio || Math.abs(ratio - 1.6) > 0.01) problems.push(`thumbnail ${url} is ${dims?.join("x") ?? "unknown size"}, not 16:10`);
      const stale = staleStage(file);
      if (stale) problems.push(`thumbnail ${url} is ${stale}`);
    } else {
      if (!/\.(jpe?g|png)$/i.test(url)) problems.push(`ogImage ${url} must be a JPG or PNG`);
      else if (!ratio || ratio < 1.5 || ratio > 2) problems.push(`ogImage ${url} is ${dims?.join("x") ?? "unknown size"}, outside 1.5:1 to 2:1`);
    }

    const bytes = statSync(file).size;
    if (bytes > BUDGET[role]) warnings.push(`${role} ${url} is ${kb(bytes)}, over the ${kb(BUDGET[role])} budget`);
  }

  if (problems.length) {
    failed++;
    console.error(`FAIL  ${p.slug}`);
    problems.forEach((m) => console.error(`      - ${m}`));
  } else {
    console.log(`ok    ${p.slug}`);
  }
  if (warnings.length) {
    warned++;
    warnings.forEach((m) => console.warn(`      ! ${m}`));
  }
}

console.log(`\n${projects.length} project(s) checked, ${failed} failing, ${warned} over budget.`);
process.exit(failed ? 1 : 0);
