import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "./ui/pagination";
import {
  buildPaginationItems,
  BLOG_POSTS_PER_PAGE,
  getBlogPageHref,
  normalizeBlogPage,
  sortBlogPostsByDate,
} from "../lib/blogPresentation.mjs";
import { Section, SectionHeading } from "./public/Section";
import { BlogCard, type BlogPostCardView } from "./BlogCard";
import { BlogCategoryNav } from "./BlogCategoryNav";
import type { BlogCategorySlug } from "../lib/blogCategories";

export type BlogHeading = { eyebrow?: string; title: string; description?: string };

export function Blog({
  withId = true,
  mode = "index",
  posts = [],
  heading,
  serviceLink,
  breadcrumbs,
}: {
  withId?: boolean;
  mode?: "preview" | "index" | "category";
  posts?: BlogPostCardView[];
  heading?: BlogHeading;
  serviceLink?: { href: string; label: string };
  breadcrumbs?: ReactNode;
} = {}) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const postsPerPage = mode === "preview" ? 3 : BLOG_POSTS_PER_PAGE;

  const videoOnly = mode === "index" && searchParams.get("format") === "video";
  const postsResolved = true;

  const sortedPosts = useMemo(
    () => sortBlogPostsByDate(posts) as BlogPostCardView[],
    [posts],
  );
  const matchingPosts = videoOnly ? sortedPosts.filter(post => post.videoDuration) : sortedPosts;
  const totalPages = Math.max(1, Math.ceil(matchingPosts.length / postsPerPage));
  const requestedPage = mode === "index" ? searchParams.get("page") : null;
  const currentPage =
    mode === "index" ? normalizeBlogPage(requestedPage, totalPages) : 1;
  const startIndex = (currentPage - 1) * postsPerPage;
  const endIndex = startIndex + postsPerPage;
  const currentPosts = mode === "category" ? matchingPosts : matchingPosts.slice(startIndex, endIndex);
  const categoryCounts = sortedPosts.reduce<Partial<Record<BlogCategorySlug, number>>>((counts, post) => {
    if (post.category) counts[post.category] = (counts[post.category] ?? 0) + 1;
    return counts;
  }, {});

  useEffect(() => {
    if (mode !== "index" || !postsResolved) return;

    const expectedPage = currentPage === 1 ? null : String(currentPage);
    if (requestedPage === expectedPage) return;

    const nextParams = new URLSearchParams(searchParams);
    if (expectedPage === null) nextParams.delete("page");
    else nextParams.set("page", expectedPage);
    setSearchParams(nextParams, { replace: true, preventScrollReset: true });
  }, [
    currentPage,
    mode,
    postsResolved,
    requestedPage,
    searchParams,
    setSearchParams,
  ]);

  const handlePageChange = (page: number) => {
    if (mode !== "index") return;
    const nextPage = normalizeBlogPage(page, totalPages);
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage === 1) nextParams.delete("page");
    else nextParams.set("page", String(nextPage));
    setSearchParams(nextParams, { preventScrollReset: true });

    window.requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      sectionRef.current?.focus({ preventScroll: true });
    });
  };

  const pageHref = (page: number) =>
    videoOnly ? `/blog/?format=video${page > 1 ? `&page=${page}` : ""}` : getBlogPageHref(page);
  const paginationItems = buildPaginationItems(currentPage, totalPages);
  const resolvedHeading = heading ?? {
    eyebrow: t("blog.title"),
    title: t("blog.title"),
    description: t("blog.subtitle"),
  };
  return (
    <Section id={withId ? "blog" : undefined} className="scroll-mt-20 pt-32 lg:pt-36">
      <div ref={sectionRef} tabIndex={-1} itemScope itemType="https://schema.org/Blog">
        <meta itemProp="name" content={t("blog.title")} />
        <meta itemProp="description" content={t("blog.subtitle")} />
        {breadcrumbs}
        <div className="mb-12 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            level={mode === "preview" ? 2 : 1}
            eyebrow={resolvedHeading.eyebrow}
            title={resolvedHeading.title}
            description={resolvedHeading.description}
          />
          {mode === "preview" && (
            <Link to="/blog/" className="font-semibold text-[var(--public-blue)] underline underline-offset-4">
              {t("blog.allArticles")} →
            </Link>
          )}
          {mode === "category" && serviceLink ? (
            <Link to={serviceLink.href} className="font-semibold text-[var(--public-blue)] underline underline-offset-4">
              {serviceLink.label} →
            </Link>
          ) : null}
        </div>

        {mode === "index" ? (
          <>
            <BlogCategoryNav counts={categoryCounts} />
            <nav aria-label="Формат материалов" className="mb-6 flex flex-wrap gap-2">
              {[
                { href: "/blog/", label: "Все материалы", active: !videoOnly },
                { href: "/blog/?format=video", label: "Видео", active: videoOnly },
              ].map(item => (
                <Link
                  key={item.href}
                  to={item.href}
                  aria-current={item.active ? "page" : undefined}
                  className={`rounded-full border px-4 py-2 text-sm font-medium ${item.active ? "border-[var(--public-ink)] bg-[var(--public-ink)] text-[var(--background)]" : "border-border text-[var(--public-ink)] hover:bg-secondary"}`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </>
        ) : null}
        {videoOnly && !currentPosts.length ? <p className="mb-8 text-[var(--public-subtle)]">В блоге пока нет видео.</p> : null}

        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" itemScope itemType="https://schema.org/ItemList">
          {currentPosts.map(post => (
            <BlogCard key={post.id} post={post} actionLabel={post.videoDuration ? "Смотреть видео" : t("blog.readMore")} />
          ))}
        </div>

        {mode === "index" && totalPages > 1 && (
          <Pagination aria-label={t("pagination.label")}>
            <PaginationContent className="w-full justify-between sm:hidden">
              <PaginationItem>
                <PaginationPrevious
                  showLabel
                  href={
                    currentPage > 1
                      ? pageHref(currentPage - 1)
                      : undefined
                  }
                  aria-disabled={currentPage === 1}
                  tabIndex={currentPage === 1 ? -1 : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    if (currentPage > 1) {
                      handlePageChange(currentPage - 1);
                    }
                  }}
                  className={
                    currentPage === 1
                      ? "pointer-events-none opacity-50"
                      : "cursor-pointer"
                  }
                />
              </PaginationItem>

              <PaginationItem>
                <span className="px-3 text-sm text-muted-foreground" aria-live="polite">
                  {t("pagination.pageOf", {
                    current: currentPage,
                    total: totalPages,
                  })}
                </span>
              </PaginationItem>

              <PaginationItem>
                <PaginationNext
                  showLabel
                  href={
                    currentPage < totalPages
                      ? pageHref(currentPage + 1)
                      : undefined
                  }
                  aria-disabled={currentPage === totalPages}
                  tabIndex={currentPage === totalPages ? -1 : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    if (currentPage < totalPages) {
                      handlePageChange(currentPage + 1);
                    }
                  }}
                  className={
                    currentPage === totalPages
                      ? "pointer-events-none opacity-50"
                      : "cursor-pointer"
                  }
                />
              </PaginationItem>
            </PaginationContent>

            <PaginationContent className="hidden sm:flex">
              <PaginationItem>
                <PaginationPrevious
                  href={
                    currentPage > 1
                      ? pageHref(currentPage - 1)
                      : undefined
                  }
                  aria-disabled={currentPage === 1}
                  tabIndex={currentPage === 1 ? -1 : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    if (currentPage > 1) {
                      handlePageChange(currentPage - 1);
                    }
                  }}
                  className={
                    currentPage === 1
                      ? "pointer-events-none opacity-50"
                      : "cursor-pointer"
                  }
                />
              </PaginationItem>

              {paginationItems.map((item) =>
                typeof item === "number" ? (
                  <PaginationItem key={item}>
                    <PaginationLink
                      href={pageHref(item)}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        e.preventDefault();
                        handlePageChange(item);
                      }}
                      isActive={currentPage === item}
                      aria-label={t("pagination.goToPage", { page: item })}
                      className="cursor-pointer"
                    >
                      {item}
                    </PaginationLink>
                  </PaginationItem>
                ) : (
                  <PaginationItem key={item}>
                    <PaginationEllipsis />
                  </PaginationItem>
                ),
              )}

              <PaginationItem>
                <PaginationNext
                  href={
                    currentPage < totalPages
                      ? pageHref(currentPage + 1)
                      : undefined
                  }
                  aria-disabled={currentPage === totalPages}
                  tabIndex={currentPage === totalPages ? -1 : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    if (currentPage < totalPages) {
                      handlePageChange(currentPage + 1);
                    }
                  }}
                  className={
                    currentPage === totalPages
                      ? "pointer-events-none opacity-50"
                      : "cursor-pointer"
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </Section>
  );
}
