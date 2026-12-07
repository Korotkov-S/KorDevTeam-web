// Offline upstream for the exact published video referenced by the frozen CMS fixture.
// Explicitly loaded only by the disposable crawler runtime; never by production startup.
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const database = new URL(process.env.DATABASE_URL || "invalid:");
if (process.env.CI !== "true" || process.env.CMS_CRAWLER_FIXTURE_ACK !== "local-ci-only"
    || !["postgres:", "postgresql:"].includes(database.protocol)
    || !["localhost", "127.0.0.1", "[::1]"].includes(database.hostname)
    || !["/kordev_test", "/kordev_ci"].includes(database.pathname)
    || database.search || database.hash
    || process.env.PUBLIC_MEDIA_BASE_URL !== "https://cdn.example.invalid/") {
  throw Error("crawler_media_fixture_target_invalid");
}
const checksum = "d8320764ac10bbbb7b19de1541fcb53f4358e31ce65fb58e689723d4fead9d13";
const bytes = await readFile(new URL("./crawler-assets/mskwrapcar-d8320764.mp4", import.meta.url));
if (bytes.length !== 22877003 || createHash("sha256").update(bytes).digest("hex") !== checksum) {
  throw Error("crawler_media_fixture_invalid");
}
const upstreamUrl = `https://cdn.example.invalid/projects/portfolio/mskwrapcar-website-outreach/${checksum}.mp4`;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, options = {}) => {
  const url = input instanceof Request ? input.url : String(input);
  if (url !== upstreamUrl) return originalFetch(input, options);
  const method = options.method || (input instanceof Request ? input.method : "GET");
  if (!["GET", "HEAD"].includes(method)) return new Response(null, { status: 405 });
  return new Response(method === "HEAD" ? null : bytes, { headers: {
    "content-type": "video/mp4", "content-length": String(bytes.length),
  } });
};
