import assert from "node:assert/strict";
import test from "node:test";
import { load } from "cheerio";

import { createDb } from "../../src/server/db/client";
import { contentEntries } from "../../src/server/db/schema";
import { resetTestDatabase } from "../../src/server/db/testDatabase";
import { startTestRuntime } from "./support/runtime";

test("blog catalog lists every published article even when search indexing is disabled", async (t) => {
  const databaseUrl = process.env.TEST_DATABASE_URL;
  assert.ok(databaseUrl, "TEST_DATABASE_URL must point to dedicated kordev_test");
  await resetTestDatabase(databaseUrl);

  const db = createDb(databaseUrl);
  const publishedAt = new Date("2026-09-29T08:00:00.000Z");
  await db.insert(contentEntries).values([
    {
      kind: "article",
      slug: "published-indexable",
      status: "published",
      title: "Опубликованная индексируемая статья",
      excerpt: "Видна в блоге и поисковых системах.",
      bodyMd: "Текст индексируемой статьи.",
      seoTitle: "Опубликованная индексируемая статья",
      seoDescription: "Описание индексируемой статьи для поисковых систем.",
      indexable: true,
      payload: {},
      publishedAt,
    },
    {
      kind: "article",
      slug: "published-noindex",
      status: "published",
      title: "Опубликованная статья без индексации",
      excerpt: "Видна читателям блога, но закрыта от индексации.",
      bodyMd: "Текст статьи без индексации.",
      seoTitle: "Опубликованная статья без индексации",
      seoDescription: "Описание статьи, временно закрытой от поисковых систем.",
      indexable: false,
      payload: {},
      publishedAt,
    },
    {
      kind: "article",
      slug: "draft-hidden",
      status: "draft",
      title: "Неопубликованный черновик",
      excerpt: "Не должен отображаться в блоге.",
      bodyMd: "Текст черновика.",
      seoTitle: "Неопубликованный черновик",
      seoDescription: "Описание неопубликованного черновика.",
      indexable: true,
      payload: {},
    },
  ]);

  const runtime = await startTestRuntime({ DATABASE_URL: databaseUrl });
  t.after(runtime.close);

  const response = await fetch(`${runtime.origin}/blog/`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /href="\/blog\/published-indexable\/"/u);
  assert.match(html, /href="\/blog\/published-noindex\/"/u);
  assert.doesNotMatch(html, /href="\/blog\/draft-hidden\/"/u);
});

test("blog page two renders its own article and canonical; video filter stays out of the index", async (t) => {
  const databaseUrl = process.env.TEST_DATABASE_URL;
  assert.ok(databaseUrl, "TEST_DATABASE_URL must point to dedicated kordev_test");
  await resetTestDatabase(databaseUrl);
  const db = createDb(databaseUrl);
  await db.insert(contentEntries).values(Array.from({ length: 7 }, (_, index) => ({
    kind: "article" as const, slug: `pagination-${index}`, status: "published" as const,
    title: `Статья ${index}`, excerpt: "Материал для проверки каталога", bodyMd: `Текст статьи ${index}`,
    seoTitle: `Статья ${index}`, seoDescription: "Описание статьи", indexable: true, payload: {},
    publishedAt: new Date(Date.UTC(2026, 10, index + 1)),
  })));
  const runtime = await startTestRuntime({ DATABASE_URL: databaseUrl });
  t.after(runtime.close);
  const first = load(await (await fetch(`${runtime.origin}/blog/`)).text());
  assert.equal(first('a[href^="/blog/pagination-"]').length, 6);
  assert.equal(first('a[href="/blog/?page=2"]').length > 0, true);
  const response = await fetch(`${runtime.origin}/blog/?page=2&utm_source=test`);
  assert.equal(response.status, 200);
  const second = load(await response.text());
  assert.equal(second('link[rel="canonical"]').attr("href"), "https://kordev.team/blog/?page=2");
  assert.equal(second('meta[property="og:url"]').attr("content"), "https://kordev.team/blog/?page=2");
  assert.equal(second('a[href^="/blog/pagination-"]').length, 1);
  assert.equal(second('a[href="/blog/pagination-0/"]').length, 1);
  assert.equal(second('a[href="/blog/"]').length > 0, true);
  const filtered = load(await (await fetch(`${runtime.origin}/blog/?format=video`)).text());
  assert.equal(filtered('meta[name="robots"]').attr("content"), "noindex, follow");
  assert.equal(filtered('link[rel="canonical"]').attr("href"), "https://kordev.team/blog/");
});
