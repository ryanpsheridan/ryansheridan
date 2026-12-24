/**
 * Vercel Web Analytics for ohiogolfclubindoor.com (production), read from the
 * Ohio Golf Club team's project. Tracking and the custom events went live on
 * November 17, 2026. Figures cover whole days only (UTC).
 *
 * The window is 28 days, matching ogcLatestPeriod in ogc-search-console.ts, so
 * move both together. It leaves out November 18 and 19, when 91 submissions
 * arrived across all three forms, most likely testing or spam.
 *
 * To update: rerun the same queries for the new window. Set `until` to midnight
 * after the last day for the totals, and to 23:00 on the last day for the
 * breakdowns, which round up to include the whole hour. Visitors and pageviews are the project totals,
 * Google and mobile visitors come from breakdowns by referrer and device type,
 * and events from a breakdown by event name. Form events fire when a form is submitted, so they
 * count requests sent, not leads qualified by staff.
 */
export const ogcAnalytics = {
  from: "2026-11-25",
  to: "2026-12-22",
  visitors: 4367,
  pageviews: 11863,
  googleVisitors: 1825,
  mobileVisitors: 3139,
  bookBay: { visitors: 1194, clicks: 1485 },
  forms: { contact: 15, lessons: 11, events: 6 },
};
