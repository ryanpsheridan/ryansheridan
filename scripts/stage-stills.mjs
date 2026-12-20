#!/usr/bin/env node
// Renders a JPG still of each staged thumbnail for link previews
// (og:image), so a shared link shows the same stage as the work grid.
//
// Each still is the thumbnail's reduced-motion resting frame: every animated
// asset is required to rest in a readable state there, which makes it the
// one frame that is always finished.
//
// Needs Playwright with Chromium. It isn't a project dependency; run it where
// Playwright is installed, after scripts/stage-thumbnails.mjs:
//   node scripts/stage-stills.mjs

import { createRequire } from "node:module";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const DIR = new URL("../public/thumbnails/", import.meta.url).pathname;
const files = readdirSync(DIR).filter((name) => name.endsWith(".svg"));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: "reduce" });
for (const name of files) {
  await page.goto(`file://${join(DIR, name)}`);
  await page.waitForTimeout(400);
  const out = join(DIR, name.replace(/\.svg$/, ".jpg"));
  await page.screenshot({ path: out, type: "jpeg", quality: 86 });
  console.log(`still   thumbnails/${name.replace(/\.svg$/, ".jpg")}`);
}
await browser.close();
