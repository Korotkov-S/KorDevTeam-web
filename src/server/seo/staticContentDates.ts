/**
 * Content dates, not release dates. Update the affected entry when its source
 * content changes, using that content change's git commit timestamp (ISO UTC).
 * Never derive these values from build time, file mtime or the running clock.
 * Route inventory and git evidence: docs/seo/public-route-inventory.md.
 * Blog visible article dates last changed in src/components/Blog.tsx:
 * 089c33c9f6e17da3106d31fec6f17a248a21f3bd (2026-09-12T07:08:04+03:00).
 * Journal/video/meetup SSR content/metadata: src/routes/static-page.tsx,
 * 91b3fd3e00a90e472a7b813dc41c96ef596ddcef (2026-09-11T22:08:36+03:00).
 * Catalog/legal pages first authored in src/routes/catalog.tsx and legal.tsx:
 * d60b7d19c5fa2cccf315090e29d46d7e15056442 (2026-09-12T07:31:38+03:00).
 * Adding existing pages to the sitemap does not change their content dates.
 * Reviews: d700ee64379a8b6a1dcdc98374636cb862cbba70, first authored
 * 2026-12-04T17:30:37Z (source content date, not an individual review date).
 * Home review section: d65dd2c481f91bae1ef456a5e89c413961f312d8,
 * 2026-12-04T19:26:15Z; excerpts and links to original screenshots added.
 * Home support price: 7107985c4ee9fcd993c9fd3a2d9bc22b0724f668,
 * 2026-12-12T05:27:22Z; owner-confirmed 44,000 RUB monthly minimum.
 * Service catalog: 77063adbf83e07b7a563e1962269ab823539e0c1,
 * 2026-12-12T05:37:04Z; two focused services added to the catalog.
 */
export const staticContentDates: Readonly<Record<string, string>> = {
  "/": "2026-12-12T05:27:22.000Z",
  "/blog/": "2026-09-12T04:08:04.000Z",
  "/services/": "2026-12-12T05:37:04.000Z",
  "/cases/": "2026-09-12T04:31:38.000Z",
  "/reviews/": "2026-12-04T17:30:37.000Z",
  "/tools/kalkulyator-izdeliy-iz-kamnya/": "2026-12-13T10:47:32.000Z",
  "/journal/": "2026-09-11T19:08:36.000Z",
  "/journal/issue-0/": "2026-09-11T19:08:36.000Z",
  "/video/": "2026-09-11T19:08:36.000Z",
  "/under-metup/video-1/": "2026-09-11T19:08:36.000Z",
  "/under-metup/video-2/": "2026-09-11T19:08:36.000Z",
  "/under-metup/video-3/": "2026-09-11T19:08:36.000Z",
  "/requisites/": "2026-09-12T04:31:38.000Z",
  "/privacy/": "2026-09-12T04:31:38.000Z",
};
