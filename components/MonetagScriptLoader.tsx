'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  isRouteAllowedForFormat,
  MONETAG_CONFIG,
  type MonetagFormatConfig,
} from '@/lib/monetag-config';

function ensureScriptInjected(formatKey: string, cfg: MonetagFormatConfig) {
  if (typeof document === 'undefined') return;
  if (!cfg.enabled || !cfg.zoneId || !cfg.scriptUrl) return;

  const existing = document.querySelector(
    `script[data-monetag-zone="${cfg.zoneId}"]`
  );
  if (existing) return;

  const script = document.createElement('script');
  script.src = cfg.scriptUrl;
  script.async = true;
  script.dataset.zone = cfg.zoneId;
  script.dataset.monetagZone = cfg.zoneId;
  script.dataset.monetagFormat = formatKey;
  document.head.appendChild(script);
}

/**
 * Loads official Monetag scripts strictly according to centralized policy:
 * - Never injects scripts if globalEnabled is false or zoneId/scriptUrl is missing.
 * - Never runs on blocked or editing studio routes.
 * - Prevents duplicate script injection across Next.js App Router navigations.
 */
export function MonetagScriptLoader() {
  const pathname = usePathname() || '/';

  useEffect(() => {
    if (!MONETAG_CONFIG.globalEnabled) return;

    const vignette = MONETAG_CONFIG.formats.vignette;
    if (isRouteAllowedForFormat(pathname, vignette)) {
      ensureScriptInjected('vignette', vignette);
    }

    const inPagePush = MONETAG_CONFIG.formats.inPagePush;
    if (isRouteAllowedForFormat(pathname, inPagePush)) {
      ensureScriptInjected('inPagePush', inPagePush);
    }
  }, [pathname]);

  return null;
}
