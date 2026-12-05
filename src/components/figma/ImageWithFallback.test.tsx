import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ImageWithFallback } from "./ImageWithFallback";

test("media API images keep their actual format instead of requesting an invented WebP URL", () => {
  for (const src of ["/api/blog-media/media/v1/aa/" + "a".repeat(64) + "/original.jpg", "/api/media/example.jpg"]) {
    const html = renderToStaticMarkup(<ImageWithFallback src={src} alt="Обложка статьи" />);
    assert.ok(html.includes(`src="${src}"`));
    assert.ok(!html.includes("<picture>"));
    assert.ok(!html.includes("original.webp"));
  }
});

test("local static images retain their WebP alternative", () => {
  const html = renderToStaticMarkup(<ImageWithFallback src="/projects/cover.jpg" alt="Обложка" />);
  assert.ok(html.includes("<picture>"));
  assert.ok(html.includes('srcSet="/projects/cover.webp"'));
});
