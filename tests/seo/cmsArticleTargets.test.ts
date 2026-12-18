import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { cmsArticleTargets, loadAllArticleSources } from "../../src/server/content/articleSources";

test("external related articles exist in the published CMS snapshot and stay outside release ownership", async () => {
  const articles = await loadAllArticleSources();
  const local = new Set(articles.map(a => a.slug));
  const external = new Set(articles.flatMap(a => a.payload.relatedArticleSlugs).filter(slug => !local.has(slug)));
  assert.deepEqual(external, new Set(cmsArticleTargets));
  const { entries } = JSON.parse(await readFile("tests/fixtures/crawler-cms-published.json", "utf8"));
  for (const slug of external) {
    const found = entries.some(({ entry }: { entry: Record<string, unknown> }) =>
      entry.slug === slug && entry.kind === "article" && entry.status === "published" && entry.indexable);
    assert.ok(found, slug);
  }
});
