'use client';

import React from 'react';

interface AdSlotProps {
  slotName: string;
  configuredAdUnit?: string;
  className?: string;
}

/**
 * Modular ad container prepared for future monetization.
 * Renders cleanly without loading external networks or fake ad IDs
 * until an actual ad unit is configured.
 */
export function AdSlot({ slotName, configuredAdUnit, className = '' }: AdSlotProps) {
  if (!configuredAdUnit) {
    return null;
  }

  return (
    <aside
      aria-label={`Espaço publicitário ${slotName}`}
      className={`mx-auto w-full max-w-5xl rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-center text-xs text-slate-500 dark:text-slate-400 ${className}`}
      data-ad-slot={slotName}
    >
      Publicidade · {configuredAdUnit}
    </aside>
  );
}
