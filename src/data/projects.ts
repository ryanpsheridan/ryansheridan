import { IS_PREVIEW } from "./environment";
import { ogcAnalytics } from "./ogc-analytics";
import { ogcSearchConsole, ogcStats, ogcMilestones, ogcWindow, longDate, shortDate } from "./ogc-search-console";

/** Ohio Golf Club search figures, formatted for the case study copy and charts. */
const ogcTracked = {
  days: Math.round((Date.parse(ogcAnalytics.to) - Date.parse(ogcAnalytics.from)) / 864e5) + 1,
  requests: ogcAnalytics.forms.contact + ogcAnalytics.forms.lessons + ogcAnalytics.forms.events,
  mobileShare: Math.round((ogcAnalytics.mobileVisitors / ogcAnalytics.visitors) * 100),
};

const ogc = (() => {
  const { before, after, latest, firstDay, lastDay } = ogcStats;
  const perDay = (n: number) => n.toFixed(1);
  const whole = (n: number) => Math.round(n).toLocaleString("en-US");
  return {
    before, after, latest,
    perDay, whole,
    /** How much of the "since" window ran on the old site, in words. */
    oldSiteShare: (() => {
      const share = 1 - ogcWindow(ogcMilestones.rebuildLaunch, after.to).days / after.days;
      return share > 0.6 ? "most" : share >= 0.4 ? "about half" : "less than half";
    })(),
    count: (n: number) => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][n] ?? String(n),
    chartCaption: `Google Search Console, web search, ${shortDate(firstDay)} to ${shortDate(lastDay)}, 2026. Averages compare the ${before.days} days before the first SEO update (${shortDate(before.from)} to ${shortDate(before.to)}) with the ${after.days} days since (${shortDate(after.from)} to ${shortDate(after.to)}).`,
  };
})();

export interface TextBlock {
  type: "text";
  /** Small label above the heading that names which part of the project a run of sections covers. */
  eyebrow?: { label: string; icon?: "shield" | "swatch" };
  heading?: string;
  body: string;
}

export interface ImageGridImage {
  src: string;
  /**
   * What the image shows, for screen readers and image search. Falls back to
   * the caption; say what is in the frame rather than repeating the caption.
   */
  alt?: string;
  caption?: string;
  /**
   * Runs a Shadow Embed asset under public/embeds/ in place of the image, for
   * a piece that should play once as it scrolls into view rather than loop.
   * `src` is then its poster: a still of the state it rests in.
   */
  embed?: { src: string; ratio: string };
}

export interface ImageGridBlock {
  type: "imageGrid";
  images: (string | ImageGridImage)[];
  /** Adds a light border around each image and extra breathing room (UI screenshots). */
  framed?: boolean;
  /** Opts into a two-column layout for this block instead of the single full-width column. */
  sideBySide?: boolean;
  /** Four across on wide screens, two by two on narrow ones. For sets of phone screens. Overrides sideBySide. */
  fourUp?: boolean;
  /** Set false for images already legible at their size, such as phone screens, so they don't open in the lightbox. */
  zoom?: boolean;
}

export interface CarouselBlock {
  type: "carousel";
  images: (string | ImageGridImage)[];
  /** Slides visible at once on desktop. Defaults to 3. */
  perView?: number;
  /**
   * Slide frame as a CSS aspect ratio, e.g. "16 / 10". Defaults to the 3 / 4
   * photo crop. Wide UI screenshots read better in a landscape frame.
   */
  ratio?: string;
  /** Letterbox each slide inside the frame instead of cropping it (UI screenshots). */
  contain?: boolean;
  /**
   * Anchor the crop to the top of each image instead of its centre, for
   * full-page screenshots. The lightbox still opens the whole page.
   */
  cropTop?: boolean;
}

export interface CompareBlock {
  type: "compare";
  before: { src: string; alt?: string; label?: string };
  /**
   * Leave out while the redesign isn't done: the block opens on "before" and
   * the after tab shows an in-progress placeholder.
   */
  after?: { src: string; alt?: string; label?: string };
  liveUrl?: string;
}

export interface ComponentTableGroup {
  category: string;
  items: string[];
}

export interface ComponentTableBlock {
  type: "componentTable";
  intro?: string;
  groups: ComponentTableGroup[];
}

/**
 * One idea shown two ways under a single title: the interactive piece as it
 * runs on the page (selected first) and the source frame it came from (optional). The
 * piece is a Shadow Embed asset, mounted into its own shadow root as it nears
 * the viewport, so it takes no part in scrolling.
 */
export interface VisualPairBlock {
  type: "visualPair";
  title: string;
  beforeLabel?: string;
  afterLabel?: string;
  /** Tells the viewer how to try the interactive side. */
  hint?: string;
  /** The source frame to flip back to. Without one, only the embed shows, with no toggle. */
  before?: { src: string; alt?: string };
  /** A Shadow Embed asset under public/embeds/, its aspect ratio, a still of its resting state, and its accessible name. */
  embed: { src: string; ratio: string; poster: string; title: string };
}

export interface DividerBlock {
  type: "divider";
}

export interface VersusRow {
  /** Short overline naming what the row compares. */
  label: string;
  before: string;
  after: string;
}

/**
 * Before-and-after rows, lighter than a table: each row is a label over two
 * short cells, with the "after" side tinted so the eye lands on the outcome.
 */
export interface VersusBlock {
  type: "versus";
  intro?: string;
  beforeTitle: string;
  afterTitle: string;
  rows: VersusRow[];
}

/** Copy beside a narrow image, for tall UI screenshots like a properties panel. */
export interface SplitBlock {
  type: "split";
  heading?: string;
  body: string;
  image: ImageGridImage;
}

export interface ProcessStep {
  label: string;
  /** Marks the step where work waited, so the slow spot stands out. */
  slow?: boolean;
  /** Marks the finished outcome in green. */
  success?: boolean;
}

export interface ProcessRow {
  label: string;
  note?: string;
  accent?: boolean;
  steps: ProcessStep[];
}

/** Left-to-right process rows, one per era of a workflow, for then-and-now comparisons. */
export interface ProcessBlock {
  type: "process";
  rows: ProcessRow[];
  caption?: string;
}

export interface StatsItem {
  value: string;
  label: string;
}

/** A short row of headline numbers, for figures worth scanning before the prose explains them. */
export interface StatsBlock {
  type: "stats";
  items: StatsItem[];
  caption?: string;
}

export interface BarChartPoint {
  date: string;
  value: number;
}

/** One bar per day, with an optional dated marker for when something shipped. Bars from the marker on are drawn in the accent color. */
export interface BarChartBlock {
  type: "barChart";
  title: string;
  /** Read aloud and in the label, e.g. "impressions". */
  unit: string;
  points: BarChartPoint[];
  marker?: { date: string; label: string };
  /** Average before and after the marker, shown beside the title: "0.5" → "6.0" a day. */
  change?: { before: string; after: string; per: string };
  caption?: string;
}

export interface TimelineStatRow {
  label: string;
  value: string;
}

/** A small table: a title over one hairline row per label and value. */
export interface TimelineStat {
  label: string;
  rows: TimelineStatRow[];
}

export interface TimelineEntry {
  /** Short bold heading naming the chapter. */
  heading: string;
  body: string;
  /** Optional tables of numbers that back the chapter up. */
  stats?: TimelineStat[];
  /** Where the numbers came from: what was measured, when, and under what conditions. */
  statsNote?: string;
}

/**
 * A running log for work in progress: one entry per chapter, oldest first, so
 * the next chapter is one more object at the end of `entries`.
 */
export interface TimelineBlock {
  type: "timeline";
  heading?: string;
  entries: TimelineEntry[];
}

export interface PathwayOption {
  title: string;
  note?: string;
}

/**
 * A two-way choice that resolves into a breakdown: the chosen option is
 * selected, the other dims, and a line drops into the columns underneath. Plays once as it scrolls into
 * view; without script or with reduced motion it shows the settled state.
 */
export interface PathwayBlock {
  type: "pathway";
  question: string;
  chosen: PathwayOption;
  other: PathwayOption;
  columns: FlowColumn[];
  caption?: string;
}

export interface FlowStep {
  label: string;
  note?: string;
}

export interface FlowColumn {
  title: string;
  note?: string;
  /** Tints the steps in the link blue family to tell this column apart from its neighbour. */
  accent?: boolean;
  steps: FlowStep[];
  /** Closing node under the steps, after an arrow. */
  result?: string;
  /** Small icon at the start of the result node. */
  resultIcon?: "shield" | "swatch";
}

/**
 * A small top-to-bottom diagram drawn with page styles instead of an image,
 * so it stays crisp and on-system. An optional question node splits into
 * the columns below it.
 */
export interface FlowBlock {
  type: "flow";
  question?: string;
  columns: FlowColumn[];
  caption?: string;
}

export interface MotionExample {
  /** A Shadow Embed asset under public/embeds/, run live on the page. */
  embed: string;
  /** The asset's --embed-aspect-ratio, such as "364 / 420". */
  ratio: string;
  /** Still of the asset's resting state, shown until it loads. */
  poster: string;
  alt: string;
  /** Tab label. */
  title: string;
  body: string;
  /** Who made which part, when it isn't all mine. */
  credit?: string;
  /** Shows the asset small on a tile of this color, the way an icon sits on a page. */
  tile?: string;
  /** False turns off the asset's pointer and keyboard response, for an example that should only play. */
  interactive?: boolean;
}

export interface MotionExamplesBlock {
  type: "motionExamples";
  items: MotionExample[];
}

export type ContentBlock =
  | TextBlock
  | ImageGridBlock
  | CarouselBlock
  | VisualPairBlock
  | CompareBlock
  | ComponentTableBlock
  | DividerBlock
  | FlowBlock
  | VersusBlock
  | SplitBlock
  | ProcessBlock
  | PathwayBlock
  | MotionExamplesBlock
  | TimelineBlock
  | BarChartBlock
  | StatsBlock;

export interface Project {
  slug: string;
  title: string;
  /** Year the work shipped. Shown on /work, which sorts by it, and in the project sidebar. */
  year: number;
  /** Meta description and structured-data summary. Written for search results, so keep it near 150 characters. */
  description: string;
  thumbnail: string;
  /**
   * Link-preview image. A JPG or PNG still, ideally 1.91:1 or 16:10: page
   * images are WebP and some thumbnails are animated SVG, and several social
   * platforms render neither in a preview card.
   */
  ogImage?: string;
  /**
   * Work in progress. The page still builds at /work/<slug> (noindex, like
   * every project page) so it can be shared by link, but it is left out of
   * /work, the homepage, type and tool pages, and llms.txt. Staging and branch
   * previews list drafts like any other project. Delete the flag to publish it.
   */
  draft?: boolean;
  /**
   * Retired from the site but kept here in case it comes back. Unlike a
   * draft, no page is built at all, so the old /work/<slug> URL 404s. Delete
   * the flag to bring it back.
   */
  archived?: boolean;
  showOnHomepage: boolean;
  /**
   * 1-based slot on the homepage, for a project that should sit somewhere
   * other than its place in this list. /work keeps the list order.
   */
  homepagePosition?: number;
  /**
   * Seconds into the thumbnail's loop to start from on the homepage, where
   * each thumbnail plays from the top as its project takes over. Set it when
   * the loop opens on a long hold, so the first movement lands about 1.2s in
   * on every project. The loop itself, and the thumbnail anywhere else, keeps
   * its full hold.
   */
  homepageStart?: number;
  /**
   * The word that finishes "Designing and scaling …" while this project is beside the
   * headline on the homepage. Lowercase, usually a plural noun. Falls back
   * to the first tag.
   */
  homepageWord?: string;
  tags: string[];
  tools: string[];
  client: string;
  /** Client's website; when set, the sidebar client name links out to it. */
  clientUrl?: string;
  /** Outside links listed in the sidebar under "Links", e.g. the live page or a launch post. */
  links?: { label: string; href: string }[];
  content: ContentBlock[];
}

const allProjects: Project[] = [
  {
    slug: "ohio-golf-club",
    title: "Ohio Golf Club",
    year: 2026,
    description: "Redesigning and rebuilding the Ohio Golf Club Indoor website in Akron: a cohesive design system, a site the staff update themselves, and search fixes, built with Claude Code.",
    thumbnail: "/project-ogc-featured-animated.svg",
    ogImage: "/project-ogc-featured.jpg",
    showOnHomepage: true,
    homepagePosition: 1,
    homepageStart: 2.1,
    homepageWord: "websites",
    tags: ["Web Design", "Design System"],
    tools: ["Claude Code", "Next.js", "Pages CMS", "GitHub", "Vercel"],
    client: "Ohio Golf Club Indoor",
    clientUrl: "https://www.ohiogolfclubindoor.com/",
    content: [
      {
        type: "text",
        heading: "The Project",
        body: `<p>I redesigned and rebuilt the <a href="https://www.ohiogolfclubindoor.com/" target="_blank" rel="noopener noreferrer">Ohio Golf Club</a> website from the ground up, creating a more cohesive experience for golfers while giving the business a better way to manage its growing content and offerings.</p><p>The existing site had become difficult to navigate, maintain, and expand. Important information was buried, several pages lacked clear structure, and staff relied on a developer for routine content updates. With a second location opening, the website needed to support a growing business without adding unnecessary complexity.</p><p>I led the design, UX, site architecture, and implementation, using Claude Code to accelerate development. I established the visual system, structured the experience around the club’s offerings, and built a flexible CMS and component system that made the site easier to maintain and expand. The new site is <a href="https://www.ohiogolfclubindoor.com/" target="_blank" rel="noopener noreferrer">live now</a>.</p>`,
      },
      {
        type: "text",
        heading: "Before and after",
        body: `<p>The homepage, before and after. The new one puts Book a Bay and memberships in the hero, with bay rates, plans, leagues, and reviews below.</p>`,
      },
      {
        type: "compare",
        before: { src: "/project-ogc-before-home.webp", alt: "The old Ohio Golf Club homepage, with a fall league hero, three image cards for lessons, bays, and memberships, and a section on private lessons and fittings", label: "Before" },
        after: { src: "/project-ogc-after-home.webp", alt: "The new Ohio Golf Club homepage on a dark design, with a hero over a golfer in a bay, a row of key facts, three ways to play, bay rates, memberships, leagues, reviews and locations", label: "After" },
      },
      {
        type: "text",
        heading: "The challenge",
        body: `<p>The club had grown to offer lessons, memberships, leagues, and private events, with a second location on the way. The old site had six pages that covered the basics, and most of those offerings had little room of their own. Five of the six pages shared one title, and contact lived in a pop-up.</p><p>Golfers needed an easier way to compare memberships and bay rates, find lessons, and see which leagues and events were coming up, often from a phone. On the business side, every update, from new hours to a new league, went through a developer, and the Fall League page was a one-off, so each new league would need a custom page of its own.</p><p>So the redesign had two jobs: make the club easier to understand and book, and make the site something the staff could keep current themselves.</p>`,
      },
      {
        type: "text",
        heading: "A cohesive design system",
        body: `<p>I explored three brand directions and five versions of the homepage before settling on a darker look that fits an indoor golf club.</p><p>From there, I built a design system to keep every page consistent: two typefaces, DM Sans and DM Mono, a small set of color, spacing, and corner tokens, and a library of reusable components. New pages are built from the same parts instead of one-off styles, and an internal style guide documents it all and is updated along with the site.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-ogc-after-style-guide.webp", alt: "The type scale in the internal Ohio Golf Club style guide, from display-1 to heading-3, each with its size, weight and where it is used", caption: "The type scale in the internal style guide, kept in step with the site" },
        ],
      },
      {
        type: "text",
        heading: "Organized around what people come to do",
        body: `<p>With the system in place, I reorganized the site. The navigation groups the club’s offerings into a few clear paths, Book a Bay sits in the header on every page, and memberships and bay rates are laid out so plans and prices are easy to compare.</p><h3>Leagues and events</h3><p>The Fall League page was already the most detailed on the site. I turned what worked there into one template for every league and event, so each gets the same clear layout: dates, format, how to sign up, and answers to common questions. Private events have a page of their own too, with the occasions the club hosts and a request form.</p>`,
      },
      {
        type: "compare",
        before: { src: "/project-ogc-before-fall-league.webp", alt: "The old Fall League page, with a season summary, a how-it-works breakdown of pools, scoring, and playoffs, and a registration section", label: "Before" },
        after: { src: "/project-ogc-after-leagues-fall-league.webp", alt: "The new Fall League page built on the shared league template, with a hero and fact band, the season at a glance, the format and the playoffs", label: "After" },
      },
      {
        type: "text",
        body: `<h3>Contact and lessons on real pages</h3><p>Contact used to be a pop-up. Now it’s a page with the form, hours, and directions together, and lessons have a page of their own. Unlike a pop-up, a page can be found in search, linked to, and bookmarked.</p>`,
      },
      {
        type: "compare",
        before: { src: "/project-ogc-before-contact-modal.webp", alt: "The old Ohio Golf Club contact modal over the homepage, with name, email, phone, and message fields", label: "Before" },
        after: { src: "/project-ogc-after-contact-us.webp", alt: "The new Contact page, with a contact form beside the club’s details and a location section with hours and directions", label: "After" },
      },
      {
        type: "text",
        body: `<h3>Designed for phones</h3><p>Most visitors were finding the site on their phones, so I reviewed every page for mobile usability: tighter spacing, larger tap targets, and reduced motion for visitors who prefer it. More than half of the clicks from Google search come from phones, and in the ${ogcTracked.days} days from ${longDate(ogcAnalytics.from)} to ${longDate(ogcAnalytics.to)}, ${ogcTracked.mobileShare}% of all visitors were on a phone.</p><p>The expanded navigation needed more room on mobile. I reorganized it into collapsible sections, keeping everything accessible without an unnecessarily long menu or awkward scrolling.</p>`,
      },
      {
        type: "imageGrid",
        fourUp: true,
        framed: true,
        zoom: false,
        images: [
          { src: "/project-ogc-before-mobile-home.webp", alt: "The old Ohio Golf Club homepage on a phone, with a membership hero and two buttons", caption: "Before: home" },
          { src: "/project-ogc-after-mobile-home.webp", alt: "The new Ohio Golf Club homepage on a phone, with a coming soon strip for the second location, a dark hero, and Book a Bay and See Memberships buttons", caption: "After: home" },
          { src: "/project-ogc-before-mobile-menu.webp", alt: "The old phone menu, a centered card of links over the homepage", caption: "Before: menu" },
          { src: "/project-ogc-after-mobile-menu.webp", alt: "The new phone menu, a full-screen list of seven rows, with a divider between the page links and the Contact, Call and Log in rows, and Leagues and Events, Contact and Log in as sections that open in place", caption: "After: menu" },
        ],
      },
      {
        type: "text",
        heading: "Built to grow with the business",
        body: `<p>To take the developer out of day-to-day updates, I built the site around reusable templates and set up <a href="https://pagescms.org/" target="_blank" rel="noopener noreferrer">Pages CMS</a>, a free editor that saves changes straight into the site’s code, with no database or monthly fee. Staff can manage leagues, events, weekly hours, holidays, the announcement strip, bay rates, membership plans, Google reviews, and the team through simple forms. Page layouts and the main page copy still live in the code, so bigger changes still need a developer.</p><p>A new league or event no longer needs a custom page. Staff fill in a form, and the site builds the page, adds it to the listings, and fills in the details search engines read. Each entry is validated during the build, so errors are caught before changes reach the live site.</p><p>Hours, holidays, and rates are already organized by location, so the structure is ready for the second club they’ve announced.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-ogc-cms-editor.webp", alt: "Pages CMS editing the Fall League, with a sidebar of leagues, events, hours, holidays, the announcement strip, team, Google reviews, bay rates and membership plans, and form fields for the title, status, summary, main photo and registration link, each with a short note on where it shows", caption: "Editing a league in Pages CMS, with notes on where each field shows on the site" },
        ],
      },
      {
        type: "process",
        rows: [
          {
            label: "A content change",
            note: "without a developer",
            steps: [
              { label: "Staff edit a form in Pages CMS" },
              { label: "The site rebuilds" },
              { label: "Every entry checked" },
              { label: "Live on the site", success: true },
            ],
          },
        ],
      },
      {
        type: "text",
        heading: "Search visibility",
        body: `<p>Search Console showed the club’s pages appearing more than a hundred times each for searches like “indoor golf” and “golf simulator near me” while earning few clicks. Part of the problem was simple: five of the six pages shared the same title.</p><p>That didn’t need to wait for the redesign. On ${longDate(ogcMilestones.firstSeoUpdate)}, 2026, I made a first round of technical SEO fixes to the old site: a unique title and description for every page, one consistent address, a sitemap, and correct link previews.</p><p>The rebuild went further, with search planned in from the start. Lessons, contact, and private events each got their own page, with titles, descriptions, and copy based on what people were already searching for, and related pages link to each other. Structured data describes the business, its hours, every league and event, breadcrumbs, and common questions, so search engines can read those details directly.</p><p>The same foundation also makes the site easier for AI-powered search tools to interpret. I haven’t measured visibility in those results, so that’s an area I’m continuing to monitor.</p><p>To see what changed, I used Google Search Console, which reports how often the site appears in Google results (impressions) and how often people click through. In the ${ogc.before.days} days before the first update, ${longDate(ogc.before.from)} to ${longDate(ogc.before.to)}, the site averaged ${ogc.perDay(ogc.before.clicksPerDay)} clicks and ${ogc.whole(ogc.before.impressionsPerDay)} impressions a day. In the ${ogc.after.days} days since, ${longDate(ogc.after.from)} to ${longDate(ogc.after.to)}, it averaged ${ogc.perDay(ogc.after.clicksPerDay)} clicks and ${ogc.whole(ogc.after.impressionsPerDay)} impressions a day.</p><p>The rebuilt site launched on ${longDate(ogcMilestones.rebuildLaunch)}, so ${ogc.oldSiteShare} of those ${ogc.after.days} days were still the old site with the first round of fixes. Search traffic also shifts with the season and with changes on Google’s side, so I wouldn’t credit all of the growth to the site work.</p>`,
      },
      {
        type: "barChart",
        title: "Daily search clicks",
        unit: "clicks",
        points: ogcSearchConsole.map((d) => ({ date: d.date, value: d.clicks })),
        marker: { date: ogcMilestones.firstSeoUpdate, label: "First SEO update" },
        change: { before: ogc.perDay(ogc.before.clicksPerDay), after: ogc.perDay(ogc.after.clicksPerDay), per: "a day" },
      },
      {
        type: "barChart",
        title: "Daily search impressions",
        unit: "impressions",
        points: ogcSearchConsole.map((d) => ({ date: d.date, value: d.impressions })),
        marker: { date: ogcMilestones.firstSeoUpdate, label: "First SEO update" },
        change: { before: ogc.whole(ogc.before.impressionsPerDay), after: ogc.whole(ogc.after.impressionsPerDay), per: "a day" },
        caption: ogc.chartCaption,
      },
      {
        type: "text",
        body: `<p>In the latest ${ogc.latest.days}-day report, ${longDate(ogc.latest.from)} to ${longDate(ogc.latest.to)}, the site got ${ogc.whole(ogc.latest.clicks)} clicks from ${ogc.whole(ogc.latest.impressions)} impressions, a ${(ogc.latest.ctr * 100).toFixed(2)}% click-through rate. ${ogc.latest.daysBeforeUpdate ? `The first ${ogc.count(ogc.latest.daysBeforeUpdate)} days of that period came before the first update.` : ogc.latest.daysSinceLaunch < ogc.latest.days ? `All of it came after the first update, and the last ${ogc.count(ogc.latest.daysSinceLaunch)} days were on the rebuilt site.` : "All of it was on the rebuilt site."}</p><p>Average position, roughly where the site tends to appear in results, was ${ogc.latest.averagePosition.toFixed(1)} in this report, compared with ${ogc.latest.previousAveragePosition.toFixed(1)} in an earlier report covering ${longDate(ogc.latest.previousFrom)} to ${longDate(ogc.latest.previousTo)}. The two reports overlap by ${ogc.latest.overlapDays} days, so this is a rough comparison rather than one period against the next. The likeliest reason for the lower position is that the site now appears for a wider range of searches. It still ranks near the top for its own name, at about ${ogc.latest.brandQuery.position} for “${ogc.latest.brandQuery.query},” while many of the newer impressions come from broader searches where it appears further down the results.</p><p>Those broader searches include “indoor golf near me,” “golf simulator near me,” “indoor driving range near me,” and golf lessons in the Akron area. That suggests the site is starting to reach people who weren’t already looking for the club by name. It’s still early, and these numbers aren’t proof of long-term growth.</p><h3>What visitors do on the site</h3><p>Visibility only matters if it leads somewhere, so the new site tracks the actions that matter most to the club. These figures cover ${ogcTracked.days} days, ${longDate(ogcAnalytics.from)} to ${longDate(ogcAnalytics.to)}.</p>`,
      },
      {
        type: "stats",
        items: [
          { value: ogc.whole(Math.round(ogcAnalytics.visitors / 100) * 100), label: "Visitors (rounded)" },
          { value: ogc.whole(ogcAnalytics.googleVisitors), label: "Visitors from Google" },
          { value: ogc.whole(ogcAnalytics.bookBay.visitors), label: "Clicked Book a Bay" },
          { value: String(ogcTracked.requests), label: "Form requests" },
        ],
        caption: `Vercel Web Analytics, ${shortDate(ogcAnalytics.from)} to ${shortDate(ogcAnalytics.to)}, 2026.`,
      },
      {
        type: "text",
        body: `<p>Google was by far the largest outside source of visitors. The ${ogc.whole(ogcAnalytics.bookBay.visitors)} people who clicked Book a Bay made ${ogc.whole(ogcAnalytics.bookBay.clicks)} clicks between them, and the ${ogcTracked.requests} form requests break down into ${ogcAnalytics.forms.contact} contact messages, ${ogcAnalytics.forms.lessons} lesson requests, and ${ogcAnalytics.forms.events} event inquiries.</p><p>These count actions, not customers. Book a Bay hands off to the club’s booking system, so the site sees the click but not whether a booking followed, and form requests can include the odd test or spam message. Next, I want to follow these numbers over a full season and connect them to the searches that brought people in.</p>`,
      },
      {
        type: "text",
        heading: "How it was built",
        body: `<p>I used Claude Code throughout development, directing the design, architecture, and functionality while reviewing and refining the implementation. That let me work across the whole project, from the initial experience and design system to the reusable components, the CMS, and the finished site.</p><p>Every change went through the same review process: its own branch, a preview deployment to test it, a final check on a staging site, and a release to production only after I signed off. The goal wasn’t just to build quickly, but to make sure the finished site worked well and was ready for the club to use.</p>`,
      },
      {
        type: "text",
        heading: "More of the new site",
        body: `<p>Memberships with plan cards and a comparison table, a lesson request page, the leagues list, bay rentals, private events, the team, and Carl’s Place, the club’s custom simulator business. Each slide shows the top of the page. Click an image to see the whole page.</p>`,
      },
      {
        type: "carousel",
        perView: 1,
        ratio: "16 / 10",
        cropTop: true,
        images: [
          { src: "/project-ogc-after-memberships.webp", alt: "The new Memberships page, with plan cards and a comparison table", caption: "Memberships" },
          { src: "/project-ogc-after-book-a-lesson.webp", alt: "The new Book a Lesson page, with a lesson request form and answers to common lesson questions", caption: "Book a lesson" },
          { src: "/project-ogc-after-leagues.webp", alt: "The new Leagues page, listing current and upcoming leagues", caption: "Leagues" },
          { src: "/project-ogc-after-bay-rentals.webp", alt: "The new Bay Rentals page, with bay rates by group size and frequently asked questions", caption: "Bay rentals" },
          { src: "/project-ogc-after-events-host.webp", alt: "The new Host an Event page, with event types for groups, birthdays and corporate outings and a request form on the page", caption: "Host an event" },
          { src: "/project-ogc-after-team.webp", alt: "The new Team page, with photos, roles and contact details for the staff, edited in Pages CMS", caption: "Our team" },
          { src: "/project-ogc-after-carls-place.webp", alt: "The new Carl’s Place page for custom indoor golf simulators, with project photos, reasons to choose the team and a request form", caption: "Carl’s Place" },
        ],
      },
    ],
  },
  {
    slug: "unexpected-detail",
    // In progress: the page builds at /work/unexpected-detail and is linked
    // from /start-a-project (the business card's page), but stays off the
    // homepage and /work until the podcast launches.
    draft: true,
    title: "Unexpected Detail",
    year: 2026,
    description: "Brand identity and website for Unexpected Detail, a conversation podcast. Still in progress: a quiet brand with one thing out of place, built with Claude Code.",
    thumbnail: "/project-unexpected-detail-featured-browser-animated.svg",
    ogImage: "/project-unexpected-detail-featured.jpg",
    showOnHomepage: false,
    tags: ["Branding", "Web Design", "Motion"],
    tools: ["Claude Code", "Astro", "GitHub", "Vercel"],
    client: "Unexpected Detail",
    links: [{ label: "Brand evolution", href: "https://unexpecteddetail.com/evolution" }],
    content: [
      {
        type: "text",
        heading: "The project",
        body: `<p><strong>This one is still in the works.</strong> The first episode is coming soon, and this page will grow as the show does.</p><p>Unexpected Detail is a conversation podcast hosted by Marcy, about what rarely makes the official bio: the detours, the half-formed ideas, the quiet obsessions. I designed the brand identity and I'm designing and building the website, which sets the tone for listeners before there are episodes to play.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-unexpected-detail-statement.webp", alt: "The homepage statement on a dark ground, its words lighting up in reading order: we know the surface story, the titles, the wins, the talking points, and this show is about everything else" },
          { src: "/project-unexpected-detail-stories.webp", alt: "The four stories section: a behind-the-scenes photo beside the heading This is a podcast built around what rarely makes the final edit, with Side conversations open and In the chairs, Great detours and Into the open below" },
          { src: "/project-unexpected-detail-feel.webp", alt: "How the show feels, on a dark ground: It's smart, warm and a little offbeat, beside four ruled lines from Smart and substantial to Warm and easy" },
        ],
      },
      {
        type: "text",
        heading: "How the brand found its shape",
        body: `<p>A show about the things people leave off their résumé needed a brand that does the same: quiet on the surface, with one thing slightly out of place. We tried the name in five typefaces, four alignments, and a set of shapes where one piece breaks the pattern: one warm dot, one missing dot, one turned square, one falling line.</p><p>The final logo is a staggered wordmark in Gloock, with a row of lines where one has tipped over and a yellow dot on the i. The site tells that story on its own <a href="https://unexpecteddetail.com/evolution" target="_blank" rel="noopener noreferrer">Brand evolution</a> page.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-unexpected-detail-evolution-type-animated.svg", alt: "The type, from the Brand evolution page: the wordmark cycles through Source Serif, Young Serif, Geist Medium, DM Serif Display and Gloock" },
          { src: "/project-unexpected-detail-evolution-align-animated.svg", alt: "The alignment, from the Brand evolution page: the wordmark moves from one line to a centered stack, a reversed stagger and a stagger to the right" },
          { src: "/project-unexpected-detail-evolution-shapes-animated.svg", alt: "The shapes, from the Brand evolution page: a grid with one warm dot, then one missing dot, one turned square, and a row of lines where one falls over" },
        ],
      },
      {
        type: "text",
        heading: "Motion is part of the brand",
        body: `<p>Animation was a big part of this project. The falling line is the brand's one signature move. On the homepage, the row of lines rises, one tips over and comes to rest at 14 degrees, the logo fades in, and the dot of the i drops into its seat.</p><p>Everything else stays quiet and is driven by the scroll: words light up in reading order, the stories hold while each one opens, and sections fade in as they come up. All of it runs on one set of timing and easing tokens, with no bounces or overshoot, and every page works with reduced motion.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/project-unexpected-detail-featured-hero-animated.svg", alt: "The homepage hero animation on a dark ground: a row of thin lines rises left to right, one tips over, the logo fades in large in the corner and the dot of the i drops into place in yellow" },
        ],
      },
      {
        type: "text",
        heading: "Same stack as Ohio Golf Club",
        body: `<p>Like the <a href="/work/ohio-golf-club">Ohio Golf Club</a> site, I'm building this one with Claude Code, GitHub, and Vercel. Every change goes on its own branch with a preview deployment, the client reviews it on a staging site, and only then does it ship to production. This time the site is built in Astro, and it stays private until the podcast launches.</p>`,
      },
      {
        type: "timeline",
        heading: "Where it stands",
        entries: [
          { heading: "Identity", body: "Six rounds of exploration with the client, ending in the final logo, palette, and type." },
          { heading: "Website", body: "The homepage and the Brand evolution page designed and built, with a staging site for the client to review each change." },
          { heading: "Next: launch", body: "The first episode, an episodes page, and opening the site to search." },
        ],
      },
    ],
  },
  {
    slug: "skye-senior-care",
    // Like Simply Sheets, the page builds at /work/skye-senior-care and is
    // linked from /start-a-project, but stays off the homepage and /work.
    draft: true,
    title: "Skye Senior Care",
    year: 2026,
    description: "Designing and building the website for Skye Senior Care, a one-person companion care business in the south Denver area.",
    thumbnail: "/project-skye-featured.webp",
    ogImage: "/project-skye-featured.jpg",
    showOnHomepage: false,
    tags: ["Web Design", "Design System"],
    tools: ["Claude Code", "Astro", "GitHub", "Vercel"],
    client: "Skye Senior Care",
    clientUrl: "https://skyeseniorcare.com/",
    links: [{ label: "Live site", href: "https://skyeseniorcare.com/" }],
    content: [
      {
        type: "text",
        heading: "The project",
        body: `<p>Sharon Skye offers companion care and help at home for seniors in the south Denver area. She works on her own, so families get the same person every visit. I designed and built her website, which launched in December 2026.</p><p>The person reading it is usually a son or daughter, often on a phone. They want to know who will be with their parent, what she can help with, and what it costs. The site has one job: help them feel comfortable enough to get in touch.</p><p>Each slide shows the top of a page. Select one to see the full page.</p>`,
      },
      {
        type: "carousel",
        perView: 1,
        ratio: "16 / 10",
        cropTop: true,
        images: [
          { src: "/project-skye-home.webp", alt: "Full Skye Senior Care homepage, with the headline Present with your loved one, her open days, what a visit looks like, what she helps with, her story, how care starts, the cost, and common questions", caption: "Home" },
          { src: "/project-skye-services.webp", alt: "Full services page, headed What can you help with at home?", caption: "Services" },
          { src: "/project-skye-how.webp", alt: "Full how it works page, headed How does care get started?", caption: "How it works" },
          { src: "/project-skye-rates.webp", alt: "Full rates page, headed How much does home care cost?", caption: "Rates" },
          { src: "/project-skye-about.webp", alt: "Full about page, headed Who will be with my parent?", caption: "About me" },
        ],
      },
      {
        type: "text",
        heading: "Answers first",
        body: `<p>Most pages open with a question a family would ask, and the first sentence answers it. The rate is on the site, along with the days she has open and what she does and doesn't do. It's all written in her voice, as "I".</p>`,
      },
      {
        type: "imageGrid",
        fourUp: true,
        framed: true,
        zoom: false,
        images: [
          { src: "/project-skye-mobile-home.webp", alt: "The homepage on a phone, with the headline Present with your loved one", caption: "Home" },
          { src: "/project-skye-mobile-services.webp", alt: "The services page on a phone, headed What can you help with at home?", caption: "Services" },
          { src: "/project-skye-mobile-how.webp", alt: "The how it works page on a phone, headed How does care get started?", caption: "How it works" },
          { src: "/project-skye-mobile-rates.webp", alt: "The rates page on a phone, headed How much does home care cost?, with a table of costs per visit", caption: "Rates" },
        ],
      },
      {
        type: "text",
        heading: "Warm and easy to read",
        body: `<p>Many of the readers are older, so body text runs larger than usual. It's set in Atkinson Hyperlegible, a typeface the Braille Institute designed for people with low vision. Deep berry on a warm off-white keeps the site friendly without looking clinical, and photos of sunny, lived-in rooms do the rest.</p>`,
      },
    ],
  },
  {
    slug: "simply-sheets",
    // Like Unexpected Detail, the page builds at
    // /work/simply-sheets and is linked from /start-a-project, but stays off
    // the homepage and /work.
    draft: true,
    title: "Simply Sheets",
    year: 2026,
    description: "Designing and building Simply Sheets: budget guides and free calculators that bring search traffic to an Etsy spreadsheet shop, on one design system.",
    thumbnail: "/project-simplysheet-featured-animated.svg",
    ogImage: "/project-simplysheet-featured.jpg",
    showOnHomepage: false,
    tags: ["Web Design", "Design System"],
    tools: ["Claude Code", "Astro", "GitHub", "Vercel"],
    client: "Simply Sheets",
    clientUrl: "https://www.simplysheetdesign.com/",
    links: [
      { label: "Live site", href: "https://www.simplysheetdesign.com/" },
      { label: "Etsy shop", href: "https://simplysheetdesign.etsy.com/" },
    ],
    content: [
      {
        type: "text",
        heading: "The project",
        body: `<p>Simply Sheets sells budget spreadsheets for Google Sheets and Excel on Etsy. Etsy is a crowded place to be found, so the goal of this site is to bring people to the shop from search. It has plain-language guides on budgeting and debt, free calculators, and a page for each template that sends buyers to Etsy.</p><p>I designed and built the whole site: the brand, the design system, the code and the copy. What gets built next comes from what the analytics show.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-simplysheet-spreadsheet-rail.webp", alt: "The homepage spreadsheet carousel: a centered section heading, then the Couples Budget Spreadsheet's laptop mockup on a pale indigo panel, its neighbors peeking in from both edges, and round previous and next buttons below" },
        ],
      },
      {
        type: "text",
        heading: "One system, every page",
        body: `<p>The site is built from a small set of shared pieces: tokens, bands, one card anatomy, one badge, one button family, and one FAQ that writes its own structured data. The rule is simple: a new page should need no new CSS. A living style guide renders every piece from the real tokens, so it can't drift from the site.</p><p>The index pages show it best. Spreadsheets, articles and tools all open with the same hero and the same grid of cards, so adding a section to the site is a matter of content, not design.</p>`,
      },
      {
        type: "carousel",
        perView: 1,
        ratio: "16 / 10",
        cropTop: true,
        images: [
          { src: "/project-simplysheet-index-spreadsheets.webp", alt: "The spreadsheets index: a centered hero reading Budget Templates for Google Sheets and Excel, over a grid of template cards, each laptop mockup on its own light tint" },
          { src: "/project-simplysheet-index-articles.webp", alt: "The articles index: the same centered hero with topic filter pills, a search field, a sort menu and a grid of article cards with photos" },
          { src: "/project-simplysheet-index-tools.webp", alt: "The free tools index: the same centered hero over a grid of calculator cards, each with white line art on a navy stage" },
        ],
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-simplysheet-type.webp", alt: "The type scale in the Simply Sheets style guide, set in Geist: the hero, display, section and page title sizes, each labeled with its token and its fluid size" },
        ],
      },
      {
        type: "text",
        heading: "Built for search",
        body: `<p>Nearly all of the traffic comes from Google, so every decision supports that: one clear heading order, structured data on every page, and internal links that carry readers from a guide to a free calculator to the template that does the job for good. There are 14 free calculators and quizzes, and each one lives inside a related article and on its own page.</p><p>I track every link and button by what it is, not what it says, so GA4 can tell me which card, on which page, sends people to Etsy. Search Console data decides what comes next. The couples and paycheck guides exist because those were the topics the site already ranked close to.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-simplysheet-article.webp", alt: "An article page: an on-this-page list and a recommended template in the left rail, then the tag, title, date and a large photo" },
        ],
      },
      {
        type: "imageGrid",
        framed: true,
        sideBySide: true,
        images: [
          { src: "/project-simplysheet-article-faq.webp", alt: "The end of an article: four related articles as small cards with photos, then a frequently asked questions list with one answer open" },
          { src: "/project-simplysheet-calculator.webp", alt: "The biweekly paycheck calculator: $2,800 per paycheck becomes an average monthly income of $6,067, with a table of typical months, three-paycheck months, the monthly buffer and the yearly total" },
        ],
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-simplysheet-quiz.webp", alt: "The budgeting style quiz on a light sky panel, with a large heading, a button to take the 60-second quiz, and a card previewing its first question" },
        ],
      },
    ],
  },
  {
    slug: "shopping-agent-launch-page",
    title: "Shopping Agent Launch Page",
    year: 2026,
    description: "Page design and product visuals for BigCommerce's Shopping Agent launch, built from pre-release screenshots with a Claude skill that drafts images in Figma.",
    thumbnail: "/project-shopping-agent-thumbnail.svg",
    ogImage: "/project-shopping-agent-og.jpg",
    showOnHomepage: true,
    homepagePosition: 3,
    homepageWord: "visuals",
    tags: ["Visual Design", "Web Design", "Claude Skill", "Motion"],
    tools: ["Figma", "Claude", "Makeswift"],
    client: "BigCommerce",
    clientUrl: "https://www.bigcommerce.com/",
    links: [
      { label: "Live page", href: "https://www.bigcommerce.com/product/shopping-agent/" },
      { label: "Launch announcement", href: "https://www.linkedin.com/posts/poweredbycommerce_meet-shopping-agent-our-new-ai-powered-activity-7528121144281985025-Kc4c" },
    ],
    content: [
      {
        type: "text",
        heading: "Making a new AI feature easy to picture",
        body: `<p>Shopping Agent is a new <a href="https://www.bigcommerce.com/" target="_blank" rel="noopener noreferrer">BigCommerce</a> feature that answers shoppers' questions on a merchant's storefront and helps them find the right product. Product gave us the idea, a few screen recordings, and screenshots of the prototype before it shipped. My job was to turn that into a <a href="https://www.bigcommerce.com/product/shopping-agent/" target="_blank" rel="noopener noreferrer">landing page</a> people would understand at a glance.</p><p>I started from the copywriter's first draft, read the project brief, and ran a kickoff to agree on what the feature does, how it helps merchants, and how to make that clear on the page. Then I designed the page and every image on it. Shopping Agent launched in November 2026, and Commerce's <a href="https://www.linkedin.com/posts/poweredbycommerce_meet-shopping-agent-our-new-ai-powered-activity-7528121144281985025-Kc4c" target="_blank" rel="noopener noreferrer">launch announcement</a> leads with the page's hero visual.</p>`,
      },
      {
        type: "text",
        heading: "Showing the idea, not the screen",
        body: `<p>The product demos did their job, but they were dense and built for working, not for explaining. Each section of the page makes one point, so each visual keeps only what supports it: the sentiment panel drops the surrounding charts, and the product picks keep the conversation to one question and one answer. Everything on the storefront side traces back to the product recordings. Each visual below plays as it scrolls into view, and you can flip back to the product demo it came from.</p>`,
      },
      {
        type: "visualPair",
        title: "Control what the agent can do",
        beforeLabel: "Product demo",
        afterLabel: "On the page",
        before: { src: "/project-shopping-agent-proto-behavior.webp", alt: "The product demo's Behavior tab in the BigCommerce control panel, with a Skills list where Brand search, Product category search, Order history, Add to cart, View cart and View checkout are all switched on" },
        embed: { src: "/embeds/shopping-agent-behavior.html", ratio: "530 / 522", poster: "/project-shopping-agent-behavior-poster.webp", title: "Animated Behavior settings: Brand search, Product category search, Order history, Add to cart and View cart switch on one after another" },
      },
      {
        type: "visualPair",
        title: "Show the right products",
        beforeLabel: "Product demo",
        afterLabel: "On the page",
        before: { src: "/project-shopping-agent-proto-picks.webp", alt: "The product demo storefront for a movie poster store, with the agent's chat open on the right showing poster recommendations" },
        embed: { src: "/embeds/shopping-agent-picks.html", ratio: "530 / 522", poster: "/project-shopping-agent-picks-poster.webp", title: "Animated product picks: a shopper asks for beach sunglasses and the agent answers with Daybreak, Eclipse and Halo polarized sunglasses" },
      },
      {
        type: "visualPair",
        title: "Prove it converts",
        beforeLabel: "Product demo",
        afterLabel: "On the page",
        before: { src: "/project-shopping-agent-proto-dashboard.webp", alt: "The product demo's Shopping Agent dashboard: conversation totals, a purchase funnel, user sentiment, and agent impact on purchases with a 1.9x purchase conversion lift" },
        embed: { src: "/embeds/shopping-agent-impact.html", ratio: "530 / 522", poster: "/project-shopping-agent-impact-poster.webp", title: "Animated impact metrics: purchase rate bars of 10.5% with the agent and 5.4% without, then a 1.9× conversion lift, $105 average order value and $5,460 in agent-assisted revenue" },
      },
      {
        type: "visualPair",
        title: "Know how shoppers feel",
        beforeLabel: "Product demo",
        afterLabel: "On the page",
        hint: "Hover a row to switch sentiment",
        before: { src: "/project-shopping-agent-proto-dashboard.webp", alt: "The product demo's Shopping Agent dashboard, with the user sentiment card showing Positive, Neutral and Negative rows and a cursor over Positive" },
        embed: { src: "/embeds/shopping-agent-sentiment.html", ratio: "530 / 522", poster: "/project-shopping-agent-sentiment-poster.webp", title: "Animated sentiment card: Positive 72%, Neutral 21% and Negative 7% bars fill in turn, then hovering a row moves the highlight to it" },
      },
      {
        type: "text",
        heading: "Teaching Claude how we make images",
        body: `<p>Shopping Agent needed a family of images that looked like they belonged together and matched the rest of our site. I didn't prompt each one from scratch. I pointed a Claude skill at the images already on bigcommerce.com so it learned our style, brand tokens and a short set of motion rules. Give it a section of copy and it drafts the visual in Figma. I tighten each draft by hand and dictate notes on the rest, so my time goes into choices instead of pushing pixels.</p><p>The skill is a living file. When a review turns up a gap, I fix the skill instead of the one image. Our animations play once and stay short. When one invites a click, it now shows a quiet hover cue, because I added that rule after the first draft missed it. Every image after that gets it for free. Claude built the animations too, so they follow the same rules.</p>`,
      },
      {
        type: "text",
        heading: "Carried into the launch",
        body: `<p>The same visual system held up outside the page. When Shopping Agent launched, Commerce's <a href="https://www.linkedin.com/posts/poweredbycommerce_meet-shopping-agent-our-new-ai-powered-activity-7528121144281985025-Kc4c" target="_blank" rel="noopener noreferrer">LinkedIn announcement</a> reused the hero visual, recut for a portrait social post.</p>`,
      },
      {
        type: "imageGrid",
        sideBySide: true,
        images: [
          { src: "/project-shopping-agent-launch-post.webp", alt: "Commerce and BigCommerce launch post: a New Feature label, the headline Build, train, and deploy your very own AI-powered Shopping Agent for your BigCommerce storefront, and a storefront where a shopper asks for polarized sunglasses and the Shopping Agent answers Found two that fit with the Dune and Eclipse frames", caption: "The launch post on LinkedIn, built from the page's hero visual" },
        ],
      },
      {
        type: "text",
        heading: "The first month",
        body: `<p>Amplitude gave me a first read four weeks after launch. About 260 people visited, so I'm treating the numbers as early signs.</p><p>People read the page. Of the visitors who scrolled, about 45% reached the three-quarter mark, and about 1 in 5 made it to the end.</p><p>About 1 in 10 visits came from AI assistants such as ChatGPT. For a page about an AI feature, that's a second audience worth writing for. Assistants can't see the animations, so plain headings and clear definitions carry the page for them.</p><p>My next change is a call to action right after "Prove it converts," where the page shows the 1.9× conversion lift.</p>`,
      },
    ],
  },
  {
    slug: "making-web-animation-self-serve",
    title: "Making Web Animation Self-Serve",
    year: 2026,
    description: "A Makeswift component, a Claude skill, and motion guidelines that let designers and non-designers ship good animation to live pages without a dev ticket.",
    ogImage: "/project-shadow-embed-cover.png",
    thumbnail: "/project-shadow-embed-thumbnail-animated.svg",
    showOnHomepage: true,
    homepagePosition: 7,
    homepageWord: "motion",
    tags: ["Component Design", "Claude Skill", "Automation"],
    tools: ["Claude Code", "Claude", "Makeswift", "GSAP"],
    client: "BigCommerce",
    clientUrl: "https://www.bigcommerce.com/",
    content: [
      {
        type: "text",
        body: `<p>Our designers could quickly create animations with Claude, but publishing them was slow. They either needed developer reviews or custom components, which was too much overhead for one-off assets. I wanted to eliminate these delays while keeping our site safe from bugs and layout issues.</p>`,
      },
      {
        type: "text",
        heading: "It started with one code review",
        body: `<p>Our team designed a marquee of component pills for the <a href="https://www.bigcommerce.com/product/store-design/" target="_blank" rel="noopener noreferrer">Store Design page</a>. I animated it with Claude Code and opened a ticket for engineering to review the code. The review found four problems: the embed's colors could leak into the rest of the site, it could run twice and stack its animations, it loaded its animation library from an outside site, and screen readers read it twice. I turned those four issues into the first rules of a Claude skill.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          {
            src: "/project-claude-embed-marquee.webp",
            alt: "Two rows of black pills labeled with storefront components, such as Anchor Menu, Carousel, Gallery and Product Card, under the heading Your storefront toolkit, built in",
            caption: "The marquee on the live Store Design page",
          },
        ],
      },
      {
        type: "text",
        heading: "Asset or component was the first question",
        body: `<p>An asset, like an animation, is fixed content that looks and works the same wherever it appears. A component is something editors change or reuse, like a carousel, and it gets built and registered in the codebase. Assets had no safe way onto the page, so I built two pieces for them: a component that protects the page and a skill that protects the brand.</p>`,
      },
      {
        type: "pathway",
        question: "Asset or component?",
        chosen: { title: "Asset", note: "Fixed content, like an animation" },
        other: { title: "Component", note: "Reusable and editable, like a carousel" },
        columns: [
          {
            title: "Shadow Embed component",
            note: "Built once, reviewed once",
            steps: [
              { label: "Walls off the code", note: "Nothing leaks into the page" },
              { label: "Supplies the animation library", note: "Loaded once, from our own code" },
              { label: "Cleans up after itself", note: "Nothing left running" },
            ],
            result: "Protects the page",
            resultIcon: "shield",
          },
          {
            title: "Shadow Embed Builder skill",
            note: "Runs on every asset",
            accent: true,
            steps: [
              { label: "Brand colors and type", note: "Snapped to our tokens" },
              { label: "Motion and performance", note: "Pauses off screen, respects reduced motion" },
              { label: "Accessibility and search", note: "Contrast, labels, a crawlable image" },
            ],
            result: "Protects the brand",
            resultIcon: "swatch",
          },
        ],
      },
      {
        type: "text",
        eyebrow: { label: "Shadow Embed component", icon: "shield" },
        heading: "The component handles the risky parts of an embed",
        body: `<p>I built Shadow Embed directly in our codebase with Claude Code, for all three of our brand sites. It's a Makeswift component that runs a designer's code inside a Shadow DOM, so the animation's styles and scripts can't reach the rest of the page. It saves the asset's space before it loads so nothing jumps, removes everything when it leaves, and shows a placeholder still that search engines can read. In the editor, embed code comes first and every other setting folds into a group named for its task.</p>`,
      },
      {
        type: "text",
        eyebrow: { label: "Shadow Embed Builder skill", icon: "swatch" },
        heading: "The skill fixes the code and lists every change",
        body: `<p>Designers can build a new animation with the skill from the start, or hand it an existing one to clean up. For a component, it writes a spec instead of forcing it into an embed. For an asset, it snaps off-brand colors to tokens, darkens low-contrast text, and lists every change. If a designer says "keep the green," it stays, marked as approved.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          {
            src: "/project-shadow-embed-changelog.webp",
            alt: "A Claude chat: an uploaded shopping-agent-control-original.html file and the /shadow-embed-builder command, followed by a report grouped into Brand, Motion, Accessibility, and Needs dev or design review, ending with the finished embed file",
            caption: "A cleanup run in Claude, shortened",
          },
        ],
      },
      {
        type: "text",
        heading: "Built to go live without a ticket",
        body: `<p>Designers paste the cleaned-up code into the component, and the asset runs. Review happens once, for the system, instead of for every embed.</p>`,
      },
      {
        type: "process",
        rows: [
          {
            label: "Outsourced",
            note: "Freelancer or video producer",
            steps: [
              { label: "An animator builds it" },
              { label: "WebP or MP4 files handed off to design", slow: true },
              { label: "Uploaded to the site" },
            ],
          },
          {
            label: "In-house",
            note: "Built in Claude",
            steps: [
              { label: "A designer builds directly in Claude" },
              { label: "Ticket and developer code review", slow: true },
              { label: "Published to the site" },
            ],
          },
          {
            label: "Self-serve",
            note: "With Shadow Embed",
            accent: true,
            steps: [
              { label: "A designer builds it with the skill" },
              { label: "Pasted into Shadow Embed" },
              { label: "Live on the site", success: true },
            ],
          },
        ],
      },
      {
        type: "text",
        heading: "The last piece was guidance on the motion",
        body: `<p>With anyone able to ship an animation, the system needed one more thing: help choosing what that animation should do. Teammates outside design were building blog animations that ran long and asked readers to follow too much at once. So I wrote motion guidelines: a short internal page that sorts animation by what it's for, gives each kind a length and a trigger, and hands over a prompt to start from in Claude.</p><p>Here are three of the kinds, built with the skill and running live inside a shadow root, the same way the component runs them.</p>`,
      },
      {
        type: "motionExamples",
        items: [
          {
            embed: "/embeds/color-picker.html",
            ratio: "530 / 522",
            poster: "/project-shadow-embed-color-picker-poster.webp",
            alt: "A Colors settings panel with a color picker open beside it",
            title: "Waits for you",
            body: "Nothing moves until you do. Point at it or drag across it, and the handle follows.",
          },
          {
            embed: "/embeds/shopping-agent-sentiment.html",
            ratio: "530 / 522",
            poster: "/project-shopping-agent-sentiment-poster.webp",
            alt: "A user sentiment card with Positive, Neutral and Negative rows",
            title: "Plays once",
            body: "The bars fill once when it appears. Then it stays still.",
            interactive: false,
          },
          {
            embed: "/embeds/language-switcher.html",
            ratio: "364 / 420",
            poster: "/project-shadow-embed-language-switcher-poster.webp",
            alt: "A storefront product card for a leather armchair, with a language switcher above it set to English",
            title: "Plays, then waits",
            body: "A short demo plays once as it comes into view, then hands over. Pick a language to take it from there.",
            credit: "I edited and animated this illustration; I didn't draw it.",
          },
        ],
      },
      {
        type: "text",
        heading: "One question picks the motion",
        body: `<p>The guidelines end with a picker. Instead of learning the types first, a person chooses what their image is trying to do, like explain a process or show what a visitor can do, and it points them to the motion that fits. It's the same idea as asking asset or component: start with the goal, and the rules follow.</p>`,
      },
      {
        type: "text",
        heading: "Shaped by the team, used by the team",
        body: `<p>Our senior engineering manager's review set the skill's first rules, and they made it the replacement for our old embed skill. An SEO specialist added the search rules and caught a conflict with the accessibility ones. Now teammates outside design use the guidelines to cut their blog animations down to one clear idea at a time.</p>`,
      },
    ],
  },
  {
    slug: "commerce-multi-brand-system",
    title: "Multi-brand Figma Design System",
    year: 2026,
    description: "Four separate Figma libraries for Commerce, BigCommerce, Feedonomics, and Makeswift, merged into one multi-brand design system with shared tokens and brand modes.",
    ogImage: "/project-multi-brand1.jpg",
    thumbnail: "/multi-brand-modes-animated.svg",
    showOnHomepage: true,
    homepagePosition: 2,
    homepageStart: 2.45,
    homepageWord: "systems",
    tags: ["Design System"],
    tools: ["Figma"],
    client: "Commerce",
    clientUrl: "https://www.commerce.com/",
    content: [
      {
        type: "text",
        heading: "One System for Three Brands",
        body: `<p>Commerce is the parent company behind <a href="https://www.bigcommerce.com/" target="_blank" rel="noopener noreferrer">BigCommerce</a>, <a href="https://feedonomics.com/" target="_blank" rel="noopener noreferrer">Feedonomics</a>, and <a href="https://www.makeswift.com/" target="_blank" rel="noopener noreferrer">Makeswift</a>. Commerce and each of its brands had their own design system, with separate Figma files, token libraries, and component patterns. That added up to four systems. Over time, maintaining them independently became increasingly difficult. Designers mixed up color and type tokens between files, names didn't line up, and there was no reliable shared source of truth.</p><p>I led the effort to bring these systems together into one shared design system, and I made the architectural calls behind it: how the brands share a foundation, how the tokens are structured, and how different teams would use it day to day. The finished library supports three brand identities, Commerce, BigCommerce, and Feedonomics, without sacrificing what makes each one distinct.</p><p>The challenge went beyond consolidating design assets. The system needed to work for a diverse group of people, from web designers and developers to marketers, publishers, and CRO specialists, each with different needs and levels of design-system experience.</p>`,
      },
      {
        type: "text",
        heading: "A Shared Foundation, Built for Each Brand",
        body: `<p>Rather than forcing the brands into a single visual language, I built the system around a shared foundation with distinct brand-specific styling, so each brand still looks the way it does on its live site.</p><p>The architecture separates foundational design decisions from brand-level styling, allowing colors, typography, and other visual properties to adapt based on the selected brand. Each brand also has a mobile mode, so the system stays consistent across screen sizes.</p>`,
      },
      {
        type: "text",
        heading: "One Token Name, a Value per Brand",
        body: `<p>The foundation has two layers. <strong>Primitive variables</strong> hold the raw values: every brand's color ramps, the fonts, and shared number scales for frame widths, containers, padding, spacing, and motion. <strong>Brand variables</strong> are the semantic layer. They give those values a job, like text color, surface, or heading size, and each one carries a value for Commerce (CM), BigCommerce (BC), and Feedonomics (FDX).</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/multi-brand-tokens-scroll-animated.svg", alt: "The Brand collection of the Multi-Brand Figma library scrolling from text color and typeface tokens through font size, letter spacing, and line height, with a value for CM, BC, and FDX in every row" },
        ],
      },
      {
        type: "text",
        heading: "Built Around How People Actually Work",
        body: `<p>A shared design system is only useful if people can actually use it, so I designed the component and section library around how different teams work. Web designers needed the flexibility to build and customize layouts. Marketers, publishers, and CRO specialists needed a simpler way to create and update pages without having to understand the underlying design tokens.</p><p>Because components and sections are connected directly to the brand mode, much of the visual complexity happens automatically. Drop in a hero, set the brand on the outer frame, and typography, spacing, and surface colors update together, with no token knowledge required. The balance I kept aiming for was a system that's as easy as possible for people who don't work in Figma every day and as powerful as possible for web designers.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/multi-brand-sections-animated.svg", alt: "The Multi-Brand section library in Figma, grouped into Hero, Section Header, Multi Column, Card, Metrics and Stats, and Logo Showcase, beside a six-card Multi Column section that switches between the CM, BC and FDX modes as its colors, spacing and type change with the Mode menu" },
        ],
      },
      {
        type: "text",
        heading: "Set the Brand Once",
        body: `<p>Here's what that looks like on a real page. A designer sets the brand once and then only picks shared styles and tokens. On a Feedonomics page, the hero headline uses <em>Display 2</em> from the Multi-Brand text styles and resolves to 64/70.4. The hero section is filled with <em>Surface/Inverse</em>, which is Navy for Feedonomics. Neither one has a hex value or a brand-specific style attached.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/multi-brand-applied-type.webp", alt: "Feedonomics product page in Figma with the hero headline selected and the Multi-Brand text styles menu showing Display 2 at 64/70.4", caption: "Type: Display 2 from the Multi-Brand library resolves to the Feedonomics size." },
          { src: "/multi-brand-applied-surface.webp", alt: "The same Feedonomics page in Figma with the hero section selected and its fill set to the Surface/Inverse token from the Multi-Brand library", caption: "Surface: the hero is filled with Surface/Inverse, not a brand color." },
        ],
      },
      {
        type: "text",
        heading: "A Scalable Foundation",
        body: `<p>The consolidated system brings three distinct brand experiences into one shared library. The final architecture includes 131 primitive variables and 115 brand variables across six modes, supported by a reusable library of sections and components spanning heroes, carousels, accordions, CTAs, feature layouts, and more.</p><p>Beyond reducing duplication, the system gives teams a more consistent way to create and maintain web experiences across the organization. Instead of maintaining separate systems for each brand, they work from a common foundation that can evolve as the brands and their needs change.</p>`,
      },
    ],
  },
  {
    slug: "feedonomics-rebrand-design-system",
    title: "Feedonomics Rebrand & Design System",
    year: 2026,
    description: "A Feedonomics rebrand built on multi-brand Figma tokens, engineering-ready component specs, and a developer review loop, shipped in Makeswift.",
    ogImage: "/project-feedonomics-og.jpg",
    thumbnail: "/feedonomics-data-journey-hover-animated.svg",
    showOnHomepage: false,
    tags: ["Design System", "Web Design"],
    tools: ["Figma", "Makeswift", "Contentful"],
    client: "Feedonomics",
    clientUrl: "https://feedonomics.com/",
    content: [
      {
        type: "text",
        heading: "The Project",
        body: `<p><a href="https://feedonomics.com/" target="_blank" rel="noopener noreferrer">Feedonomics</a> is one of three brands under <a href="https://www.commerce.com/" target="_blank" rel="noopener noreferrer">Commerce</a>, alongside <a href="https://www.bigcommerce.com/" target="_blank" rel="noopener noreferrer">BigCommerce</a> and <a href="https://www.makeswift.com/" target="_blank" rel="noopener noreferrer">Makeswift</a>. What started as a brand refresh turned into a full rebrand over six months. Everything but the logo changed. At the same time, the site moved to the setup BigCommerce already used: <strong>Makeswift</strong>, a visual page builder where publishers assemble pages from components our developers build, and <strong>Contentful</strong> for content.</p><p>That timing shaped the work. A new brand usually arrives as guidelines and mockups. Here it had to arrive as a working system: tokens, components, and templates that could be built once in Makeswift and that publishers could use to make new pages long after launch, without a designer laying out each one. I led that system.</p>`,
      },
      {
        type: "compare",
        before: { src: "/project-feedonomics2.webp", alt: "The previous Feedonomics homepage, a long page in dark navy and bright blue", label: "Before" },
        after: { src: "/feedonomics-homepage.webp", alt: "The redesigned Feedonomics homepage with the headline Go from invisible to everywhere", label: "After" },
        liveUrl: "https://feedonomics.com/",
      },
      {
        type: "text",
        heading: "The Team",
        body: `<p>Four of us did this work. <a href="https://www.linkedin.com/in/robrodriguezwork/" target="_blank" rel="noopener noreferrer"><strong>Rob Rodriguez</strong></a> led brand and art direction: color, gradients, type pairing, and brand graphics. <a href="https://www.linkedin.com/in/sydneybonner-copywritingconsultant/" target="_blank" rel="noopener noreferrer"><strong>Sydney Bonner</strong></a>, our copywriter, was the brains behind the brand's tone and voice. She moved the homepage from "The market leader in product feed management" to "Go from invisible to everywhere," and her copy guidelines set the rules: lead with benefits instead of features, write for everyone from executives to engineers, and sound like clever, confident feed nerds. <a href="https://www.linkedin.com/in/jc-roque/" target="_blank" rel="noopener noreferrer"><strong>Juan Roque</strong></a>, our senior web designer, designed and built most of the pages. I owned the design system: the Feedonomics tokens in our multi-brand Figma library, the component specs, and the build in Makeswift.</p><p>Rob's brand decisions became tokens I could name and hand to developers, and Juan's pages tested each component before it went to development.</p>`,
      },
      {
        type: "text",
        heading: "The Goals",
        body: `<p>Before building anything, I wrote down what the system had to do:</p><ul><li><strong>One source of truth.</strong> Feedonomics tokens live in the same Figma library as Commerce and BigCommerce.</li><li><strong>Tokens do the styling.</strong> Set the brand, pick a surface, and type, color, and spacing follow. No hex values typed into pages.</li><li><strong>Specs answer the questions.</strong> Every component documents its layout, states, motion, and breakpoints.</li><li><strong>Publishers can build pages on their own.</strong> A short list of Makeswift settings, clear names, and good defaults.</li><li><strong>Three sign-offs.</strong> Design, web publishing, and SEO approve every component.</li></ul>`,
      },
      {
        type: "text",
        heading: "From Brand to Tokens",
        body: `<p>Rob's brand work came to me as colors, type, and art direction. My first job was giving those decisions names. I added Feedonomics to our <a href="/work/commerce-multi-brand-system">multi-brand Figma library</a>, next to Commerce and BigCommerce, with the same token names and structure, so a component built once works for all three brands.</p><p>Raw values, including 26 Feedonomics colors, sit underneath. Components only use tokens that describe a job, like text color, surface, or padding. A section is filled with <em>Surface/Inverse</em>, not Navy. Set a page file to Feedonomics once, and every component picks up the right colors, type, and spacing. Nobody types a hex value, and moving a component from BigCommerce to Feedonomics is one setting.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/multi-brand-tokens-scroll-animated.svg", alt: "The Brand collection of the Multi-Brand Figma library scrolling from text color and typeface tokens through font size, letter spacing, and line height, with a value for CM, BC, and FDX in every row" },
        ],
      },
      {
        type: "text",
        heading: "Keeping Figma and Makeswift in Step",
        body: `<p>Figma is where the pages are designed. Makeswift is where they're built and published. The two don't connect, so I rebuilt the same color and type tokens by hand in Makeswift, with matching names. A designer choosing <em>Display 2</em> or the Stone surface in Figma and a publisher choosing the same thing in Makeswift get the same result, which is what keeps the live pages matching the designs. The advertising page below shows them on a finished page.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/feedonomics-makeswift-tokens-combined.webp", alt: "Two Makeswift design panels side by side on a dark background: the Feedonomics brand colors from Navy to Stone, and the text styles from Display 1 at 72px to Heading 5 at 24px", caption: "Makeswift · The same color and type tokens, rebuilt by hand" },
        ],
      },
      {
        type: "compare",
        before: { src: "/project-feedonomics4.webp", alt: "The previous Feedonomics advertising feed management page", label: "Before" },
        after: { src: "/project-feedonomics5.webp", alt: "The redesigned Feedonomics advertising feed management page", label: "After" },
        liveUrl: "https://feedonomics.com/product/advertising-feed-management/",
      },
      {
        type: "text",
        heading: "A Kitchen Sink for Publishers",
        body: `<p>In Makeswift I also built what we call the kitchen sink: about 50 ready-made sections on the same tokens, organized into folders for foundations, components, sections, motion, and full pages. It's the publishers' starting point. They pick a hero, a card grid, a carousel, an FAQ, or a form, drop in their content, and get a page that's on brand without waiting on a designer to lay it out.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-feedonomics-kitchen-sink.svg", alt: "The Makeswift pages panel with the Kitchen Sink open and Multi-Column selected under Sections, beside two of its sections: a two-column layout with an image, text and four stats, and a three-column layout with a heading, a button and six text blocks", caption: "The kitchen sink in Makeswift, with two of the Multi-Column sections" },
        ],
      },
      {
        type: "text",
        heading: "Documentation for Developers",
        body: `<p>Developers built the components, so every decision had to be written down. Every component and page template has a documentation frame in Figma covering content rules, states, motion timing, four breakpoints, and the Makeswift settings publishers can change, with their names and defaults. Each frame's label carries its status, Ready for Review, Ready for Dev, or approved, so developers could always tell what was safe to build.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-feedonomics-docs-overview.webp", alt: "Figma documentation page with frames for Resources Featured Hero, Resources Feed, Blog L3, Secondary Navigation, Eyebrow, and Breadcrumbs, each labeled with its review status", caption: "The documentation page, with each frame's status in its label" },
          { src: "/project-feedonomics-docs-breakpoints.webp", alt: "Success story child page spec showing desktop, desktop small, tablet, and mobile layouts, each at rest and on scroll", caption: "Success story template: four breakpoints, at rest and on scroll" },
        ],
      },
      {
        type: "text",
        heading: "The Review Process",
        body: `<p>Once a component was built, it went through the <strong>FDX Component Review</strong>, the doc where we worked through all nearly 40 components and page templates with developers. Each one has a tab linked to its Makeswift test page and moved through the same statuses: not started, in review, in development, and approved. Approved meant design, web publishing, and SEO had all signed off.</p><p>I led design review, and more than 60 of the notes are mine. Many were about the publisher's side of a component, not just how it looked. On the Standard Card, I removed hover effects from cards without a link, cut three link settings that caused spacing problems, and set one default button. On the scroll-in container, I set an 800ms default transition, added a setting for when the animation starts, and grouped related settings into a folder so the panel is easier to use.</p><p>SEO and accessibility fixes went through the same process. Linked cards became real links, and accordion titles changed from H5 to H3 without looking any different. Because those fixes live in the components, every page gets them.</p>`,
      },
      {
        type: "text",
        heading: "The Component System, in Full",
        body: `<p>Here's everything we designed, documented, and shipped, grouped by what it does.</p>`,
      },
      {
        type: "componentTable",
        groups: [
          {
            category: "Navigation & Structure",
            items: ["Primary Navigation (Mega Menu)", "Secondary Navigation", "Breadcrumbs", "Footer"],
          },
          {
            category: "Content & Typography",
            items: ["Eyebrow", "Bulleted & Numbered Lists", "Gradient Text", "Quote Block", "Icon System"],
          },
          {
            category: "Interactive & Motion",
            items: [
              "Accordion",
              "Pill Tabs",
              "Carousel",
              "Scroll-Triggered Reveal",
              "Expanding CTA Banner",
              "Text Animation (Typewriter Effects)",
              "Scroll Progress Bar",
              "Animated Illustrations (Lottie)",
            ],
          },
          {
            category: "Media",
            items: ["Custom Video Embed", "Video Thumbnail Card", "Logo Grid"],
          },
          {
            category: "Data, Cards & Forms",
            items: ["Data Table", "Embedded Table", "Lead Capture Form", "Buttons & Button Group", "Standard Card", "Banner"],
          },
          {
            category: "Layout Templates",
            items: [
              "River Layout (Alternating Media + Text)",
              "Resources Hub",
              "Blog Home & Article Template",
              "Success Stories Hub & Template",
              "Guides & Whitepapers Hub",
              "Webinars Hub",
              "Integrations Directory",
            ],
          },
        ],
      },
      {
        type: "text",
        heading: "A Resources System That Scales",
        body: `<p>The biggest piece of the project was the resources section. Feedonomics has a blog, success stories, webinars, and gated guides and whitepapers, and the old site built each one separately. I designed one layout system for the resources hub, plus child page templates that reuse as much of it as possible and only change what each content type needs. For publishers, that means one way of working across every kind of resource.</p>`,
      },
      {
        type: "compare",
        before: { src: "/project-feedonomics9.webp", alt: "The previous Feedonomics blog page with featured and recent posts", label: "Before" },
        after: { src: "/project-feedonomics10.webp", alt: "The redesigned Feedonomics resources page with featured blogs, filters, and a grid of articles", label: "After" },
        liveUrl: "https://feedonomics.com/blog/",
      },
      {
        type: "text",
        body: `<p>The blog post template follows the same approach: the Stone background, a table of contents that follows you as you scroll, and a key highlights box at the top. Success stories, webinars, and guides use the same frame.</p>`,
      },
      {
        type: "compare",
        before: { src: "/project-feedonomics-blog-child-before.webp", alt: "The previous Feedonomics blog post template, a white page with a single article column and a sidebar of search, popular posts, categories, and a subscribe box", label: "Before" },
        after: { src: "/project-feedonomics-blog-child-after.webp", alt: "The redesigned Feedonomics blog post template on a stone background, with a table of contents, share links, and newsletter signup in the left rail and a key highlights card above the article", label: "After" },
      },
      {
        type: "text",
        heading: "Build the system in the order people need it",
        body: `<p>If you're doing a rebrand and a platform move at the same time, build the system in the order people will need it. Tokens first, so the brand has names before it has pages. Then documentation, so developers build from specs instead of screenshots. Then a review process with real sign-offs, so "done" means the same thing to design, publishing, and SEO.</p><p>The real test of a design system is whether someone who wasn't on the project can build a page next quarter without breaking anything. That's what we built this for.</p>`,
      },
    ],
  },
  {
    slug: "brand-systems-claude-design",
    title: "Brand Systems in Claude Design",
    year: 2026,
    description: "Three Claude Design systems for Commerce, BigCommerce, and Feedonomics that let anyone at the company build on-brand decks without waiting on design.",
    ogImage: "/project-claude-design1.jpg",
    thumbnail: "/brand-systems-deck-typing-animated.svg",
    showOnHomepage: false,
    homepageWord: "workflows",
    tags: ["Design System", "Automation"],
    tools: ["Claude Design", "Claude", "Figma"],
    client: "Commerce",
    clientUrl: "https://www.commerce.com/",
    content: [
      {
        type: "text",
        heading: "The Opportunity",
        body: `<p>Commerce is the parent company behind <a href="https://www.bigcommerce.com/" target="_blank" rel="noopener noreferrer">BigCommerce</a> and <a href="https://feedonomics.com/" target="_blank" rel="noopener noreferrer">Feedonomics</a>: three brands, each with its own colors, type, and voice, and one design team supporting all of them.</p><p>A lot of what reaches that team is decks, built in Google Slides by people outside design. We had already given them a template deck with more than 100 slides, but sticking to it is hard under deadline with no design background. Copy blew past the character counts, slides filled with text, and cleanup reached us at the last minute, with fonts drifted and logos stretched. We had no way to manage how the template was used.</p><p>When <strong>Claude Design</strong> came out, I saw a way to meet people where they are: a system anyone at the company can open to make on-brand work without a designer in the room. Making that reliable came down to one principle: the rules live in the system, not the prompt.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          {
            src: "/project-brand-systems-list.webp",
            alt: "Claude Design's design systems list filtered to Marketing, showing the BigCommerce, Feedonomics, and Commerce systems, all published, with Commerce marked as the org default",
            caption: "The three marketing systems in Claude Design. Commerce is the org default because it's the parent brand.",
          },
        ],
      },
      {
        type: "text",
        heading: "Who It's For",
        body: `<p>This was built for everyone outside design: sales, marketing, product, content writers, and leadership, all the way up to our CEO. They wanted to get decks done quickly. The brand team needed the last-minute cleanup to stop and needed to trust what went out under our brands. I learned what each group needed from the work itself: the requests in our queue, the decks that came back overloaded with copy, and the pressure cleanup put on the designers.</p><p>Most of these people don't know what a token is or why a logo needs clear space, and shouldn't have to. So I set four goals before building anything:</p><ul><li><strong>On brand without a designer.</strong> Someone who has never opened a brand guide still gets colors, type, logos, and voice right.</li><li><strong>One system per brand.</strong> None of them borrow from the others.</li><li><strong>Rules live in the system, not the prompt.</strong> A rule in a prompt depends on someone remembering to type it. A rule in the system applies to everyone.</li><li><strong>Get people 90% of the way there.</strong> The system handles layout, type, and brand, and people add their own images and final details.</li></ul>`,
      },
      {
        type: "text",
        heading: "Building Each System",
        body: `<p>Every system started from the same three documents: the brand guidelines, a token spec exported from our <a href="/work/commerce-multi-brand-system">multi-brand Figma system</a>, and an output spec listing what the system should produce and at what size. From those, Claude Design built the tokens, type, logos, voice rules, a marketing UI kit, and a slide system for each brand, and any brand we add later can start the same way.</p><p>Getting from a first draft to something people could trust took a lot of iteration. I gave feedback the way I would in a design review ("Cards across the deck feel too bubbly, tighten them up"), and I pressure-tested Claude Design's proposed fixes in a second Claude chat before accepting them. That caught bugs faster and kept every fix at the system level instead of on one slide.</p>`,
      },
      {
        type: "text",
        heading: "Three Brands, Three Systems",
        body: `<p>My first instinct was one system for every brand, and it didn't work. When brands share a system, Feedonomics pages pick up BigCommerce styling and sister-brand logos show up where they shouldn't. People can hold brand context in their heads, and AI can't. So each brand got its own system, and each one forbids the others' tokens, type, and visuals, the same principle as our Figma library: shared foundations, separate brands.</p>`,
      },
      {
        type: "componentTable",
        groups: [
          {
            category: "Commerce",
            items: ["\"We mean business.\"", "Pearl and Indigo surfaces, Iris accents", "One highlighter per slide", "Executive, portfolio-level voice", "The org default for new projects"],
          },
          {
            category: "BigCommerce",
            items: ["\"Outgrow the ordinary.\"", "White surfaces, BC Blue for every CTA", "Second person, sentence case, no exclamation points", "Confident, outcome-first voice"],
          },
          {
            category: "Feedonomics",
            items: ["\"Go from invisible to everywhere.\"", "Stone and Navy, Peach as a small accent", "Clever, unapologetic voice, \"Powered by nerds\"", "One-pager and PDF templates"],
          },
        ],
      },
      {
        type: "text",
        heading: "Decks, the Biggest Time Saver",
        body: `<p>Decks are what people outside design build most often and what drifts off brand fastest, so that's where the systems save the most time.</p><p>Each system has its own slide set at 1920×1080: covers, section dividers, content, stats, big quotes, card grids, tables, and closing slides. Someone picks a brand, describes what they need in plain language, and gets a deck that's about 90% of the way there. They finish it with their own images and a few details.</p><p>The original template asked people to follow character counts, and most didn't. So instead of asking, the system builds limits into the layouts. Headlines and quotes step down in size as they get longer, a feature-card slide holds two to four cards, only one phrase per slide can be highlighted, and nothing enters the footer zone. A preflight check flags text at risk of clipping.</p>`,
      },
      {
        type: "text",
        body: `<h3>The Claude Design template</h3><p>The Commerce template deck built in Claude Design, plus a few of the extra layouts the system can pull from.</p>`,
      },
      {
        type: "carousel",
        perView: 1,
        ratio: "16 / 9",
        images: [
          { src: "/project-brand-systems-template-01.webp", alt: "Commerce deck cover on Pearl with the headline We're powering what's next and the Commerce logo", caption: "01 · Cover" },
          { src: "/project-brand-systems-template-02.webp", alt: "Commerce family slide with three white cards for BigCommerce, Feedonomics, and Makeswift", caption: "02 · The family" },
          { src: "/project-brand-systems-template-05.webp", alt: "Four numbered purpose cards in Iris, Indigo, Lilac, and a pale lime highlight", caption: "03 · Numbered grid" },
          { src: "/project-brand-systems-template-06.webp", alt: "Layered ecosystem diagram with reach, storefront, data feed, visual experience, and a Commerce core foundation", caption: "04 · Ecosystem diagram" },
          { src: "/project-brand-systems-template-07.webp", alt: "Hero stat layout with a large 60K+ figure beside a short headline and supporting copy", caption: "05 · Hero stat" },
          { src: "/project-brand-systems-template-08.webp", alt: "Timeline layout marking milestones from 2009 to 2026", caption: "06 · Timeline" },
          { src: "/project-brand-systems-template-09.webp", alt: "Roadmap layout with four workstreams across four quarters in Iris, Indigo, and Lilac blocks", caption: "07 · Roadmap" },
          { src: "/project-brand-systems-template-10.webp", alt: "Comparison matrix showing which capabilities BigCommerce, Feedonomics, and Makeswift cover", caption: "08 · Comparison table" },
          { src: "/project-brand-systems-template-11.webp", alt: "Dark Indigo quarter plan with four columns of commitments", caption: "09 · Quarter plan, dark" },
          { src: "/project-brand-systems-template-12.webp", alt: "Closing slide on Indigo with the line We mean business and contact links", caption: "10 · Closing" },
        ],
      },
      {
        type: "text",
        heading: "From Sample Copy to a Finished Deck",
        body: `<p>To test it, I wrote a sample copy doc the way a coworker would: plain notes with the copy for each slide, no design direction, and a line saying "keep it simple, most people watching aren't designers." I gave it to the Commerce system, named a few layouts like stats and a big quote, and let it handle the rest. The deck looks nothing like the template, but every slide follows the same rules: the logo, page number, and legal line in the same places, one type scale and set of margins, and surfaces that stay in the Commerce palette, with a row of stats sharing one color.</p><p>Anyone can write the notes. The system makes sure the result looks like Commerce.</p>`,
      },
      {
        type: "text",
        body: `<h3>The output</h3><p>The deck the Commerce system built from that sample copy doc.</p>`,
      },
      {
        type: "carousel",
        perView: 1,
        ratio: "16 / 9",
        images: [
          { src: "/project-brand-systems-output-01.webp", alt: "Cover slide reading Make it on brand, without the wait, with presenter and date", caption: "01 · Cover" },
          { src: "/project-brand-systems-output-02.webp", alt: "Why we built this slide with the headline on the left and the problem statement on the right", caption: "02 · Why we built this" },
          { src: "/project-brand-systems-output-03.webp", alt: "Stats slide with three cards: 3 brand systems, 90% of the way there, and 5 minutes to learn", caption: "03 · Stats" },
          { src: "/project-brand-systems-output-04.webp", alt: "Three numbered step cards: pick your brand, describe what you need, finish it", caption: "04 · Three steps" },
          { src: "/project-brand-systems-output-05.webp", alt: "Three brands, ready to go, with a color swatch card for Commerce, BigCommerce, and Feedonomics", caption: "05 · Three brands" },
          { src: "/project-brand-systems-output-06.webp", alt: "Section divider on Indigo reading What it takes care of", caption: "06 · Section divider" },
          { src: "/project-brand-systems-output-07.webp", alt: "What's in every system: six cards for colors, type, logos, layouts, icons, and voice", caption: "07 · What's in every system" },
          { src: "/project-brand-systems-output-08.webp", alt: "Two columns comparing what the system handles in an Iris card with what you handle in a white card", caption: "08 · Two columns" },
          { src: "/project-brand-systems-output-09.webp", alt: "Big quote slide reading Every rule lives in the system, so you don't have to remember it", caption: "09 · Big quote" },
          { src: "/project-brand-systems-output-10.webp", alt: "Closing slide on Indigo reading Questions? with a pointer to the walkthrough video", caption: "10 · Closing" },
        ],
      },
      {
        type: "text",
        heading: "Rules Written From Real Decks",
        body: `<p>Most of the rules in the deck systems exist because a deck went wrong. A logo got a vertical line and a tagline next to it. A row of cards got a different accent color on each one. Three stats came back in three different colors. Each time, the fix went into the system, not into one deck, so it never happened again.</p><p>The Commerce system goes a step further. It checks every deck and flags anything that breaks a brand rule: an accent color taking over too much of a slide, more than one highlighted phrase, text below the size floor, a hand-built footer, a paraphrased legal line. Problems get caught before anyone on the brand team has to review them.</p><p>That patient job of writing rules in response to failure rarely makes it into a portfolio, but it's most of the actual craft.</p>`,
      },
      {
        type: "text",
        heading: "Who Uses It for What",
        body: `<p>Not everything should be self-serve. A rough wireframe that's slightly off costs nothing. A deck that's off brand in front of a customer does. I worked out where the lines should sit with our creative director, who knew how requests actually move through the creative team, and we decided based on stakes:</p><ul><li><strong>Decks are self-serve.</strong> The slide system has tight enough structure to hold the brand on its own.</li><li><strong>One-pagers and PDFs go through design.</strong> The system handles the layout, and a designer finishes and reviews it. The case study template grew into its own project, <a href="/work/claude-design-case-study-pdfs">a case study PDF system</a> that replaced hand-built InDesign files.</li><li><strong>Landing page wireframes start in Claude Design.</strong> The web team starts from a structure instead of a blank page.</li></ul>`,
      },
      {
        type: "text",
        heading: "Rolling It Out",
        body: `<p>A system only helps if people know it exists and trust it. I recorded a five-minute Loom that skips tokens and components and sticks to the steps: pick your brand, describe what you need, add your images, share. Commerce is the org default, so new projects in Claude Design start on the parent brand unless someone chooses BigCommerce or Feedonomics.</p>`,
      },
      {
        type: "text",
        heading: "What I Can and Can't Measure",
        body: `<p>The clearest signal I have is our Asana queue. Since the systems went live, deck requests have taken a smaller share of design intake, and a handful of review and proof requests still come in, mostly from partner and event teams the deck system wasn't built for.</p><p>Asana can't show the outcome I cared about most. A deck someone builds in Claude Design never becomes a ticket, so the work that no longer reaches the brand team appears nowhere in the data. I don't have usage counts from Claude Design yet, so my next step is getting that visibility, along with extending the system to the partner and event decks that still come to us.</p>`,
      },
      {
        type: "text",
        heading: "Build it for the people who aren't designers",
        body: `<p>The interesting part of this project wasn't the AI. It was deciding where each rule should live and how much to leave to people. Start from real specs, not screenshots, so every system is built the same way. Give each brand its own system, because AI doesn't handle ambiguity well. Put the rules in the system, so they hold no matter who's typing. And aim for 90%, not 100%. The system handles structure and brand, people bring the content, images, and final details, and anything high stakes still goes through a designer.</p>`,
      },
    ],
  },
  {
    slug: "rhow-coffee",
    title: "RHOW Coffee",
    year: 2026,
    description: "Brand identity for RHOW Coffee, a specialty coffee shop in Massillon, Ohio: a swan mark, logo suite, color palette, and illustration.",
    ogImage: "/project-rhow-coffee02.jpg",
    thumbnail: "/rhow-logo-spec-animated-dark.svg",
    showOnHomepage: true,
    homepagePosition: 4,
    homepageStart: 0.9,
    homepageWord: "brands",
    tags: ["Branding", "Illustration"],
    tools: ["Adobe Illustrator", "Figma"],
    client: "RHOW Coffee",
    clientUrl: "https://www.instagram.com/rhowcoffee",
    content: [
      {
        type: "text",
        heading: "Design Philosophy",
        body: `<p><a href="https://www.instagram.com/rhowcoffee?igsh=MTM5OHBjODF1dTlybQ%3D%3D" target="_blank" rel="noopener noreferrer">Rhow Coffee</a> is a specialty coffee shop in Massillon, Ohio, owned by David Hurley. The name is shorthand for his own philosophy, Rise Humbly Over Worry, control what you can control and let the rest go. That mindset shaped what he wanted the shop to be: less a place to grab a cup and go, more a room built for staying awhile, whether that's a business meeting, a first date, or old friends catching up.</p><p>The identity needed the same restraint. It's built around a custom-traced logotype and a swan mark. David asked for the swan specifically, as a nod to black swan latte art and a symbol with personal meaning for him. The mark is geometric and architectural, but warm enough to suit a place people want to stay awhile.</p>`,
      },
      {
        type: "text",
        body: `<p>A single lockup was never going to cover everything. The identity had to work on a cup sleeve, a front window, and a sign read from across the lot, so I drew the primary mark out into a small suite. The full badge keeps the circular RHOW COFFEE type when there's room for it. When there isn't, the swan steps out of the circle and sits beside the wordmark. Every version is built on the same geometry, so the suite reads as one brand rather than a set of loosely related logos.</p>`,
      },
      {
        type: "imageGrid",
        images: [{ src: "/rhow-logo-suite-animated.svg", alt: "RHOW Coffee logo suite: the circular swan badge, a horizontal lockup, a wordmark, and the swan icon on its own" }],
      },
      {
        type: "text",
        body: `<p>The palette follows the same thinking. Near black and a warm off white do the everyday work. Two blues add enough contrast to keep the system from going flat without competing with the swan, and dark walnut is the one warm accent, kept rare so it stands out when it's used.</p>`,
      },
      {
        type: "imageGrid",
        images: [{ src: "/rhow-palette-animated.svg", alt: "RHOW Coffee color palette: Shadow Grey, Parchment, Steel Blue, Blue Slate, and Dark Walnut" }],
      },
      {
        type: "text",
        heading: "From the Door to the Cup",
        body: `<p>The brand shows up across the shop: the signage, the front door, the menu display, and the retail shelving. Every piece was designed to work on those physical surfaces without losing the restraint of the primary mark.</p><p><a href="https://www.instagram.com/rhowcoffee?igsh=MTM5OHBjODF1dTlybQ%3D%3D" target="_blank" rel="noopener noreferrer">You can follow RHOW Coffee Instagram here.</a></p>`,
      },
      {
        type: "text",
        body: `<p>Curious about David's path to owning RHOW? He shared the full story, from working the counter to buying the shop, in <a href="https://texascoffeeschool.com/buying-a-coffee-shop-meet-the-owner-of-rhow-coffee/" target="_blank" rel="noopener noreferrer">this interview with Texas Coffee School</a>.</p>`,
      },
      {
        type: "divider",
      },
      {
        type: "text",
        heading: "A Look Around the Shop",
        body: `<p>See the full brand book in motion in <a href="https://www.instagram.com/p/DTDZLLxkU5z/" target="_blank" rel="noopener noreferrer">this Instagram video</a>.</p>`,
      },
      {
        type: "imageGrid",
        images: [{ src: "/project-rhow-coffee07.webp", alt: "RHOW Coffee storefront with the wordmark sign above the entrance and the swan badge on the windows" }],
      },
      {
        type: "imageGrid",
        images: [{ src: "/project-rhow-coffee01.webp", alt: "Hands holding a RHOW Coffee tray with a latte, an iced coffee, a muffin, and a pastry bar" }],
      },
      {
        type: "imageGrid",
        images: [{ src: "/project-rhow-coffee17.webp", alt: "The swan badge applied to the glass of the RHOW Coffee front door" }],
      },
      {
        type: "divider",
      },
      {
        type: "text",
        heading: "More Shots from the Shop",
        body: "",
      },
      {
        type: "carousel",
        images: [
          { src: "/project-rhow-coffee15.webp", alt: "Milk being poured into an iced coffee in a glass can" },
          { src: "/project-rhow-coffee08.webp", alt: "Barista pouring latte art into a black cup" },
          { src: "/project-rhow-coffee03.webp", alt: "RHOW Coffee menu board listing coffee, tea and drinks, and food and pastries" },
          { src: "/project-rhow-coffee05.webp", alt: "Wall sconce above a framed portrait painting in the shop" },
          { src: "/project-rhow-coffee14.webp", alt: "Leather armchair and wooden table beside bookshelves under a warm wall sconce" },
          { src: "/project-rhow-coffee16.webp", alt: "Shop interior with a gilded mirror over a dark fireplace, a pendant light, bookshelves, and plants" },
        ],
      },
    ],
  },
  {
    slug: "claude-design-case-study-pdfs",
    title: "Case Study PDF System",
    year: 2026,
    description: "A Claude Design system that replaces hand-built InDesign case study PDFs, saving design and marketing time on every copy change and layout update.",
    ogImage: "/project-claude-design-pdf1.jpg",
    thumbnail: "/claude-design-pdf-mizuno-typing-animated.svg",
    showOnHomepage: true,
    homepagePosition: 6,
    homepageStart: 1.7,
    homepageWord: "templates",
    tags: ["Design System", "Automation"],
    tools: ["Claude Design", "Figma", "html.to.design"],
    client: "BigCommerce",
    clientUrl: "https://www.bigcommerce.com/",
    content: [
      {
        type: "text",
        heading: "The Opportunity",
        body: `<p>Case study PDFs are a steady request for our design team. The content almost always exists already, either as a live case study page on <a href="https://www.bigcommerce.com/case-study/" target="_blank" rel="noopener noreferrer">BigCommerce.com</a> or as a copy doc from marketing, but turning it into a PDF meant a designer laying it out in InDesign by hand, every time.</p><p>The layout was never the hard part. The rework was. Every copy update, new image, or round of edits meant reflowing pages and adjusting the layout around them, and each round cost time for the designer building it and the marketers waiting on it.</p><p>So this was a systems project more than a layout project. I set up <strong>Claude Design</strong> to handle the first 80%: give it a URL or a copy doc and get back a PDF that is already on brand, with the layout, type, pagination, and cover done. Designers take it into Figma and own the last 20%, choosing the imagery and catching the small spacing issues an import can introduce. The system does the setup. The design calls stay with designers.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          {
            src: "/project-claude-design-pdf-start-screen.webp",
            alt: "Claude Design start screen with the design system menu open, listing the Commerce, BigCommerce, and Feedonomics marketing systems",
            caption: "Every PDF starts by picking the BigCommerce design system in Claude Design.",
          },
        ],
      },
      {
        type: "text",
        heading: "The Goals",
        body: `<p>Before designing any pages, I wrote down what the system had to do:</p><ul><li><strong>Take any input.</strong> A live case study URL, a copy doc, or both, plus the customer logo and a few product or lifestyle images.</li><li><strong>Produce the same result every time.</strong> Same margins, same type, same structure, no matter who runs it or how they word the prompt.</li><li><strong>Follow the live case study page.</strong> The PDF should mirror the page's flow (Challenge, Solution, Results, Looking ahead) and still work when a copy doc arrives in a different order.</li><li><strong>Reach Figma cleanly.</strong> Designers should be finishing the file, not rebuilding it.</li></ul><p>The main insight: consistency had to come from the template, not the prompt. If a rule only exists in a prompt, it depends on someone typing it. If it lives in the template, everyone gets it for free.</p>`,
      },
      {
        type: "text",
        heading: "Design Approach: Patterns First",
        body: `<p>My focus from the start was finding patterns that repeat. I started with margins, padding, and spacing for each type of page, then worked out what information a case study actually shows and how it should be ordered. Everything else is built on those decisions.</p><p>The template has four kinds of pages, and each has its own layout:</p>`,
      },
      {
        type: "componentTable",
        groups: [
          {
            category: "Cover",
            items: ["Two patterned color bands, randomized", "BigCommerce and customer logo lockup", "One-sentence outcome headline", "Three stats that shrink to fit on one line"],
          },
          {
            category: "Hero + Key Highlights",
            items: ["Product image in a gray frame", "Challenge, Solution, and Results in three columns", "About the customer"],
          },
          {
            category: "Flow Pages",
            items: ["Eyebrow, rule, and headline for every section", "66% copy column with a 26% quote rail", "Capability list and partner chips", "Images kept inside the copy column"],
          },
          {
            category: "Closing",
            items: ["Looking ahead section", "Full-width CTA bar, or a compact rail card when it won't fit"],
          },
          {
            category: "Every Page",
            items: ["8.5 × 11in", "0.65in margins", "Footer 0.5in from the bottom edge", "Two-digit page numbers"],
          },
        ],
      },
      {
        type: "imageGrid",
        images: [
          {
            src: "/project-claude-design-pdf-layout-spec.webp",
            alt: "Two Laser Clinics case study pages marked up with the 0.65in margins, the section headers, the 66% copy column, the 26% quote rail, and the footer",
            caption: "The layout rules on two generated pages",
          },
        ],
      },
      {
        type: "text",
        body: `<p>Most of my time went into the rules you only notice when they break, the ones that separate a real PDF from a long web page cut into pieces. Footers sit 0.5in from the bottom whether a page is full or half empty. Page numbers are set as the pages are built, so a new paragraph never leaves a stale one behind. Headings stay with the content that follows them, and a pull quote that won't fit moves to the next page's rail instead of dropping into the copy column. Images get consistent padding so copy never crowds them, and pages don't break until the real fonts have loaded, because measuring with fallback fonts shifts every break.</p><p>When those rules work, nobody notices them. That's the point. Every PDF comes out with the same structure no matter who runs it, and designers start from a file they're finishing, not fixing.</p>`,
      },
      {
        type: "text",
        heading: "Cover Design",
        body: `<p>I worked with our brand designer, <a href="https://www.linkedin.com/in/robrodriguezwork/" target="_blank" rel="noopener noreferrer">Rob Rodriguez</a>, who I also partnered with on the <a href="/work/feedonomics-rebrand-design-system">Feedonomics rebrand</a>. Rob designed the cover and its illustration variants: three line patterns (plus signs, circles, and radiating lines) set on the BigCommerce system's pale tints, Mist, Rose, Mauve, and Lemon.</p><p>I set the cover up so every PDF picks two different patterns and two different tints at random. That makes 72 possible covers. Every one is slightly different, and every one is clearly part of the same family, so a stack of case studies looks like a series instead of copies.</p><p>The BigCommerce design system doesn't allow patterns in general, so the cover bands live inside this template and nowhere else. The randomness has limits, and those limits are what keep it on brand.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          {
            src: "/project-claude-design-pdf-covers.webp",
            alt: "Six case study cover variations, each pairing two different patterns and pastel tints above the same placeholder headline and stats",
            caption: "Six of the cover variations: same structure, different pairings",
          },
        ],
      },
      {
        type: "text",
        heading: "The Workflow",
        body: `<p>The template lives inside the BigCommerce design system I built in Claude Design, next to the tokens, type, components, slide system, and a one-pager and whitepaper template. Running it takes a few steps:</p><ol><li><strong>Start in Claude Design.</strong> Choose the BigCommerce design system, drop in a copy doc or case study URL, and ask for a case study PDF. Attach the customer logo and a couple of product or lifestyle images.</li><li><strong>Refine in the chat.</strong> If copy length, layout, or image placement is off, fix it in Claude Design first. It's faster to iterate there than after export.</li><li><strong>Export as standalone HTML.</strong> This bakes the fonts, logo, and every image into one file, so there are no linked assets left to break.</li><li><strong>Import with html.to.design.</strong> Turn on auto layout, styles and variables, existing local styles, hyperlinks, and HTML layer names, then ungroup in Figma.</li><li><strong>Finish in Figma.</strong> Designers add final imagery, clean up any spacing or type that shifted during import, and check the hyperlinks.</li></ol><p>To roll it out, I walked the design team through the whole flow in a working session with a live demo, so everyone ran a case study at least once and left knowing which route to use.</p>`,
      },
      {
        type: "text",
        heading: "The Output",
        body: `<p>Two case studies from the system, for <strong>Laser Clinics</strong> and <strong>Mizuno USA</strong>. They're different customers with different amounts of copy, built on the same margins, footer, section structure, and cover family.</p>`,
      },
      {
        type: "carousel",
        images: [
          { src: "/project-claude-design-pdf-laser-01.webp", alt: "Laser Clinics case study cover with plus-sign and circle bands, the headline Laser Clinics gives its digital experience a glow up with BigCommerce, and three stats", caption: "01 · Cover" },
          { src: "/project-claude-design-pdf-laser-02.webp", alt: "Laser Clinics case study page with a laptop mockup of the Laser Clinics site above the Challenge, Solution, and Results highlights", caption: "02 · Key highlights" },
          { src: "/project-claude-design-pdf-laser-03.webp", alt: "Laser Clinics case study Challenge and Solution sections with a customer quote in the right rail", caption: "03 · Challenge" },
          { src: "/project-claude-design-pdf-laser-04.webp", alt: "Laser Clinics case study page with a two-column capability list and two pull quotes in the right rail", caption: "04 · Solution" },
          { src: "/project-claude-design-pdf-laser-05.webp", alt: "Laser Clinics case study page about localized clinic pages, with a tablet mockup and quotes in the rail", caption: "05 · Solution, continued" },
          { src: "/project-claude-design-pdf-laser-06.webp", alt: "Laser Clinics case study Results section with outcome stats and a customer quote", caption: "06 · Results" },
          { src: "/project-claude-design-pdf-laser-07.webp", alt: "Laser Clinics case study Looking ahead section with partner chips and a closing call to action bar", caption: "07 · Looking ahead" },
        ],
      },
      {
        type: "imageGrid",
        images: [
          {
            src: "/project-claude-design-pdf-mizuno.webp",
            alt: "Mizuno USA case study cover with line and plus-sign bands next to its Challenge page with a quote in the right rail",
            caption: "Mizuno USA: a different cover pairing on the same template",
          },
        ],
      },
      {
        type: "text",
        heading: "Treat it as an 80/20 job",
        body: `<p>Claude Design is very good at structure: layout, type, pagination, and staying on brand across seven pages. It's not the right judge of which image tells a customer's story, or whether a spacing shift after import looks off. Splitting the work that way was deliberate. The system takes the repetitive setup and reflow off designers' plates, and leaves them the decisions that need a designer. It's the same line we drew for our <a href="/work/brand-systems-claude-design">brand systems in Claude Design</a>: PDFs go through design, and the system does the heavy lifting first.</p><p>If you're building something similar, keep the rules in the template, not the prompt. Refine in Claude Design before exporting, while changes are cheap. And make standalone HTML with html.to.design the default route into Figma, so every file arrives with its fonts and images intact.</p>`,
      },
    ],
  },
  {
    slug: "figma-project-starter",
    title: "Figma Project Starter",
    year: 2026,
    description: "A Claude skill that turns an Asana ticket into a ready-to-design Figma file: template, cover, brand mode, and folder, set up in one step.",
    ogImage: "/figma-thumbnail-cover.jpg",
    thumbnail: "/skill-slash-command-animated-dark.svg",
    showOnHomepage: true,
    homepagePosition: 5,
    homepageWord: "automations",
    tags: ["Claude Skill", "Automation", "Design System"],
    tools: ["Claude", "Figma", "Asana"],
    client: "Commerce",
    clientUrl: "https://www.commerce.com/",
    content: [
      {
        type: "text",
        heading: "The Problem With Starting a File",
        body: `<p>Every new ticket started the same way. Before any design work, someone duplicated the starter template, named the file, typed the title and their initials onto the cover, pasted the Asana link into the ticket widget, and moved the file into the right brand folder. None of it was hard, but it happened dozens of times a month across a team working in four brand folders, and it was easy to get slightly wrong. Coworkers couldn't always find each other's files, and every designer structured theirs a little differently, so there was no shared sense of where anything lived.</p><p>I built a Claude skill that does that setup from an Asana ticket. The goal wasn't just to automate a checklist. It was to give every project the same starting point: a file that's already organized, on the right brand, and in the right folder, so a designer's time goes into the design.</p>`,
      },
      {
        type: "text",
        heading: "How It Works",
        body: `<p>The skill builds from a four-page starter template: Working, a divider, Cover, and Archive, with Working first so the file opens straight into active work. Connect Figma and Asana to Claude once, then start a new chat and type /figma-project-starter, drop in an Asana link, or just ask in plain language, something like "here's my ticket, can you set up a Figma file for this."</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-figma-starter-start.gif", caption: "Starting a run with a bare Asana ticket link" },
        ],
      },
      {
        type: "text",
        body: `<p>From there it reads the ticket, works out which brand it belongs to, duplicates the template, fills in the cover with the ticket title, REQ number (hyperlinked back to Asana), and your initials, sets the correct brand mode at the page level, and files the result in the right brand folder. One manual step is left: Figma doesn't allow setting a thumbnail programmatically, so you right-click the cover frame and choose "Set as thumbnail" yourself.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          {
            src: "/project-figma-starter-hero.gif",
            caption: "Claude finishing a run of /figma-project-starter, with the reasoning trail and finished file link",
          },
        ],
      },
      {
        type: "text",
        body: `<p>It also shows its work. When the brand isn't obvious from the ticket alone, it says so and explains the call it made instead of guessing silently, so the designer can catch a wrong guess before they start.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-figma-starter-brand-modes.gif", caption: "Switching through brand variable modes on the cover page" },
        ],
      },
      {
        type: "text",
        heading: "Rolling It Out",
        body: `<p>I shipped this as a real tool, not a demo. I wrote the setup instructions, walked the team through the new process in Slack, recorded two short before/after clips showing the manual way next to the new one, and asked people to test it and flag anything broken. It's since become part of how the marketing design team starts projects, across the Feedonomics, BigCommerce, Commerce, and Makeswift brand folders in our shared Figma team.</p>`,
      },
      {
        type: "text",
        heading: "Where It Landed",
        body: `<p>The measure of this was never the AI part. It's whether a designer can open a ticket and start designing without thinking about the file at all. Every file now starts the same way: in the right folder, on the right brand, with a cover that links back to its ticket, so anyone on the team can find it and knows where things live inside it.</p>`,
      },
      {
        type: "imageGrid",
        framed: true,
        images: [
          { src: "/project-figma-starter-folder.webp", caption: "Feedonomics brand folder in the shared Figma team, every cover filled in with title, REQ number, and initials" },
          { src: "/project-figma-starter-cover-example.webp", caption: "Another finished cover, built for a BigCommerce ticket in the same run" },
        ],
      },
    ],
  },
  {
    slug: "bigcommerce-trial-signup",
    title: "BigCommerce Free Trial Experience",
    year: 2025,
    description: "A proposed redesign of the BigCommerce free trial signup and onboarding, focused on reducing upfront friction and a more useful transition into the product.",
    thumbnail: "/bc-trial-signup-account-animated.svg",
    ogImage: "/bc-trial-signup-og.jpg",
    showOnHomepage: false,
    tags: ["Web Design", "UX Design"],
    tools: ["Figma"],
    client: "BigCommerce",
    clientUrl: "https://www.bigcommerce.com/",
    content: [
      {
        type: "text",
        heading: "The Project",
        body: `<p>The free trial is often a merchant's first real experience with <a href="https://www.bigcommerce.com/" target="_blank" rel="noopener noreferrer">BigCommerce</a>, and the way it starts sets the tone for everything after it. I redesigned that experience from the landing page through the first moments in the dashboard, with two goals: make it easier to get started, and make better use of the time it takes to build a store.</p><p>The redesign never made it into production. Leadership changes and shifting priorities took it off the roadmap, so there are no live results to share. I'm including it because it shows how I approach onboarding, from the first interaction through the moment someone reaches the product.</p>`,
      },
      {
        type: "text",
        heading: "The challenge",
        body: `<p>I started by going through the existing trial page and signup myself. Two things needed to change, and one was worth keeping.</p><p><strong>The signup asked for too much up front.</strong> The form was a long list of fields on one screen, all before the merchant had seen anything of the product. That's a lot of effort to ask for at the very start.</p><p><strong>The value proposition came first.</strong> The landing page explained what the trial included before asking anyone to sign up. I kept that order rather than moving the form to the top of the page. People should know what they're getting before they're asked for their information.</p><p><strong>The wait was a missed opportunity.</strong> After submitting the form, merchants landed on a loading screen while their store was created. The wait itself was necessary, but the screen did little to help them understand what they could do next.</p><p>So the redesign came down to three things: simplify the signup, gather information a little at a time, and make the store-building wait more useful.</p>`,
      },
      {
        type: "compare",
        before: { src: "/bc-trial-signup-before.webp", alt: "The top of the existing BigCommerce free trial page: a centered headline, Your store, ready to go. 15 days free., with the signup form starting below the fold", label: "Before" },
        after: { src: "/bc-trial-signup-after-entry.webp", alt: "The redesigned trial landing page with the headline Your store starts here., three benefits with check marks, a Start free trial button and a preview of the store dashboard", label: "After" },
      },
      {
        type: "text",
        heading: "The flow",
        body: `<p>The landing page leads into signup with a single button. The first screen asks for one thing: an email, with Google, Apple, and Meta below it for anyone who would rather not type. That's the screen at the top of this page.</p><h3>Four steps, not five</h3><p>I kept the onboarding to four steps rather than counting that first screen as a fifth. The email screen is the starting point, not really an onboarding step. Once someone chooses how to sign up, each of the remaining screens has one job: create the account, tell us about the merchant, set up the store, and verify the email. Numbering only those keeps the progress bar easy to follow, without adding a step just to count every screen.</p><p>The progress bar also follows the path someone actually takes. Signing up with Google, Apple, or Meta already covers the account details, so that path skips account creation and the bar counts three steps instead of four. Nobody sees a step they don't need to complete. The screens below follow the email path.</p><h3>Create an account</h3><p>Step 1 asks for a first name, last name, and password, with reCAPTCHA. Each field gets a check mark once it's filled in, so progress shows as it happens.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/bc-trial-signup-name-password-animated.svg", alt: "Step 1 of 4, Create an account. First name, last name, and password are typed in one at a time, each gets a check mark, reCAPTCHA is ticked, and Create account is clicked." },
        ],
      },
      {
        type: "text",
        body: `<h3>About you</h3><p>Step 2 is about the merchant. Their name carries over from step 1, so the only new questions are the size of the business and an optional phone number.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/bc-trial-signup-about-you-animated.svg", alt: "Step 2 of 4, About you. The name is already filled in from step 1, then a business size is chosen, a phone number is typed, and Continue is clicked." },
        ],
      },
      {
        type: "text",
        body: `<h3>About your store</h3><p>Step 3 asks about the store: whether the merchant already has a website, the store name, what they'll be selling, and how they sell today. Every question is skippable, and the screen says the details can be added later. The answers give the trial a more relevant starting point, so a new merchant doesn't land in a completely blank store.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/bc-trial-signup-about-store-animated.svg", alt: "Step 3 of 4, About your store. The merchant answers that they have an existing website, a URL field appears, and the store name, product type, and sales channel are filled in." },
        ],
      },
      {
        type: "text",
        body: `<h3>Verify your email</h3><p>Step 4 asks the merchant to confirm their email. The email itself has one button, and clicking it starts building the store.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/bc-trial-signup-confirm.svg", alt: "Step 4 of 4, Confirm your email, asking the merchant to verify their email and check spam if it doesn't arrive" },
        ],
      },
      {
        type: "text",
        heading: "Make the wait useful",
        body: `<p>The store is created in the background, which usually takes less than 30 seconds. There's no reliable way to tell how much of that time is left, so a percentage progress bar would only be a guess, and a bar that stalls or jumps sets the wrong expectation.</p><p>Instead, the screen uses a simple spinner, with short tips that rotate while the store is built. Each one points to a BigCommerce feature or something the merchant can do to get started, so the wait gives them something useful to read. With each new tip, the blue quarter of the spinner moves one step around the circle. The tips are concept copy written for the mockups, not production content.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/bc-trial-signup-build-animated.svg", alt: "The Your store is being built screen. Four tips change one after another, and the blue quarter of the spinner moves one step clockwise with each." },
        ],
      },
      {
        type: "text",
        heading: "Land in the store",
        body: `<p>Once the store is ready, the merchant lands in their dashboard, with a banner showing how much of the trial is left and a welcome tour to help them get oriented.</p><p>The dashboard and welcome tour are the existing BigCommerce product, not part of this redesign. I've included them to show the handoff. The onboarding was designed through the moment the merchant reaches the product, so its last screen needed to lead somewhere that made sense.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/bc-trial-signup-dashboard-tour.webp", alt: "The BigCommerce dashboard with a banner saying the trial ends in 15 days, then a welcome tour offering to show the new control panel navigation", embed: { src: "/embeds/bc-trial-signup-dashboard.html", ratio: "16 / 9" } },
        ],
      },
    ],
  },
  {
    slug: "flow-stays",
    title: "Flow Stays",
    year: 2023,
    description: "Brand identity for Flow Stays, a focus retreat concept: a badge, cairn, and wordmark logo suite built on forest greens and a single apricot accent.",
    ogImage: "/project-flow-stays1.jpg",
    thumbnail: "/flow-stays-logo-spec-animated.svg",
    showOnHomepage: false,
    tags: ["Branding"],
    tools: ["Adobe Illustrator", "Figma"],
    client: "Flow Stays",
    clientUrl: "https://www.flowstays.com/",
    content: [
      {
        type: "text",
        heading: "A Brand Built Around Getting Into the Zone",
        body: `<p>Flow Stays is a retreat concept for teams and individuals who need space to do their best work: get out of the office, into nature, and actually focus. The brand needed to feel calm and grounded without being too soft, so the identity is built on deep forest greens, natural textures, and a mark that nods to both shelter and the outdoors.</p><p>You can check out the live site at <a href="https://www.flowstays.com/" target="_blank" rel="noopener noreferrer">flowstays.com</a>.</p>`,
      },
      {
        type: "text",
        body: `<p>The mark has to work on a welcome sign at the head of a gravel drive, on a key card, and on a square avatar, so I drew it as a small suite. The primary badge holds the full scene. When there isn't room for that, the cairn steps out beside a stacked wordmark, and when there's less room still, the wordmark runs flat with the cairn between FLOW and STAYS. All three share the same geometry, which is what holds them together as one identity.</p>`,
      },
      {
        type: "imageGrid",
        images: [{ src: "/flow-stays-logo-suite-animated.svg", alt: "Flow Stays logo suite: the forest badge, a stacked wordmark with the cairn icon, and a horizontal wordmark" }],
      },
      {
        type: "text",
        body: `<p>The badge gets most of its calm from the space around it. Clearspace is a third of the lockup's height on every side. Defining it as a ratio rather than a pixel value means the rule scales with the mark, so it holds on a trailhead sign and on a favicon without anyone having to measure twice.</p>`,
      },
      {
        type: "text",
        body: `<p>The four greens run from a near black forest tone to a pale sage, which gives the system range without reaching for a second hue. Apricot is the only warm color, and it stays rare on purpose, like the sunrise in the badge. Salt white keeps the rest from feeling heavy.</p>`,
      },
      {
        type: "imageGrid",
        images: [{ src: "/flow-stays-palette-animated.svg", alt: "Flow Stays color palette: four greens from Green 400 to Green 100, Apricot, and Salt White" }],
      },
    ],
  },
  {
    slug: "new-office-blank-canvas",
    title: "New Office, Blank Canvas",
    year: 2021,
    description: "A large geometric wall mural illustrated for a new BigCommerce office, built from bold shapes, stripes, and a stylized bird.",
    ogImage: "/project-new-office1.png",
    thumbnail: "/New_Office_Animated.svg",
    showOnHomepage: false,
    tags: ["Illustration"],
    tools: ["Adobe Illustrator"],
    client: "BigCommerce",
    clientUrl: "https://www.bigcommerce.com/",
    content: [
      {
        type: "text",
        heading: "Turning a Blank Wall Into a Mural",
        body: `<p>A new <a href="https://www.bigcommerce.com/" target="_blank" rel="noopener noreferrer">BigCommerce</a> office came with a lot of empty white wall, and this was a chance to give one of them some personality. I illustrated a large-scale mural in Adobe Illustrator, built from bold geometric shapes, stripes, and half circles that come together around a stylized bird.</p><p>The composition sits on a grid of square tiles, so each section works as its own small piece and the whole thing could stretch to the full length of the wall. Deep navy and blue anchor the palette, with teal, aqua, and a warm orange keeping it lively without overwhelming the room.</p><p>A printed proof came first to check color and scale, and then the finished mural went up across the wall above the desks.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/project-new-office2.webp", alt: "Close-up of the geometric mural on the office wall, with a printed proof of the design on a table" },
          { src: "/project-new-office3.webp", alt: "The finished mural spanning an office wall above rows of desks" },
        ],
      },
    ],
  },
  {
    slug: "bynum-golf",
    title: "Bynum Golf",
    year: 2022,
    description: "A Webflow website for golf coach Billy Bynum that helps new and returning students learn about his programs and book private or virtual lessons.",
    ogImage: "/project-bynum-golf1.jpg",
    thumbnail: "/bynum-golf-booking-animated.svg",
    showOnHomepage: false,
    tags: ["Web Design"],
    tools: ["Webflow"],
    client: "Bynum Golf",
    clientUrl: "https://www.bynumgolf.com/",
    // Pulled from the public site. `archived` rather than `draft` because a
    // draft still builds /work/bynum-golf in production; this keeps the
    // content and assets here with no public page.
    archived: true,
    content: [
      {
        type: "text",
        heading: "A Simple Site for a 25-Year Pro",
        body: `<p>Billy Bynum has been teaching golf for over 25 years, but he didn't have a website. He wanted something simple: a place where people could learn what kind of instructor he is, see his lesson options, and book a lesson without having to track him down first.</p><p>The site is built in Webflow and covers private in-person lessons at <a href="https://maps.app.goo.gl/TmDcYyowKFp2FwUt9?g_st=ic" target="_blank" rel="noopener noreferrer">Morris Williams Golf Course</a> (great track if you're in the Austin area), virtual lessons, and monthly membership programs. Students can call Billy directly or fill out a form on the site to schedule a lesson. He also wanted a photo of him and his daughter on there, so the site feels personal instead of reading like a generic lesson listing.</p><p>I still make updates to the site from time to time, and yes, the payment is in golf lessons.</p><p>Book today: <a href="https://www.bynumgolf.com" target="_blank" rel="noopener noreferrer">www.bynumgolf.com</a></p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/project-bynum-golf2.webp", alt: "Bynum Golf homepage with a golf course photo, the headline Golf lessons available by appointment, and an introduction from Billy" },
          { src: "/project-bynum-golf3.webp", alt: "Bynum Golf lessons page listing in-person, virtual, Birdie, and Eagle programs" },
        ],
      },
    ],
  },
  {
    slug: "10-year-anniversary",
    title: "10 Year Anniversary",
    year: 2020,
    description: "A retro, streetwear-inspired graphic celebrating ten years of BigCommerce, taken from a type lockup all the way onto apparel.",
    ogImage: "/project-10-year1.jpg",
    thumbnail: "/project-10-year1.webp",
    showOnHomepage: false,
    tags: ["Branding", "Apparel"],
    tools: ["Adobe Illustrator"],
    client: "BigCommerce",
    clientUrl: "https://www.bigcommerce.com/",
    content: [
      {
        type: "text",
        heading: "Swag Worth Keeping",
        body: `<p>When <a href="https://www.bigcommerce.com/" target="_blank" rel="noopener noreferrer">BigCommerce</a> hit 10 years, the goal was to make something people would actually want to wear. The design leans into a bold retro type treatment, layered with the company's blue and built to feel more like a streetwear graphic than a corporate giveaway. It started as a lockup and ended up on a shirt that people were genuinely excited to get.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/project-10-year2.webp", alt: "BigCommerce 10 year anniversary mark pairing the B logo with a retro 10" },
          { src: "/project-10-year3.webp", alt: "Heather grey t-shirt printed with the 10 Year Anniversary, Est. 2009 graphic" },
        ],
      },
    ],
  },
  {
    slug: "mc-salon-spa-studio",
    title: "MC Salon Spa & Studio",
    year: 2021,
    description: "A full rebuild of the MC Salon Spa & Studio website, moved from Wix to Webflow with an online store that later ran headless on Shopify.",
    ogImage: "/project-mc-salon1.jpg",
    thumbnail: "/mc-salon-featured-animated.svg",
    showOnHomepage: false,
    tags: ["Web Design"],
    tools: ["Webflow", "Shopify"],
    client: "MC Salon & Spa",
    content: [
      {
        type: "text",
        heading: "The Whole Salon in One Place",
        body: `<p>MC Salon Spa & Studio is a salon and spa with two locations, MC Salon & Spa and Studio MC. Their old site was a three-page Wix build: a homepage, a shop with a handful of products, and a contact page. It was hard for them to update, and once COVID hit they needed a lot more from it. They wanted to sell and ship hair products to clients and offer curbside pickup, so the online shop had to become a real part of the business.</p><p>I designed and built a new site in Webflow that brought the whole salon online: the full service menu, from haircuts, color, and extensions to men's grooming, spa, and lash services, the stylists and staff behind it, both locations, and a store for the professional hair products the salon carries. The pieces were meant to work as one experience. A client could read about a service, find a stylist, book, and shop the products their stylist recommends without the site feeling like separate parts bolted together. After months of design and development, it launched in January 2021.</p>`,
      },
      {
        type: "carousel",
        perView: 2,
        ratio: "1 / 1",
        images: [
          { src: "/project-mc-salon5.webp", alt: "MC Salon homepage with a virtual tour, a specialized approach section, and the latest tutorial video", caption: "Homepage" },
          { src: "/project-mc-salon3.webp", alt: "MC Salon service menu with salon services, pricing, and a schedule an appointment button", caption: "Service menu" },
          { src: "/project-mc-salon2.webp", alt: "MC Salon shop page listing R+Co hair products, with a product card for Atlantis Moisturizing B5 Shampoo", caption: "Shop" },
        ],
      },
      {
        type: "text",
        heading: "A Structure Built to Grow",
        body: `<p>The decision that shaped everything else was building most of the site on the Webflow CMS instead of as individual pages. A CMS stores content as structured entries, a bit like rows in a spreadsheet, and the site generates pages from templates. Products, brands, and staff each became their own collection, and each collection has one template that lays out every item the same way.</p><p>The collections are connected. Products are tied to their brand, so a brand page like R+Co pulls in only that brand's products, and each product page fills its "You may also like" row from the same catalog. Shoppers can filter the full catalog by brand and category.</p><p>That structure is what let the site keep up with the business. By the time of the captures below, the staff page alone held thirty stylists, estheticians, and artists. Adding a stylist, a product, or a brand meant filling in an entry, not asking me to build a new page, and the new entry showed up everywhere it belonged.</p><p>These are full-page captures of the live site before it came down. Click any of them to scroll the whole page.</p>`,
      },
      {
        type: "carousel",
        perView: 3,
        ratio: "3 / 5",
        cropTop: true,
        images: [
          { src: "/mc-salon-page-home.webp", alt: "Full MC Salon homepage: an R+Co hero slider, a specialized approach section, the latest tutorial with stylist favorite products, affiliate brand logos, a review slider, and the footer", caption: "Homepage" },
          { src: "/mc-salon-page-all-products.webp", alt: "Full all products page: stylist favorites, then a three-column grid of new products with brand and price, and brand and category filters on the left", caption: "All products" },
          { src: "/mc-salon-page-brand.webp", alt: "Full R+Co brand page: a hero image, a brand list in the sidebar with R+Co selected, and a grid of only R+Co products", caption: "Brand page template" },
          { src: "/mc-salon-page-product.webp", alt: "Full product page for R+Co Dallas Thickening Spray with description, quantity, add to cart, and a You may also like grid of eight products", caption: "Product page template" },
          { src: "/mc-salon-page-staff.webp", alt: "Full our staff page: a four-column grid of thirty stylists, estheticians, and artists, each card with a photo, name, and role", caption: "Our staff" },
          { src: "/mc-salon-page-services.webp", alt: "Full service menu page with salon, spa, and lashes tabs, services listed with starting prices, and a book now button", caption: "Service menu" },
          { src: "/mc-salon-page-locations.webp", alt: "Full locations page with hours, addresses, and virtual tour links for MC Salon & Spa and Studio MC, then a contact form", caption: "Locations" },
        ],
      },
      {
        type: "text",
        heading: "Webflow for the Experience, Shopify for Checkout",
        body: `<p>A couple of weeks after launch, Stripe, the store's payment processor, flagged it for carrying CBD products and terminated the account. The store could no longer take payments through Stripe, and with so much of the site built around the catalog, scrapping the ecommerce pages wasn't an option.</p><p>So I went headless, splitting the job between two platforms. Webflow stayed the front end: the design, the pages, and the CMS catalog with its brands, templates, and related products. Shopify became the back end, where the products, checkout, and orders lived.</p>`,
      },
      {
        type: "imageGrid",
        images: [{ src: "/mc-salon-headless-animated.svg", alt: "Diagram of the headless setup: products live in Shopify, each gets a Buy Button code with a unique ID, the code is saved on the matching Webflow CMS item, and each product page renders its own product while checkout runs through Shopify", caption: "Headless setup: Webflow on the front end, Shopify on the back end, with checkout and orders running through Shopify" }],
      },
      {
        type: "text",
        body: `<p>Connecting them was the technical, tedious part. Every product was uploaded to Shopify, and each product item in the Webflow CMS got its own Shopify Buy Button embed, with the unique code for that product saved on the item. The quicker route would have been one big embedded Shopify store in an iframe. Instead, each product page output its own product dynamically from its CMS item, so the brand pages, filters, and related products kept working, the store still looked like the rest of the site, and checkout ran through Shopify.</p><p>It also made the store easier for the salon to run. They managed it in Shopify and the Shopify app without touching the ecommerce pages, and the site kept up on its own.</p>`,
      },
      {
        type: "split",
        heading: "Where It Ended Up",
        image: { src: "/mc-salon-interior.webp", alt: "Inside MC Salon & Spa: black styling stations with lit mirrors and planters on top, salon chairs on floor mats, and a white kitchenette along the wall", caption: "The salon floor" },
        body: `<p>What the salon got was more than a bigger website. Clients could explore services, meet the staff, find either location, and shop the products their stylists use, all in one place. Behind that, a CMS structure let the team and catalog grow without new pages, and a Webflow and Shopify setup kept the store selling after its payment processor dropped it. The salon ran it day to day themselves, in Webflow for their content and Shopify for the store.</p><p>The owners sold the business in 2024, and the site is now run by someone else on a different platform, so these captures are the record of this version.</p>`,
      },
    ],
  },
  {
    slug: "five-star-vacation-home-rental",
    title: "Five Star Vacation Home Rental",
    year: 2021,
    description: "A Webflow website for Five Star Vacation Home Rentals, presenting high-end short-term rentals across Austin and the Texas Hill Country.",
    ogImage: "/project-five-star1.jpg",
    thumbnail: "/five-star-cms-animated.svg",
    showOnHomepage: false,
    tags: ["Web Design"],
    tools: ["Webflow"],
    client: "Five Star Vacation Home Rental",
    clientUrl: "https://www.fivestarvhr.com/",
    content: [
      {
        type: "text",
        heading: "A Luxury Rental Business That Needed to Look the Part",
        body: `<p>Five Star Vacation Home Rentals manages high-end short-term rentals across Austin and the Texas Hill Country, but they didn't have a website. I designed and built their first one in Webflow.</p><p>The site had two audiences with different questions. Guests wanted to see the homes and get to a booking. Homeowners wanted to know whether Five Star should manage their property. I organized the site around the properties, since that's what most visitors came for, and gave owners a path of their own instead of mixing the two.</p>`,
      },
      {
        type: "text",
        heading: "Finding the Right Home",
        body: `<p>Five Star came with a big library of professional photography, which is always a great thing to have when designing, so the properties lead with it. Homes are grouped by region, with tabs for Austin, the Texas Hill Country, San Antonio, and Lake Austin, so a guest can narrow the lineup to where they're headed and browse from there. The brand's black and gold carries through the whole site.</p>`,
      },
      {
        type: "imageGrid",
        images: [{ src: "/project-five-star2.webp", alt: "Five Star properties page with tabs for Austin, Texas Hill Country, San Antonio, and Lake Austin above a grid of rental photos" }],
      },
      {
        type: "text",
        body: `<p>Each home has its own page with a full photo gallery. The site doesn't handle booking itself. Every property page links out to its listing on Airbnb or Vrbo, and the reservation happens there. That kept the site focused on one job: helping guests find the right home and handing them off to book it.</p>`,
      },
      {
        type: "imageGrid",
        images: [{ src: "/five-star-booking-handoff-animated.svg", alt: "A Five Star property page with Book on Airbnb and Book on Vrbo buttons, each opening that platform's listing to reserve" }],
      },
      {
        type: "text",
        heading: "A Separate Path for Owners",
        body: `<p>Homeowners have a page of their own that explains how Five Star manages properties and works to maximize returns for owners. Keeping it apart from the listings means guests don't have to wade through a management pitch, and owners have one clear place to land.</p>`,
      },
      {
        type: "imageGrid",
        images: [{ src: "/project-five-star3.webp", alt: "Five Star owner page explaining how the company maximizes returns for property owners" }],
      },
      {
        type: "text",
        heading: "Built for Their Team to Run",
        body: `<p>The site also had to be something the owner and his team could keep up on their own. I set up the content in the Webflow CMS, with collections for properties, regions, blog posts, and team members, and trained their staff to use it. That let them publish blog posts, update photos, and make everyday edits without waiting on me. They ran the site themselves for a couple of years, reaching out when they needed something more technical.</p>`,
      },
    ],
  },
  {
    slug: "bc-for-b2b-campaign",
    draft: true,
    title: "BC for B2B Campaign",
    year: 2019,
    description: "A BigCommerce campaign aimed at B2B buyers, built on custom isometric illustrations carried across ebooks, social assets, and ad creative.",
    ogImage: "/project-b2b-campaign1.jpg",
    thumbnail: "/project-b2b-campaign1.webp",
    showOnHomepage: false,
    tags: ["Illustration", "Branding"],
    tools: ["InDesign", "Adobe Illustrator"],
    client: "BigCommerce",
    clientUrl: "https://www.bigcommerce.com/",
    content: [
      {
        type: "text",
        heading: "Reaching the People Who Actually Make the Call",
        body: `<p>This was a campaign built to get in front of B2B buyers and decision makers and show them what <a href="https://www.bigcommerce.com/" target="_blank" rel="noopener noreferrer">BigCommerce</a> could do for their business. At the core of the work was a set of custom isometric illustrations that ran throughout the campaign, giving each piece a consistent visual language across ebook layouts, social assets, and ad creative.</p>`,
      },
      {
        type: "carousel",
        perView: 2,
        ratio: "10 / 13",
        images: [
          { src: "/project-b2b-campaign2.webp", alt: "Ebook page for Section 1, Exploring Ecommerce Platforms, with an isometric illustration", caption: "01 · Exploring ecommerce platforms" },
          { src: "/project-b2b-campaign4.webp", alt: "Ebook page for Section 2, Scale Smarter with ERP Integration", caption: "02 · ERP integration" },
          { src: "/project-b2b-campaign3.webp", alt: "Ebook page for Section 3, Improve Your Buyers' Online Experience with Self-Service Catalog and Account Management", caption: "03 · Self-service buyer experience" },
        ],
      },
      {
        type: "text",
        heading: "From the Page to the Feed",
        body: `<p>The isometric illustrations weren't just built for the ebooks. They carried directly into the social campaign, paired with quotes from industry voices to keep the content feeling credible and grounded. The goal was for someone to see an asset in their feed and immediately recognize it as part of the same campaign family.</p>`,
      },
      {
        type: "carousel",
        perView: 2,
        ratio: "1 / 1",
        images: [
          { src: "/project-b2b-campaign5.webp", alt: "Social quote card from Brady Berhman, CEO of PunchOut2Go, with an isometric illustration", caption: "Brady Berhman · PunchOut2Go" },
          { src: "/project-b2b-campaign6.webp", alt: "Social quote card from Alec Berkley, Channel Sales Executive at Silk Software, with an isometric illustration", caption: "Alec Berkley · Silk Software" },
          { src: "/project-b2b-campaign7.webp", alt: "Social quote card from Matt Osborn, Director of Marketing at Apruve, with an isometric illustration", caption: "Matt Osborn · Apruve" },
        ],
      },
    ],
  },
  {
    slug: "a-quarter-in-design",
    title: "A Quarter in Design",
    year: 2019,
    description: "A quarterly report designed in InDesign that shows a design team's output: productivity data, process improvements, campaign highlights, and illustration.",
    ogImage: "/project-quarter-in-design1.jpg",
    thumbnail: "/project-quarter-in-design1.webp",
    archived: true,
    showOnHomepage: false,
    tags: ["Visual Design"],
    tools: ["InDesign"],
    client: "BigCommerce",
    clientUrl: "https://www.bigcommerce.com/",
    content: [
      {
        type: "text",
        heading: "A Showcase of Our Design Team's Growth and Overall Impact",
        body: `<p>Built entirely in InDesign, this quarterly report covers everything our design team accomplished in a single quarter. That includes productivity data, process improvements, campaign highlights, isometric illustrations, and visual collages. Every page was designed to clearly communicate our team's output in a clean, digital and print-ready format.</p>`,
      },
      {
        type: "imageGrid",
        images: [
          { src: "/project-quarter-in-design2.webp", alt: "Cover of the design team's quarterly report" },
          { src: "/project-quarter-in-design3.webp", alt: "Report spread of isometric illustrations and visual collages" },
        ],
      },
      {
        type: "imageGrid",
        images: [
          { src: "/project-quarter-in-design4.webp", alt: "Report spread with process improvements and productivity charts" },
          { src: "/project-quarter-in-design5.webp", alt: "Report spread introducing the team and Big Design Labs" },
        ],
      },
    ],
  },
];

export function getHomepageProjects(): Project[] {
  const featured = projects.filter((p) => p.showOnHomepage);
  const placed = featured.filter((p) => p.homepagePosition !== undefined);
  const list = featured.filter((p) => p.homepagePosition === undefined);
  for (const p of [...placed].sort((a, b) => a.homepagePosition! - b.homepagePosition!)) {
    list.splice(Math.min(p.homepagePosition! - 1, list.length), 0, p);
  }
  return list;
}

/** Every project that gets a page, drafts included. Archived ones are excluded; see `Project.archived`. */
export const projectsWithDrafts: Project[] = allProjects.filter((p) => !p.archived);

/**
 * Everything listed on the site. Drafts are excluded in production; see
 * `Project.draft`. Staging and branch previews list them too, so a draft can
 * be reviewed in /work before it ships.
 */
export const projects: Project[] = projectsWithDrafts.filter((p) => IS_PREVIEW || !p.draft);

export function getProjectBySlug(slug: string): Project | undefined {
  return projectsWithDrafts.find((p) => p.slug === slug);
}
