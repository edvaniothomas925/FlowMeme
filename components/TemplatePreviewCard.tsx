'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, Sparkles } from 'lucide-react';
import type { MemeTemplate } from '@/types/flowmeme';
import { renderPanelTemplateToDataUrl } from '@/lib/templates-data';

interface TemplatePreviewCardProps {
  template: MemeTemplate;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  actionHref?: string;
  actionLabel?: string;
}

export function TemplatePreviewCard({
  template,
  isFavorite = false,
  onToggleFavorite,
  actionHref,
  actionLabel = 'Usar modelo',
}: TemplatePreviewCardProps) {
  const [panelDataUrl, setPanelDataUrl] = useState<string>('');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (!template.imageUrl && template.panelLayout) {
      const raf = requestAnimationFrame(() => {
        setPanelDataUrl(renderPanelTemplateToDataUrl(template));
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [template]);

  const src = template.imageUrl || panelDataUrl;
  const targetUrl = actionHref || `/editor?template=${encodeURIComponent(template.id)}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors hover:border-orange-500/50">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        {src && !imgError ? (
          <img
            src={src}
            alt={template.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-slate-500 dark:text-slate-400">
            <Sparkles className="h-6 w-6 text-orange-500" />
            <span className="text-xs font-medium">{template.title}</span>
          </div>
        )}

        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleFavorite(template.id);
            }}
            aria-label={
              isFavorite
                ? `Remover ${template.title} dos favoritos`
                : `Adicionar ${template.title} aos favoritos`
            }
            className={`absolute right-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
              isFavorite
                ? 'border-rose-500/40 bg-rose-600 text-white'
                : 'border-white/30 bg-slate-950/60 text-white hover:bg-slate-950/80'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{template.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {template.width}×{template.height}
            </span>
          </div>
          <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white line-clamp-1">
            {template.title}
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
            {template.description}
          </p>
        </div>

        <Link
          href={targetUrl}
          className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-slate-900 dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-600 transition-colors min-h-[40px]"
        >
          {actionLabel}
        </Link>
      </div>
    </article>
  );
}
