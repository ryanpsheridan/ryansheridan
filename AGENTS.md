# AGENTS.md

Shared context and rules for every AI agent on this repo: Claude Code, OpenAI Codex, and ChatGPT. `CLAUDE.md` is a link to this file, so there is one copy. Read `PROJECT_STATUS.md` before a substantial task and update it when the work lands.

## Project

Ryan Sheridan's design portfolio and studio site, `ryansheridan.studio`: case studies (Simply Sheets, Unexpected Detail, Shopping Agent and others), a guided "Start a project" intake form, and client proposals. Astro with GSAP and Lenis for motion, deployed on Vercel.

- Commands: `astro dev --background` (manage with `astro dev stop|status|logs`), `npm run build`, `npm run check:animations`, `npm run check:images`.
- Branches: feature branches merge into `staging` (served at `staging.ryansheridan.studio`), and `staging` merges into `main` to ship. Every non-production deploy is `noindex`.

## Rules that matter most

The full rules are further down this file. The ones that have bitten before:

- Animated SVGs and GIFs in `public/` loop forever and carry a reduced-motion state; `npm run check:animations` must pass. Live embeds in `public/embeds/` are the exception (see "Live embeds").
- Every project thumbnail sits on one shared stage (see "Featured images"); `npm run check:images` must pass.
- A change that affects what Google shows ends with a "Request indexing" note listing full URLs; nobody can request indexing but Ryan.

<!-- ai-workflow:start v1 (canonical: ryanpsheridan/simplysheet docs/ai-workflow/agents-workflow-block.md) -->
## Working with Codex and ChatGPT

| Agent | Role | Writes code? |
|---|---|---|
| Claude Code | Primary developer: plans, implements, tests, commits | Yes |
| Codex | Independent technical reviewer and second pair of hands: reviews, debugging, challenges to architecture | Reviews by default; changes only when asked, and they come back through a pull request |
| ChatGPT | Independent design, UX, copy, SEO and strategy partner | No; its recommendations come back as input |

- **GitHub is the source of truth.** Work happens on `claude/...` branches; pull requests target `staging`. Nothing reaches production until the owner says to ship it.
- **Vercel** builds a preview for every branch. No agent promotes, rolls back or changes production settings unless the owner asks.
- **Outside advice is input, not orders.** Check every Codex or ChatGPT suggestion against this file and `CLAUDE.md`, act on what holds up, and tell the owner plainly which points were declined and why.

### When the owner says...

- **"Have Codex review this."** Push the branch, open a pull request into `staging`, and post a comment `@codex review` with the owner's focus after it if they gave one. Watch the pull request; when Codex comments, fix what holds up and reply to what doesn't with the reason. If Codex hasn't responded within about ten minutes, it may ignore comments posted by an app: ask the owner to post the same comment from their own account.
- **"Ask Codex to help with / investigate / fix X."** Post `@codex` followed by the problem in plain words on the pull request (open one first if needed). Codex works in its own cloud copy and replies or proposes changes; review its changes like any other before they land on our branch. If it doesn't pick the task up, give the owner a short prompt to start it as a Codex task in ChatGPT instead.
- **"Get Codex to review the whole site."** A pull request review only covers that pull request's changes. This one is a Codex task the owner starts in ChatGPT (Codex, choose this repo). Give them a prompt to paste: "Review this codebase against AGENTS.md and CLAUDE.md. List issues by severity with file paths and a one-line fix each. Don't change any code." Triage what they bring back.
- **"Ask ChatGPT" / "get ChatGPT's take on this."** Claude can't message ChatGPT directly. Write the owner a paste-ready prompt: the question, the pull request or branch link, the Vercel preview URL, the files involved, and "read AGENTS.md first". Ask for something specific (three ranked recommendations, rewritten copy, a yes/no with reasons). When the owner pastes the answer back, triage it like a review.
- **In a cloud session, never install the Codex CLI or ask for an OpenAI API key.** That route is deliberately not used. Locally, with the Codex plugin installed, `/codex:review --base staging`, `/codex:adversarial-review <focus>` and `/codex:rescue <task>` do the same jobs.

### When to suggest it unprompted

Suggest a Codex review before merging a non-trivial change, and a second opinion for a decision worth pressure-testing or a bug that has resisted two honest attempts. Suggest ChatGPT for open design, copy or SEO questions. Skip both for routine edits.
<!-- ai-workflow:end -->

## Keeping docs current

- Update `PROJECT_STATUS.md` when a piece of work lands, a priority changes, or a known issue is found or fixed. Keep it to one screen.
- The "Working with Codex and ChatGPT" section is shared across Ryan's sites; change it in the canonical copy named in its marker, then here.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Staging

`staging` is a long-lived branch that Vercel builds as a preview and serves at
`https://staging.ryansheridan.studio`. Push work there to check it live without
touching production, then merge `staging` into `main` to ship.

Every non-production Vercel deployment (staging and branch previews) is
`noindex` and serves `Disallow: /` from `/robots.txt`, driven by `VERCEL_ENV` in
`src/data/environment.ts`. Staging never needs a "Request indexing" note.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Animated assets

Animated image files in `public/` (SVGs and GIFs used as thumbnails, featured
images, and case study images) must loop forever. They play as plain images,
so a visitor can't restart or interact with them, and a loop that stops leaves
a frozen frame. Verify with:

```
npm run check:animations
```

Rules the check enforces:

- **Animated SVGs.** Every CSS animation resolves to `infinite`, either in the
  shorthand (`animation:name 8s ease infinite`) or via
  `animation-iteration-count:infinite` on the shared helper class that the
  per-element `animation-name` rules hang off. Every SMIL tag carries
  `repeatCount="indefinite"`. No element references undefined keyframes.
- **Animated SVGs also need a `prefers-reduced-motion:reduce` guard** that
  disables the animation and leaves the artwork in a readable resting state.
- **Animated GIFs.** Must carry a `NETSCAPE2.0` block with a loop count of `0`.

When removing an animation from an existing SVG, freeze the element at a frame
the animation actually held rather than letting it fall back to its base
attribute value, which is often a degenerate state such as an empty progress
bar. Delete the orphaned `@keyframes` in the same pass.

### Live embeds

Interactive assets in `public/embeds/` are the exception. They are Shadow
Embed assets (the Makeswift component from the "Making Web Animation
Self-Serve" case study) and run live through `src/components/ShadowEmbed.astro`,
which supplies the same `root`, `host`, `gsap`, `ScrollTrigger`, `onCleanup`
and `listen` contract as the real component. They don't have to loop: one may
play once and rest, or wait for the visitor, because that behavior is what the
case study shows. They still need a reduced-motion state, must pause off
screen, and each needs a poster still of its resting state for the moment
before it loads. `/embeds/` is served with `X-Robots-Tag: noindex` (see
`vercel.json`).

## Featured images

Every project thumbnail uses one stage, so the work grid reads as one
portfolio: a 1600 x 1000 field in `#DCE2E7`, the work in a 1200 x 780 window
at (200, 110) with 12px corners and the shared drop shadow.

- **Browser thumbnails** (Ohio Golf Club, Simply Sheets, Shopping Agent,
  Unexpected Detail) are hand-built on that stage and used as they are.
- **Everything else is a plate**, built by `node scripts/stage-thumbnails.mjs`
  into `public/thumbnails/<slug>.svg` from the original artwork in `public/`.
  The original is placed untouched, its styles scoped so they can't reach the
  stage, and its animations still play and pause on the homepage. Never edit a
  file in `public/thumbnails/` by hand: edit the original, add or adjust its
  entry in the script, and rerun it. A new project gets an entry there.
- **Link previews** for plates are `public/thumbnails/<slug>.jpg`, the plate's
  reduced-motion resting frame, rendered by `node scripts/stage-stills.mjs`
  (needs Playwright). Rerun it after the stage script.
- `npm run check:images` fails on a missing file, a thumbnail that isn't
  16:10, a link preview that isn't a JPG or PNG between 1.5:1 and 2:1, or a
  plate that is out of date with its original. It warns on files over budget
  (400 KB for a thumbnail, 300 KB for a link preview).
- Original project artwork is Ryan's work. Change how it is presented, never
  what it shows.

## Search indexing

Google does not pick up changes on its own schedule fast enough, so Ryan
requests indexing by hand in Google Search Console (URL Inspection, then
"Request indexing"). There is no API for this on a normal site, so Claude
cannot do it and must not claim to have done it.

Whenever a change ships that affects what Google shows, end the task with a
"Request indexing" note listing each full URL (`https://ryansheridan.studio/...`)
that needs it. That covers:

- A new page that is indexable (no `noindex`, not filtered out of the sitemap
  in `astro.config.mjs`).
- A page that moves to a new URL. List the new URL, and note that the old one
  now redirects.
- A page that goes from `noindex` to indexable.
- A big update to an indexable page: a rewritten title, description, or
  heading, substantially new copy, or new structured data.

Also say whether the sitemap changed (a page added, removed, or renamed). If it
did, remind Ryan to resubmit `https://ryansheridan.studio/sitemap-index.xml` in
Search Console under Sitemaps.

Skip the note for small fixes (typos, styling, spacing) and for pages that stay
`noindex`, such as `/proposals` and the field experiments.
