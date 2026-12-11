import React from "react";
import { Link } from "react-router-dom";
import { Section, SectionHeading } from "../public/Section";
import { CtaLink } from "../public/CtaLink";
import { recentReviews, publishedReviews, type ClientReview } from "../../data/clientReviews";

const transparency = recentReviews.find(review => review.id === "transparency")!;
const website = publishedReviews.find(review => review.id === "website")!;
const feedback = recentReviews.find(review => review.id === "feedback")!;

function HomeReview({ review, paragraphs = review.paragraphs }: { review: ClientReview; paragraphs?: string[] }) {
  return <article className="flex min-w-0 flex-col rounded-3xl border border-[color:color-mix(in_srgb,var(--public-ink)_14%,transparent)] bg-[var(--public-surface)] p-6 sm:p-8">
    <h3 className="text-xl font-semibold leading-snug tracking-tight">{review.title}</h3>
    {review.project && <p className="mt-3 text-sm text-[var(--public-subtle)]">Проект: <Link to={review.project.href} className="font-semibold text-[var(--public-blue)] underline underline-offset-4">{review.project.name}</Link></p>}
    <blockquote className="my-5 space-y-4 text-base leading-7">
      {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
    </blockquote>
    <Link to={`/reviews/#${review.id}`} className="mt-auto inline-block self-start py-2 text-sm font-semibold text-[var(--public-blue)] underline underline-offset-4">Полный отзыв и скриншот</Link>
  </article>;
}

export function HomeReviews() {
  return <Section id="reviews" className="border-t border-border">
    <div className="flex flex-wrap items-end justify-between gap-6">
      <SectionHeading eyebrow="Опыт заказчиков" title="Клиенты о работе с командой" description="Как с нами общаются, ставят задачи и дорабатывают проекты. Благодарности и замечания из реальной переписки." />
      <CtaLink to="/reviews/" variant="secondary">Все отзывы</CtaLink>
    </div>
    <div className="mt-8 grid items-start gap-5 lg:grid-cols-2">
      <div className="grid gap-5">
        <HomeReview review={transparency} />
        <HomeReview review={website} />
      </div>
      <HomeReview review={feedback} paragraphs={feedback.paragraphs.slice(1, 3)} />
    </div>
  </Section>;
}
