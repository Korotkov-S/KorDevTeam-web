import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { afterEach, test } from "node:test";
import { JSDOM } from "jsdom";
import React from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const dom = new JSDOM('<!doctype html><html lang="ru"><body></body></html>', {
  url: "https://kordev.team/blog/editorial/",
});
const matchMedia = (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false,
});
dom.window.matchMedia = matchMedia as typeof dom.window.matchMedia;
Object.assign(globalThis, {
  React,
  window: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  Node: dom.window.Node,
  Document: dom.window.Document,
  MutationObserver: dom.window.MutationObserver,
  getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
  matchMedia,
  IS_REACT_ACT_ENVIRONMENT: true,
});

const require = createRequire(import.meta.url);
const { cleanup, render, screen } = require("@testing-library/react");
require("../i18n");
const { BlogPostPage } = require("./BlogPostPage");
const { getBlogCategory } = require("../lib/blogCategories") as typeof import("../lib/blogCategories");
const { selectPublishedRelatedEntries } = require("../routes/blog-post") as typeof import("../routes/blog-post");
const businessCategory = getBlogCategory("business-automation")!;

afterEach(cleanup);
test("article detail renders its supplied count and preserves its factual body", () => {
  render(<MemoryRouter initialEntries={["/blog/a/"]}><BlogPostPage article={{ title: "Article", excerpt: "Lead", bodyMd: "Сохранённый текст статьи", tags: [], readTime: "5 мин", coverUrl: "", imageUrls: [], category: null, viewCount: "21" }} category={null} relatedArticles={[]} /></MemoryRouter>);
  assert.ok(screen.getByLabelText("21 просмотр")); assert.ok(screen.getByText("Сохранённый текст статьи"));
  assert.equal(screen.queryByRole("heading", { name: "Диагностика обмена заказами с 1С" }), null);
});

test("the 1C exchange article supplies all diagnostic steps and a downloadable checklist", () => {
  render(
    <MemoryRouter initialEntries={["/blog/1c-website-order-exchange-errors/"]}>
      <Routes>
        <Route path="/blog/:slug/" element={<BlogPostPage article={{
          title: "Почему сайт и 1С расходятся по заказам",
          excerpt: "Как разобрать ошибки обмена",
          bodyMd: "## Сначала определите само расхождение",
          readTime: "8 мин",
          tags: [],
          coverUrl: "",
          imageUrls: [],
          category: null,
        }} category={null} relatedArticles={[]} />} />
      </Routes>
    </MemoryRouter>,
  );

  const diagnostic = screen.getByRole("region", { name: "Диагностика обмена заказами с 1С" });
  const scenarios = [...diagnostic.querySelectorAll("details")];
  assert.equal(scenarios.length, 4);
  assert.ok(scenarios.every((scenario) => scenario.querySelectorAll("li").length === 3));

  const download = screen.getByRole("link", { name: "Скачать шаблон сверки (CSV)" });
  assert.equal(download.getAttribute("href"), "/downloads/1c-order-exchange-checklist.csv");
  assert.ok(download.hasAttribute("download"));
  assert.ok(screen.getByRole("heading", { name: "Сначала определите само расхождение" }));
});

test("article opens with a visible lead and a personal author byline", () => {
  render(
    <MemoryRouter initialEntries={["/blog/editorial/"]}>
      <Routes>
        <Route path="/blog/:slug/" element={<BlogPostPage article={{
          title: "Как перестроить рабочий процесс",
          excerpt: "Практический разбор автоматизации без лишних инструментов.",
          bodyMd: "## Первый шаг\n\nНачните с карты процесса.",
          publishedAt: "2026-09-01T00:00:00.000Z",
          updatedAt: "2026-09-02T00:00:00.000Z",
          readTime: "5 мин",
          tags: ["Автоматизация"],
          coverUrl: "",
          imageUrls: [],
          media: {},
          category: "business-automation",
        }} category={businessCategory} relatedArticles={[]} />}/>
      </Routes>
    </MemoryRouter>,
  );

  assert.ok(screen.getByText("Практический разбор автоматизации без лишних инструментов."));
  const author = screen.getByRole("complementary", { name: "Об авторе" });
  assert.ok(author.textContent?.includes("Геннадий Коротков"));
  assert.ok(author.textContent?.includes("Руководитель KorDevTeam"));
  assert.equal(author.querySelector("img")?.getAttribute("src"), "/team/gennady-korotkov.jpg?v=20260919");
});

test("article does not repeat an excerpt that already opens the body", () => {
  render(
    <MemoryRouter initialEntries={["/blog/editorial/"]}>
      <Routes>
        <Route path="/blog/:slug/" element={<BlogPostPage article={{
          title: "Рабочий процесс",
          excerpt: "Вступление к статье.",
          bodyMd: "Вступление к статье.\n\n## Первый раздел\n\nОсновной текст.",
          publishedAt: "2026-09-01T00:00:00.000Z",
          readTime: "3 мин",
          tags: [],
          coverUrl: "",
          imageUrls: [],
          media: {},
          category: "business-automation",
        }} category={businessCategory} relatedArticles={[]} />}/>
      </Routes>
    </MemoryRouter>,
  );

  assert.equal(screen.getAllByText("Вступление к статье.").length, 1);
  assert.ok(screen.getByRole("heading", { name: "Первый раздел" }));
});

test("article hero preserves the specific markdown alt text for its source image", () => {
  render(
    <MemoryRouter initialEntries={["/blog/editorial/"]}>
      <Routes>
        <Route path="/blog/:slug/" element={<BlogPostPage article={{
          title: "Рабочий процесс",
          excerpt: "Практический разбор.",
          bodyMd: "![Обсуждение процесса за столом](/first.jpg)",
          publishedAt: "2026-09-01T00:00:00.000Z",
          readTime: "3 мин",
          tags: [],
          coverUrl: "/first.jpg",
          imageUrls: ["/first.jpg"],
          media: {},
          category: "business-automation",
        }} category={businessCategory} relatedArticles={[]} />}/>
      </Routes>
    </MemoryRouter>,
  );

  assert.ok(screen.getByAltText("Обсуждение процесса за столом"));
});

test("article content column can shrink around a wide markdown table", () => {
  render(
    <MemoryRouter initialEntries={["/blog/editorial/"]}>
      <Routes>
        <Route path="/blog/:slug/" element={<BlogPostPage article={{
          title: "Рабочий процесс",
          excerpt: "Практический разбор.",
          bodyMd: "| Шаг | Участник | Результат |\n| --- | --- | --- |\n| Получить заявку | Сайт | Заявка создана |",
          publishedAt: "2026-09-01T00:00:00.000Z",
          readTime: "3 мин",
          tags: [],
          coverUrl: "",
          imageUrls: [],
          media: {},
          category: "business-automation",
        }} category={businessCategory} relatedArticles={[]} />}/>
      </Routes>
    </MemoryRouter>,
  );

  const articleBody = document.querySelector('[itemprop="articleBody"]');
  assert.ok(articleBody?.parentElement?.classList.contains("min-w-0"));
});

test("article title can wrap an unbroken long word on a narrow screen", () => {
  render(
    <MemoryRouter initialEntries={["/blog/editorial/"]}>
      <Routes>
        <Route path="/blog/:slug/" element={<BlogPostPage article={{
          title: "CRM для предпринимателя",
          excerpt: "Практический разбор.",
          bodyMd: "Основной текст.",
          publishedAt: "2026-09-01T00:00:00.000Z",
          readTime: "3 мин",
          tags: [],
          coverUrl: "",
          imageUrls: [],
          media: {},
          category: "business-automation",
        }} category={businessCategory} relatedArticles={[]} />}/>
      </Routes>
    </MemoryRouter>,
  );

  const title = screen.getByRole("heading", { name: "CRM для предпринимателя", level: 1 });
  assert.ok(title.classList.contains("break-words"));
});

test("a published legacy article without taxonomy remains readable", () => {
  render(
    <MemoryRouter initialEntries={["/blog/editorial/"]}>
      <Routes>
        <Route path="/blog/:slug/" element={<BlogPostPage article={{
          title: "Материал из редактора",
          excerpt: "Опубликован до введения категорий.",
          bodyMd: "Основной текст.",
          publishedAt: "2026-09-01T00:00:00.000Z",
          readTime: "3 мин",
          tags: [],
          coverUrl: "",
          imageUrls: [],
          media: {},
          category: null,
        }} category={null} relatedArticles={[]} />}/>
      </Routes>
    </MemoryRouter>,
  );

  assert.ok(screen.getByRole("heading", { name: "Материал из редактора", level: 1 }));
  assert.equal(document.querySelector('nav[aria-label="Хлебные крошки"]'), null);
  assert.ok(screen.getAllByRole("button", { name: "Вернуться к блогу" }).length >= 1);
});

const relatedArticles = ["related-one", "related-two", "related-three"].map((slug, index) => ({
  id: `related-${index}`,
  slug,
  title: `Связанная статья ${index + 1}`,
  excerpt: "Практическое продолжение темы.",
  date: `2026-08-${String(index + 1).padStart(2, "0")}`,
  readTime: "4 мин",
  tags: ["Автоматизация"],
  category: "business-automation" as const,
}));

test("article renders category breadcrumbs and three curated related cards in order", () => {
  render(
    <MemoryRouter initialEntries={["/blog/editorial/"]}>
      <Routes>
        <Route path="/blog/:slug/" element={<BlogPostPage article={{
          title: "Рабочий процесс",
          excerpt: "Практический разбор.",
          bodyMd: "Основной текст.",
          publishedAt: "2026-09-01T00:00:00.000Z",
          readTime: "3 мин",
          tags: [],
          coverUrl: "",
          imageUrls: [],
          media: {},
          category: "business-automation",
        }} category={businessCategory} relatedArticles={relatedArticles} />}/>
      </Routes>
    </MemoryRouter>,
  );

  assert.equal(document.querySelector('nav[aria-label="Хлебные крошки"] a[href="/blog/"]')?.textContent, "Блог");
  assert.equal(document.querySelector('nav[aria-label="Хлебные крошки"] a[href="/blog/category/business-automation/"]')?.textContent, "Автоматизация бизнеса");
  assert.deepEqual(
    [...document.querySelectorAll('section[aria-labelledby="related-articles-title"] article a')]
      .map(link => link.getAttribute("href")),
    ["/blog/related-one/", "/blog/related-two/", "/blog/related-three/"],
  );
});

test("published related lookup omits an unavailable article and preserves curated order", () => {
  const available = [
    { slug: "related-three" },
    { slug: "related-one" },
  ];

  assert.deepEqual(
    selectPublishedRelatedEntries(
      ["related-one", "related-two", "related-three"],
      available as Parameters<typeof selectPublishedRelatedEntries>[1],
    ).map(entry => entry.slug),
    ["related-one", "related-three"],
  );
});

test("a standalone portrait video opens from its cover and leaves the article text readable", () => {
  const { fireEvent } = require("@testing-library/react");
  const { container } = render(<MemoryRouter initialEntries={["/blog/warehouse/"]}>
    <BlogPostPage article={{
      title: "Где разместить склад", excerpt: "Стоимость смены и доставки.",
      bodyMd: "[Видео, 2:18](https://storage.example/warehouse.mp4)\n\nСравните стоимость смены и доставки.",
      videoSourceUrl: "/videos/warehouse.mp4",
      tags: [], readTime: "", coverUrl: "/warehouse.png", imageUrls: [], category: null,
    }} category={null} relatedArticles={[]} />
  </MemoryRouter>);
  const cover = screen.getByRole("button", { name: "Смотреть видео" });
  assert.equal(container.querySelectorAll("video").length, 0);
  assert.ok(screen.getByText("Сравните стоимость смены и доставки."));
  const original = dom.window.HTMLMediaElement.prototype.play;
  dom.window.HTMLMediaElement.prototype.play = async () => {};
  try {
    fireEvent.click(cover);
    const players = container.querySelectorAll("video");
    assert.equal(players.length, 1);
    assert.equal(players[0].getAttribute("src"), "/videos/warehouse.mp4");
    assert.ok(players[0].hasAttribute("playsinline"));
    assert.ok(players[0].hasAttribute("controls"));
    assert.equal(players[0].poster, "https://kordev.team/warehouse.png");
  } finally {
    dom.window.HTMLMediaElement.prototype.play = original;
  }
});

test("landscape video uses the standard article cover and author layout with a 16:9 inline player", () => {
  const { container } = render(<MemoryRouter initialEntries={["/blog/team/"]}>
    <BlogPostPage article={{
      title: "Внешняя команда", excerpt: "Процесс и подрядчики.",
      bodyMd: "[Видео, 0:57](/video/team.mp4)\n\nТекст.",
      tags: ["Привлечение клиентов"], readTime: "5 мин", coverUrl: "/cover.jpg", imageUrls: [], category: null,
      videoOrientation: "landscape",
    }} category={null} relatedArticles={[]} />
  </MemoryRouter>);
  const cover = screen.getByRole("button", { name: "Смотреть видео" });
  assert.ok(cover.classList.contains("aspect-video"));
  assert.equal(cover.classList.contains("aspect-[9/16]"), false);
  const heroCover = container.querySelector('img[src="/cover.jpg"]');
  assert.ok(heroCover);
  assert.equal(cover.contains(heroCover), false);
  assert.ok(heroCover.compareDocumentPosition(cover) & Node.DOCUMENT_POSITION_FOLLOWING);
  assert.ok(screen.getByRole("complementary", { name: "Об авторе" }));
  const topics = screen.getByRole("list", { name: "Темы статьи" });
  assert.ok(container.querySelector("article header")?.contains(topics));
  assert.equal(container.querySelectorAll("h1").length, 1);
  assert.ok(screen.getByText("Текст."));
});

test("a RUTUBE article opens its official player on demand and keeps the public link", () => {
  const { fireEvent } = require("@testing-library/react");
  const videoId = "5099c8eb3ee3d4a49dc75068b2e11cf5";
  const publicUrl = `https://rutube.ru/video/${videoId}/`;
  const title = "DISC и ИИ";
  const { container } = render(<MemoryRouter initialEntries={["/blog/disc-ai-team-clients/"]}>
    <BlogPostPage article={{
      title, excerpt: "Запись выступления Геннадия Короткова",
      bodyMd: `Вступление.\n\n[Видео, 59:40](${publicUrl})\n\nТекст выступления.`,
      tags: [], readTime: "", coverUrl: "/disc-cover.webp", imageUrls: [], category: null,
    }} category={null} relatedArticles={[]} />
  </MemoryRouter>);
  assert.equal(container.querySelector("iframe"), null);
  const cover = screen.getByRole("button", { name: "Смотреть видео" });
  assert.ok(cover.classList.contains("aspect-video"));
  assert.equal(container.querySelectorAll('img[src="/disc-cover.webp"]').length, 1);
  const link = screen.getByRole("link", { name: "Открыть на RUTUBE" });
  assert.equal(link.getAttribute("href"), publicUrl);
  assert.ok(screen.getByText("59:40"));
  fireEvent.click(cover);
  const frame = screen.getByTitle(title);
  assert.equal(frame.tagName, "IFRAME");
  assert.equal(frame.getAttribute("src"), `https://rutube.ru/play/embed/${videoId}/?autoplay=true`);
  assert.ok(frame.hasAttribute("allowfullscreen"));
  assert.equal(screen.getByRole("link", { name: "Открыть на RUTUBE" }).getAttribute("href"), publicUrl);
  assert.ok(screen.getByText("Текст выступления."));
});

test("a similar hostname cannot open an embedded player", () => {
  const { extractBlogVideo } = require("../lib/blogVideo");
  const markdown = "[Видео, 59:40](https://rutube.ru.example/video/5099c8eb3ee3d4a49dc75068b2e11cf5/)";
  assert.deepEqual(extractBlogVideo(markdown), { video: null, markdown });
});
