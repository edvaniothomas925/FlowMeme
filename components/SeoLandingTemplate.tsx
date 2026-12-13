import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, HelpCircle, Sparkles } from 'lucide-react';
import type { SeoLandingPageDef } from '@/lib/seo-data';
import { MEME_TEMPLATES } from '@/lib/templates-data';
import { TemplatePreviewCard } from '@/components/TemplatePreviewCard';
import { AdSlot } from '@/components/AdSlot';

interface SeoLandingTemplateProps {
  page: SeoLandingPageDef;
}

export function SeoLandingTemplate({ page }: SeoLandingTemplateProps) {
  const matchingTemplates = MEME_TEMPLATES.filter((tpl) =>
    page.filterCategories.includes(tpl.category)
  ).slice(0, 6);

  const faqJsonLd =
    page.faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: page.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer,
            },
          })),
        }
      : null;

  return (
    <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10">
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}

      {/* Editorial Hero */}
      <header className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-orange-600 dark:text-orange-400">
          <Sparkles className="h-4 w-4" />
          <span>Guia & Colecção FlowMeme</span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
          {page.h1}
        </h1>

        <p className="max-w-3xl text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          {page.intro}
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href={page.primaryCtaHref}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700 transition-colors min-h-[44px]"
          >
            <span>{page.primaryCtaLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href={page.secondaryCtaHref}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-orange-500 transition-colors min-h-[44px]"
          >
            <span>{page.secondaryCtaLabel}</span>
          </Link>
        </div>
      </header>

      {/* Live Templates Showcase */}
      {matchingTemplates.length > 0 && (
        <section aria-labelledby="seo-templates-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2
                id="seo-templates-heading"
                className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
              >
                Modelos prontos para personalizar
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Escolhe um modelo abaixo para abrir directamente no editor ou ver a ficha completa.
              </p>
            </div>
            <Link
              href="/biblioteca"
              className="text-xs sm:text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline shrink-0"
            >
              Ver todos os modelos →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {matchingTemplates.map((tpl) => (
              <TemplatePreviewCard key={tpl.id} template={tpl} showModelPageLink />
            ))}
          </div>
        </section>
      )}

      {/* Mid-page Monetag slot (renders null when ads disabled/unconfigured) */}
      <AdSlot position="seo-page-mid" />

      {/* Practical Tips */}
      <section
        aria-labelledby="seo-tips-heading"
        className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-orange-600 dark:text-orange-400" />
          <h2
            id="seo-tips-heading"
            className="font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            Boas práticas para partilhar melhor
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {page.tips.map((tip) => (
            <div
              key={tip.title}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-1.5"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {tip.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {tip.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      {page.faqs.length > 0 && (
        <section aria-labelledby="seo-faq-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            <h2
              id="seo-faq-heading"
              className="font-display text-xl font-bold text-slate-900 dark:text-white"
            >
              Perguntas frequentes
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {page.faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {faq.question}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related Internal Links */}
      <nav
        aria-label="Outras colecções relacionadas"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-5 space-y-3"
      >
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Explorar também no FlowMeme
        </h2>
        <div className="flex flex-wrap gap-2.5">
          {page.relatedLinks.map((lnk) => (
            <Link
              key={lnk.href}
              href={lnk.href}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-orange-500 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
            >
              <span>{lnk.label}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ))}
        </div>
      </nav>

      {/* Bottom Monetag slot (renders null when ads disabled/unconfigured) */}
      <AdSlot position="seo-page-bottom" />
    </article>
  );
}
