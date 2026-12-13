import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { TemplateCategory } from '@/types/flowmeme';
import { getActiveSponsorships } from '@/lib/sponsorship-config';

interface SponsoredCollectionBannerProps {
  category?: TemplateCategory;
}

/**
 * Renders verified direct brand/collection sponsorship campaigns when active.
 * Returns null cleanly when no commercial campaign is active.
 */
export function SponsoredCollectionBanner({
  category,
}: SponsoredCollectionBannerProps) {
  const campaigns = getActiveSponsorships(category);
  if (campaigns.length === 0) return null;

  const campaign = campaigns[0];

  return (
    <aside
      aria-label={`Campanha patrocinada por ${campaign.sponsorName}`}
      className="rounded-2xl border border-orange-500/30 bg-orange-50/70 dark:bg-orange-950/20 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
    >
      <div>
        <p className="text-xs font-semibold text-orange-700 dark:text-orange-400">
          Campanha em Destaque · {campaign.sponsorName}
        </p>
        <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
          {campaign.title}
        </h3>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
          {campaign.description}
        </p>
      </div>
      <a
        href={campaign.ctaUrl}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-700 shrink-0 min-h-[40px]"
      >
        <span>{campaign.ctaLabel}</span>
        <ArrowUpRight className="h-4 w-4" />
      </a>
    </aside>
  );
}
