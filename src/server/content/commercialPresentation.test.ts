import assert from "node:assert/strict";
import test from "node:test";
import { caseCard, commercialCasePage, contentCard, servicePage } from "./commercialPresentation";
import { legacyCaseContent } from "./presentation";
import type { ContentEntry } from "./types";

function serviceFixture(payload: Record<string, unknown> = {}): ContentEntry {
  return {
    id: "00000000-0000-4000-8000-000000000001", kind: "service", slug: "integrations", title: "Интеграция и автоматизация бизнеса",
    excerpt: "  Автоматизируем повторяемые процессы.  ", bodyMd: "# Тело", seoTitle: "SEO", seoDescription: "Описание",
    payload: { h1: "Интеграция и автоматизация бизнеса", lead: "  Убираем ручную работу.  ", ...payload }, indexable: true,
    status: "published", version: 1, ogMediaId: null, manualCanonicalPath: null, publishedAt: new Date(), createdAt: new Date(), updatedAt: new Date(),
  };
}

function caseFixture(payload: Record<string, unknown> = {}): ContentEntry {
  return {
    id: "00000000-0000-4000-8000-000000000002", kind: "case", slug: "case", title: "Кейс", excerpt: "  Описание кейса.  ",
    bodyMd: "# Тело", seoTitle: "SEO", seoDescription: "Описание", payload, indexable: true, status: "published", version: 1,
    ogMediaId: null, manualCanonicalPath: null, publishedAt: new Date(), createdAt: new Date(), updatedAt: new Date(),
  };
}

const localCover = {
  src: "/projects/portfolio/serviceplus/cover.webp",
  alt: "Мобильное приложение ServicePlus для осмотра техники",
  width: 1600,
  height: 1000,
};

test("homepage and service article previews preserve validated cover focus", () => {
  const article: ContentEntry = { ...serviceFixture(), kind: "article", payload: { coverFocusY: 12 } };
  assert.equal(contentCard(article).imageFocusY, 12);
  assert.equal(contentCard({ ...article, payload: { coverFocusY: 101 } }).imageFocusY, undefined);
  assert.equal(contentCard(serviceFixture({ coverFocusY: 12 })).imageFocusY, undefined);
});

test("homepage video covers use the site delivery URL without sending responsive images back to S3", () => {
  const previous = process.env.PUBLIC_MEDIA_BASE_URL;
  process.env.PUBLIC_MEDIA_BASE_URL = "https://media.example.test/";
  try {
    const id = "00000000-0000-4000-8000-000000000003";
    const key = `media/v1/aa/${"a".repeat(64)}/original.jpg`;
    const article: ContentEntry = { ...serviceFixture(), kind: "article",
      bodyMd: `[Видео, 0:58](https://media.example.test/projects/portfolio/example/${"b".repeat(64)}.mp4)`,
      payload: { coverUrl: `media:${id}`, coverFocusY: 30 } };
    const image = { id, src: `https://media.example.test/${key}`,
      srcSet: `https://media.example.test/media/v1/aa/${"a".repeat(64)}/640.webp 640w`,
      sizes: "100vw", alt: "Автор показывает сайт клиента", decorative: false, width: 1280, height: 720 };
    const card = contentCard(article, { [id]: image });
    assert.equal(card.image?.src, `/api/blog-media/${key}`);
    assert.equal(card.image?.srcSet, "");
    assert.equal(card.image?.alt, image.alt);
    assert.equal(card.image?.width, 1280);
    assert.equal(card.imageFocusY, 30);
    assert.equal(contentCard({ ...article, bodyMd: "Обычная статья" }, { [id]: image }).image, image);
  } finally {
    if (previous === undefined) delete process.env.PUBLIC_MEDIA_BASE_URL;
    else process.env.PUBLIC_MEDIA_BASE_URL = previous;
  }
});

test("compact article previews use their own legacy covers or gallery images", () => {
  const article: ContentEntry = {
    ...serviceFixture(),
    kind: "article",
    payload: { coverUrl: "/blog/real-cover.webp", imageUrls: ["/blog/gallery.webp"] },
  };

  assert.equal(contentCard(article).image?.src, "/blog/real-cover.webp");
  assert.equal(contentCard({ ...article, payload: { imageUrls: ["/blog/gallery.webp"] } }).image?.src, "/blog/gallery.webp");
  assert.equal(contentCard({ ...article, payload: {} }).image, null);
});

test("service presentation omits empty optional blocks and preserves confirmed payload", () => {
  const view = servicePage(serviceFixture({
    priceFrom: null, priceFactors: [" ", "  Complexity  "], timeRange: " ", results: [],
    problems: ["  Manual work  ", " "], processSteps: [{ title: "  Discovery ", description: " Map workflows " }],
  }), {}, [], [], []);

  assert.deepEqual(view.price, { from: null, factors: ["Complexity"], timeRange: null });
  assert.deepEqual(view.results, []);
  assert.equal(view.h1, "Интеграция и автоматизация бизнеса");
  assert.deepEqual(view.problems, ["Manual work"]);
  assert.deepEqual(view.processSteps, [{ title: "Discovery", description: "Map workflows" }]);
});

test("service presentation preserves structured process expertise and trims its content", () => {
  const view = servicePage(serviceFixture({
    readinessIntro: "  Повторяемый процесс можно измерить. ",
    readinessConclusion: "  Сначала стабилизируем правила. ",
    readiness: [{ title: "  Работа повторяется ", description: " Сценарий выполняется регулярно. " }],
    deliverables: ["  Карта AS IS ", " "],
    methodologies: [{ title: "  BPMN 2.0 ", description: " Единая нотация. ", href: "https://www.omg.org/bpmn/" }],
    benefits: [{ title: "  Освобождает время ", description: " Убирает рутинные операции. " }],
    methodologyPrinciples: ["  Рассматриваем процесс целиком ", " "],
    impactMetrics: [{ title: "  Время цикла ", description: " Сравниваем до и после. " }],
    recommendedReading: [{ title: "  Учитесь видеть ", description: " Майк Ротер и Джон Шук. " }],
  }));

  assert.equal(view.readinessIntro, "Повторяемый процесс можно измерить.");
  assert.equal(view.readinessConclusion, "Сначала стабилизируем правила.");
  assert.deepEqual(view.readiness, [{ title: "Работа повторяется", description: "Сценарий выполняется регулярно." }]);
  assert.deepEqual(view.deliverables, ["Карта AS IS"]);
  assert.deepEqual(view.methodologies, [{ title: "BPMN 2.0", description: "Единая нотация.", href: "https://www.omg.org/bpmn/" }]);
  assert.deepEqual((view as unknown as { benefits: unknown }).benefits, [{ title: "Освобождает время", description: "Убирает рутинные операции." }]);
  assert.deepEqual((view as unknown as { methodologyPrinciples: unknown }).methodologyPrinciples, ["Рассматриваем процесс целиком"]);
  assert.deepEqual(view.impactMetrics, [{ title: "Время цикла", description: "Сравниваем до и после." }]);
  assert.deepEqual(view.recommendedReading, [{ title: "Учитесь видеть", description: "Майк Ротер и Джон Шук." }]);
});

test("service presentation does not create price without confirmed fields", () => {
  const view = servicePage(serviceFixture({ priceFrom: null, priceFactors: [" "], timeRange: " " }), {}, [], [], []);
  assert.equal(view.price, null);
});

test("service presentation preserves a monthly hour package and hourly rate", () => {
  const view = servicePage(serviceFixture({
    priceFrom: 38000,
    pricePackageHours: 20,
    priceHourlyRate: 1900,
    priceFactors: ["Состояние кода"],
    timeRange: "по согласованному SLA",
  }));

  assert.deepEqual(view.price, {
    from: 38000,
    factors: ["Состояние кода"],
    timeRange: "по согласованному SLA",
    packageHours: 20,
    hourlyRate: 1900,
  });
});

test("case card never invents an impact metric", () => {
  const view = caseCard(caseFixture({ results: [] }), {});
  assert.equal(view.result, null);
  assert.doesNotMatch(JSON.stringify(view), /95%|8 недель|83%/);
});

test("CMS case covers and gallery use the existing same-origin media route", () => {
  const previous = process.env.PUBLIC_MEDIA_BASE_URL;
  process.env.PUBLIC_MEDIA_BASE_URL = "https://media.example.test/";
  try {
    const id = "00000000-0000-4000-8000-000000000099";
    const key = `media/v1/aa/${"a".repeat(64)}/original.webp`;
    const image = { id, src: `https://media.example.test/${key}`, srcSet: "https://media.example.test/640.webp 640w",
      sizes: "100vw", alt: "Реальный интерфейс", decorative: false, width: 1568, height: 1003 };
    const entry = caseFixture({ screenshots: [id, localCover] });
    const media = { [id]: image };
    assert.equal(caseCard(entry, media).image?.src, `/api/blog-media/${key}`);
    assert.equal(caseCard(entry, media).image?.srcSet, "");
    const gallery = commercialCasePage(entry, media).screenshots;
    assert.equal(gallery[0]?.src, `/api/blog-media/${key}`);
    assert.equal(gallery[0]?.alt, image.alt);
    assert.equal(gallery[1]?.src, localCover.src);
    assert.equal(caseCard({ ...entry, payload: {}, ogMediaId: id }, media).image?.src, `/api/blog-media/${key}`);
    assert.equal(caseCard(entry, { [id]: { ...image, src: "https://other.example/original.webp" } }).image?.src, "https://other.example/original.webp");
    assert.equal(image.srcSet, "https://media.example.test/640.webp 640w");
  } finally {
    if (previous === undefined) delete process.env.PUBLIC_MEDIA_BASE_URL;
    else process.env.PUBLIC_MEDIA_BASE_URL = previous;
  }
});

test("case card falls back to the migrated legacy body image", () => {
  const mediaId = "00000000-0000-4000-8000-000000000099";
  const entry = {
    ...caseFixture(),
    bodyMd: `![Интерфейс кейса](media:${mediaId})`,
  };
  const image = {
    id: mediaId,
    src: "/media/case-cover.webp",
    srcSet: "/media/case-cover.webp 1280w",
    sizes: "(max-width: 768px) 100vw, 960px",
    alt: "Интерфейс кейса",
    decorative: false,
    width: 1280,
    height: 720,
  };

  assert.deepEqual(caseCard(entry, { [mediaId]: image }).image, image);
});

test("case presentation resolves local media and structured commercial fields without S3 records", () => {
  const view = commercialCasePage(caseFixture({
    h1: "ServicePlus",
    technologies: ["React Native"],
    features: ["Фотофиксация"],
    tags: ["Мобильные приложения"],
    screenshots: [localCover],
    demoUrl: "https://servicplus.ru/",
  }));

  assert.equal(view.screenshots[0]?.src, localCover.src);
  assert.equal(view.screenshots[0]?.width, 1600);
  assert.deepEqual(view.technologies, ["React Native"]);
  assert.deepEqual(view.features, ["Фотофиксация"]);
  assert.equal(view.demoUrl, "https://servicplus.ru/");
  assert.deepEqual(caseCard(caseFixture({ screenshots: [localCover], tags: ["Мобильные приложения"] })).tags, ["Мобильные приложения"]);
  assert.deepEqual(caseCard(caseFixture({ categories: ["mobile", "automation"] })).categories, ["mobile", "automation"]);
});

test("legacy case removes the first markdown heading when its normalized text matches the entry title", () => {
  const entry = {
    ...caseFixture({ h1: "  Кейс   для CRM  " }),
    bodyMd: [
      "# кейс для crm",
      "Описание проекта без повторения заголовка страницы.",
    ].join("\n"),
  };

  const legacy = legacyCaseContent(entry);

  assert.doesNotMatch(legacy.bodyMd, /^#\s+кейс для crm$/im);
  assert.equal(legacy.bodyMd, "Описание проекта без повторения заголовка страницы.");
});

test("legacy case removes a matching title heading by position without changing earlier inline text", () => {
  const entry = {
    ...caseFixture(),
    bodyMd: [
      "В описании упоминается # Кейс как название страницы.",
      "",
      "# Кейс",
      "Описание проекта без повторения заголовка страницы.",
    ].join("\n"),
  };

  const legacy = legacyCaseContent(entry);

  assert.match(legacy.bodyMd, /^В описании упоминается # Кейс как название страницы\.$/m);
  assert.doesNotMatch(legacy.bodyMd, /^# Кейс$/m);
});

test("legacy case preserves the first markdown heading when its normalized text differs from the entry title", () => {
  const entry = {
    ...caseFixture(),
    bodyMd: [
      "## Контекст проекта",
      "Клиенту была нужна единая рабочая среда.",
      "",
      "## Решение",
      "Мы собрали её в одном приложении.",
    ].join("\n"),
  };

  const legacy = legacyCaseContent(entry);

  assert.match(legacy.bodyMd, /^## Контекст проекта/m);
  assert.match(legacy.bodyMd, /Клиенту была нужна единая рабочая среда\./);
});

test("commercial cases prefer structured fields and decode only missing legacy fields", () => {
  const entry = {
    ...caseFixture({ problem: "Структурированная задача" }),
    title: "Legacy case",
    bodyMd: [
      "## Задача",
      "Legacy задача",
      "",
      "## Решение",
      "Legacy решение",
      "",
      "## Технологии",
      "- TypeScript",
      "",
      "[Сайт проекта](https://example.com/demo)",
    ].join("\n"),
  };

  const view = commercialCasePage(entry);

  assert.equal(view.problem, "Структурированная задача");
  assert.equal(view.solution, "Legacy решение");
  assert.equal(view.demoUrl, "https://example.com/demo");
  assert.doesNotMatch(view.bodyMd, /Сайт проекта|Технологии/);
});

test("commercial case filters blank fields and draft related entries", () => {
  const draftService = { ...serviceFixture(), status: "draft" as const };
  const page = commercialCasePage(caseFixture({
    problem: " ", constraints: ["  Fixed deadline  ", " "], solution: "  Platform  ", architecture: " ",
    integrations: ["  ERP  "], team: ["  Analyst  "], testimonial: "  Спасибо  ", screenshots: ["missing"],
  }), {}, [draftService], [caseFixture({ results: [{ title: "  Verified result  ", description: "  Confirmed by client  " }] })]);

  assert.equal(page.problem, null);
  assert.deepEqual(page.constraints, ["Fixed deadline"]);
  assert.equal(page.solution, "Platform");
  assert.equal(page.architecture, null);
  assert.deepEqual(page.relatedServices, []);
  assert.equal(page.relatedCases[0]?.result, "Verified result");
  assert.equal(page.testimonial, "Спасибо");
});
