import React, { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Expand, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Section, SectionHeading } from "../components/public/Section";
import { CtaLink } from "../components/public/CtaLink";
import { publishedReviews, recentReviews, type ClientReview, type ReviewImage } from "../data/clientReviews";

function Screenshot({ image, title }: { image: ReviewImage; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <a href={image.src} target="_blank" rel="noopener noreferrer"
          aria-label={`Увеличить скриншот: ${title}`}
          onClick={event => { event.preventDefault(); setOpen(true); }}
          className="group relative block rounded-2xl border border-[color:color-mix(in_srgb,var(--public-ink)_12%,transparent)] bg-[var(--public-surface)] p-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--public-blue)]">
          <img src={image.src} width={image.width} height={image.height} alt={image.alt}
            loading="lazy" decoding="async" className="mx-auto h-auto max-h-72 max-w-full rounded-lg object-contain" />
          <span className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold text-[var(--public-blue)]">
            <Expand size={16} aria-hidden="true" /> Увеличить скриншот
          </span>
        </a>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/75" />
        <Dialog.Content
          onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); setOpen(false); } }}
          className="fixed left-1/2 top-1/2 z-[71] max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-[var(--public-surface)] p-5 text-[var(--public-ink)] shadow-2xl sm:p-8">
          <Dialog.Title className="pr-12 text-lg font-semibold">{title}</Dialog.Title>
          <Dialog.Description className="mt-2 pr-8 text-sm leading-6 text-[var(--public-subtle)]">
            Скриншот сообщения. Текст также приведён на странице.
          </Dialog.Description>
          <img src={image.src} width={image.width} height={image.height} alt={image.alt}
            className="mx-auto mt-6 h-auto max-w-full rounded-lg" />
          <Dialog.Close className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full border border-current/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-blue)]" aria-label="Закрыть скриншот">
            <X size={20} aria-hidden="true" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ReviewCard({ review }: { review: ClientReview }) {
  return (
    <article id={review.id} aria-labelledby={`${review.id}-title`}
      className="flex h-full min-w-0 flex-col rounded-3xl border border-[color:color-mix(in_srgb,var(--public-ink)_14%,transparent)] bg-[var(--public-surface)] p-6 sm:p-8">
      <h3 id={`${review.id}-title`} className="text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{review.title}</h3>
      {review.project && <p className="mt-3 text-sm text-[var(--public-subtle)]">Проект: <Link to={review.project.href} className="font-semibold text-[var(--public-blue)] underline underline-offset-4">{review.project.name}</Link></p>}
      <blockquote className="my-6 space-y-4 text-base leading-7">
        {review.paragraphs.map((text, index) => <p key={index}>{text}</p>)}
      </blockquote>
      <div className="mt-auto space-y-3">
        {review.images.map(image => <Screenshot key={image.src} image={image} title={review.title} />)}
        {review.serviceLink && <Link to={review.serviceLink.href} className="inline-block py-2 text-sm font-semibold text-[var(--public-blue)] underline underline-offset-4">{review.serviceLink.label}</Link>}
      </div>
    </article>
  );
}

export function ReviewsPage() {
  return (
    <>
      <Section className="pb-6 lg:pb-10">
        <nav aria-label="Хлебные крошки" className="mb-8 flex flex-wrap gap-2 text-sm text-[var(--public-subtle)]">
          <Link to="/" className="underline underline-offset-4">Главная</Link>
          <span aria-hidden="true">/</span><span aria-current="page">Отзывы</span>
        </nav>
        <SectionHeading level={1} eyebrow="Опыт заказчиков" title="Отзывы о работе KorDevTeam"
          description="О качестве разработки, общении с командой и работе над задачами — словами тех, кто с нами работал." />
        <p className="mt-6 max-w-3xl text-base leading-7 text-[var(--public-subtle)]">
          Рядом с текстами — скриншоты сообщений. Сохраняем и благодарности, и замечания: о сроках, понятности объяснений и доработках.
        </p>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-[var(--public-blue)]">
          <a href="#messages" className="underline underline-offset-4">Из переписки</a>
          <a href="#published" className="underline underline-offset-4">Опубликованная подборка</a>
          <Link to="/cases/" className="underline underline-offset-4">Кейсы команды</Link>
        </div>
      </Section>
      <Section id="messages" className="pt-8 lg:pt-10">
        <SectionHeading title="Из переписки с заказчиками" />
        <p className="mt-4 max-w-3xl text-sm leading-6 text-[var(--public-subtle)]">
          Рядом с отзывами указаны проекты и ссылки на выполненную работу. Имена авторов и даты сообщений на исходных скриншотах не указаны. Орфографию и смысл сообщений сохраняем. В одном скриншоте выделены два фрагмента отзыва без служебной переписки.
        </p>
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          {recentReviews.map(review => <ReviewCard key={review.id} review={review} />)}
        </div>
      </Section>
      <Section id="published" className="pt-0 lg:pt-0">
        <SectionHeading title="Из опубликованной подборки" />
        <p className="mt-4 max-w-3xl text-base leading-7 text-[var(--public-subtle)]">
          Эти сообщения Геннадий Коротков опубликовал в своём Telegram-канале <a href="https://t.me/korotkovsStudio/189" target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--public-blue)] underline underline-offset-4">29 декабря 2024 года</a>. Это дата публикации подборки, а не дата каждого отзыва. Имена авторов в ней не указаны; исходные изображения небольшие, поэтому тексты приведены отдельно.
        </p>
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          {publishedReviews.map(review => <ReviewCard key={review.id} review={review} />)}
        </div>
      </Section>
      <Section className="pt-0 lg:pt-0">
        <div className="rounded-3xl bg-[var(--public-ink)] p-8 text-[var(--public-surface)] sm:p-12">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Обсудим вашу задачу</h2>
          <p className="mt-4 max-w-xl text-base leading-7">Расскажите, что нужно разработать или улучшить. Разберём процесс, предложим состав работ и подготовим оценку.</p>
          <div className="mt-7 flex flex-wrap items-center gap-6">
            <CtaLink to="/#contact">Обсудить проект</CtaLink>
            <Link to="/services/" className="text-sm font-semibold underline underline-offset-4">Посмотреть услуги</Link>
          </div>
        </div>
      </Section>
    </>
  );
}
