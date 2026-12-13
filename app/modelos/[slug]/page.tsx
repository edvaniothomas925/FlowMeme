import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Film, Sparkles } from 'lucide-react';
import {
  getTemplateByIdOrSlug,
  MEME_TEMPLATES,
} from '@/lib/templates-data';
import {
  getRelatedTemplatesForModel,
  getTemplateSeoMetadata,
} from '@/lib/seo-data';
import { TemplatePreviewCard } from '@/components/TemplatePreviewCard';
import { AdSlot } from '@/components/AdSlot';

interface ModelPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return MEME_TEMPLATES.map((tpl) => ({
    slug: tpl.slug,
  }));
}

export async function generateMetadata({
  params,
}: ModelPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tpl = getTemplateByIdOrSlug(slug);
  if (!tpl) {
    return {
      title: 'Modelo não encontrado | FlowMeme',
    };
  }
  const meta = getTemplateSeoMetadata(tpl);
  return {
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    alternates: {
      canonical: meta.canonicalPath,
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      type: 'article',
      images: [meta.ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
      images: [meta.ogImage],
    },
  };
}

export default async function ModeloDetailPage({ params }: ModelPageProps) {
  const { slug } = await params;
  const tpl = getTemplateByIdOrSlug(slug);
  if (!tpl) notFound();

  const related = getRelatedTemplatesForModel(tpl);
  const sampleTexts = tpl.defaultLayers
    .filter((l) => l.type === 'text')
    .map((l) => l.text);

  return (
    <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10">
      <div>
        <Link
          href="/biblioteca"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-orange-600 dark:text-slate-400 dark:hover:text-orange-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Voltar à Biblioteca de Modelos</span>
        </Link>
      </div>

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        <div className="lg:col-span-5">
          <TemplatePreviewCard template={tpl} />
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-orange-600 dark:text-orange-400">
            <Sparkles className="h-4 w-4" />
            <span>Modelo · {tpl.category}</span>
            <span className="text-slate-400">•</span>
            <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
              {tpl.width}×{tpl.height}px
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight">
            {tpl.title}
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {tpl.description}
          </p>

          {sampleTexts.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Legenda sugerida neste modelo
              </p>
              <ul className="space-y-1 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">
                {sampleTexts.map((txt, idx) => (
                  <li key={`${idx}-${txt}`}>“{txt}”</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href={`/editor?template=${tpl.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700 transition-colors min-h-[44px]"
            >
              <span>Editar este Modelo</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href={`/video?template=${tpl.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-orange-500 transition-colors min-h-[44px]"
            >
              <Film className="h-4 w-4 text-orange-500" />
              <span>Criar Vídeo com este Modelo</span>
            </Link>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related-models-heading" className="space-y-4">
          <h2
            id="related-models-heading"
            className="font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            Outros modelos populares para explorar
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((rel) => (
              <TemplatePreviewCard key={rel.id} template={rel} showModelPageLink />
            ))}
          </div>
        </section>
      )}

      <AdSlot position="seo-page-bottom" />
    </article>
  );
}
