/**
 * Vercel Web Analytics for ohiogolfclubindoor.com (production), read from the
 * Ohio Golf Club team's project. Tracking and the custom events went live on
 * November 17, 2026. Figures cover whole days only (UTC).
 *
 * To update: rerun the same queries for a new `to` date, with `until` set to
 * midnight after the last day. Visitors and pageviews are the project totals,
 * Google and mobile visitors come from breakdowns by referrer and device type,
 * and events from a breakdown by event name. Form events fire when a form is submitted, so they
 * count requests sent, not leads qualified by staff.
 */
export const ogcAnalytics = {
  from: "2026-11-17",
  to: "2026-11-28",
  visitors: 1505,
  pageviews: 4041,
  googleVisitors: 567,
  mobileVisitors: 1081,
  bookBay: { visitors: 347, clicks: 454 },
  forms: { contact: 40, lessons: 36, events: 33 },
};
