import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { load } from "cheerio";
import sharp from "sharp";
import { ReviewsPage } from "./ReviewsPage";
import { publishedReviews, recentReviews } from "../data/clientReviews";
import { reviewsSeo } from "../routes/reviews";
import { buildRouteMeta } from "../server/seo/metadata";
import { PUBLIC_NAV_ITEMS } from "../components/public/PublicHeader";

test("reviews remain readable in server HTML, including critical feedback and correct source context", () => {
  const $ = load(renderToStaticMarkup(<MemoryRouter><ReviewsPage /></MemoryRouter>));
  assert.equal($("h1").text(), "Отзывы о работе KorDevTeam");
  assert.equal($("article").length, 9);
  assert.match($("#feedback blockquote").text(), /не затягивать со сроками/);
  assert.match($("#feedback blockquote").text(), /не всегда понимал/);
  assert.match($("#feedback blockquote").text(), /оперативное реагирование/);
  assert.match($("#published").text(), /29 декабря 2024 года/);
  assert.equal($('a[href="https://t.me/korotkovsStudio/189"]').length, 1);
  assert.doesNotMatch($("blockquote").text(), /Тут есть ОС|ждем от Сергея финал|В кучу собрал/);
  assert.equal($("article img").length, 10);
  assert.equal($("article img").filter((_, el) => !$(el).attr("alt")).length, 0);
  // Image links still work before hydration / without JavaScript.
  assert.equal($('article a[href^="/reviews/"]').length, 10);
  assert.ok(PUBLIC_NAV_ITEMS.some(item => item.to === "/reviews/"));
});

test("owner-confirmed reviews link to their actual projects without assigning personal authors", () => {
  const $ = load(renderToStaticMarkup(<MemoryRouter><ReviewsPage /></MemoryRouter>));
  for (const [id, project, slug] of [
    ["communication", "Награда", "nagrada"],
    ["teamwork", "WoWBanner", "wowbanner"],
    ["recommendation", "Дом.Кругом", "dom-krugom"],
    ["feedback", "Сервис Плюс", "serviceplus"],
    ["transparency", "TBI Group", "tbi-group-tour-service"],
    ["involvement", "NooDome", "noodome"],
    ["product", "Sims Dynasty Tree", "sims-dynasty-tree"],
  ]) {
    assert.equal($(`#${id} a[href="/cases/${slug}/"]`).text(), project);
  }
  assert.match($("#feedback blockquote").text(), /не затягивать со сроками/);
  for (const id of ["website", "development"]) {
    assert.equal(publishedReviews.find(review => review.id === id)?.project, undefined);
  }
  assert.doesNotMatch($("#messages").text(), /компании и даты сообщений.*не установлены/);
});

test("reviews SEO is self-canonical and does not invent ratings, authors or review dates", () => {
  const meta = buildRouteMeta(reviewsSeo);
  assert.ok(meta.some(x => "href" in x && x.href === "https://kordev.team/reviews/"));
  assert.ok(meta.some(x => "name" in x && x.name === "robots" && x.content === "index, follow"));
  const json = JSON.stringify(meta);
  assert.match(json, /BreadcrumbList/);
  assert.doesNotMatch(json, /AggregateRating|ratingValue|reviewRating|"@type":"Review"|datePublished/);
});

test("every public screenshot is an optimized actual-size image, with no broken dimension declarations", async () => {
  for (const review of [...recentReviews, ...publishedReviews]) {
    for (const image of review.images) {
      const bytes = await readFile(`public${image.src}`);
      const actual = await sharp(bytes).metadata();
      assert.equal(actual.format, "webp");
      assert.equal(actual.width, image.width);
      assert.equal(actual.height, image.height);
      assert.ok(bytes.length < 150_000);
    }
  }
});
