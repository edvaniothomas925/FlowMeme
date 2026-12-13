'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import {
  resolveAdSlotPolicy,
  type AdSlotPosition,
} from '@/lib/monetag-config';

interface AdSlotProps {
  position: AdSlotPosition;
  overrideZoneId?: string;
  className?: string;
}

/**
 * Reusable AdSlot connected to centralized Monetag configuration.
 * - Returns null (zero empty boxes) when ads are disabled or route is excluded.
 * - Reserves explicit minimum height when active to prevent Cumulative Layout Shift (CLS).
 */
export function AdSlot({
  position,
  overrideZoneId,
  className = '',
}: AdSlotProps) {
  const pathname = usePathname() || '/';
  const policy = resolveAdSlotPolicy(position, pathname, overrideZoneId);

  if (!policy) {
    return null;
  }

  return (
    <aside
      aria-label={`Espaço publicitário ${policy.position}`}
      data-ad-slot={policy.position}
      data-monetag-zone={policy.zoneId}
      style={{
        minHeight: `${policy.minHeightPx}px`,
        maxWidth: `${policy.maxWidthPx}px`,
      }}
      className={`mx-auto flex w-full items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-center text-xs text-slate-500 dark:text-slate-400 ${className}`}
    >
      <div
        id={`monetag-slot-${policy.position}-${policy.zoneId}`}
        className="w-full"
      >
        <span className="sr-only">{policy.label}</span>
      </div>
    </aside>
  );
}
