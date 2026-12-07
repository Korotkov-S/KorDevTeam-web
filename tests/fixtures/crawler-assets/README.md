# Existing public crawler asset

`production-robotization-payback-dc41d5ed.mp4` is an unchanged copy of the already published public asset at https://kordev.team/blog/uploads/production-robotization-payback-dc41d5ed.mp4, captured November26,2026. It is used offline to represent the public media origin in the disposable crawler runtime; no CMS import or publication occurs.

Observed source: HTTP200,video/mp4,3,788,280bytes; SHA-256 from the source metadata and independently verified against downloaded bytes: `dc41d5ed318f65ccccad7b2765ed61cebd016774052d4284510a006355934f0a`.

The guarded CI fixture command copies these verified bytes into the local built client. Production keeps its existing public media routing; the fixture command rejects production database targets.

`mskwrapcar-d8320764.mp4` is the unchanged public 58-second video used by the MSKWRAPCAR case and its related article, captured December 7, 2026 from `https://kordev.team/api/blog-media/projects/portfolio/mskwrapcar-website-outreach/d8320764ac10bbbb7b19de1541fcb53f4358e31ce65fb58e689723d4fead9d13.mp4`. The source returned HTTP 200 and video/mp4, 22,877,003 bytes. Its independently verified SHA-256 is `d8320764ac10bbbb7b19de1541fcb53f4358e31ce65fb58e689723d4fead9d13`. The crawler-only preload serves these verified bytes as the exact offline upstream response for `cdn.example.invalid`; it requires an explicitly acknowledged loopback test database. Production startup never loads it. No upload or production media change occurs.
