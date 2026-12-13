'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  isRouteAllowedForFormat,
  MONETAG_CONFIG,
  type MonetagFormatConfig,
} from '@/lib/monetag-config';

function ensureScriptInjected(formatKey: string, cfg: MonetagFormatConfig) {
  if (typeof document === 'undefined' || !cfg.enabled) return;
  if (!cfg.zoneId || !cfg.scriptUrl) return;

  // Prevent duplicate loading during React Strict Mode and App Router navigation.
  const existing = document.querySelector(
    `script[data-monetag-zone="${cfg.zoneId}"], script[data-zone="${cfg.zoneId}"]`
  );
  if (existing) return;

  const script = document.createElement('script');
  script.dataset.zone = cfg.zoneId;
  script.dataset.monetagZone = cfg.zoneId;
  script.dataset.monetagFormat = formatKey;
  script.src = cfg.scriptUrl;
  script.async = true;

  // Match Monetag's supplied integration pattern: append to body when available,
  // otherwise to the document element. The verification meta tag stays in <head>.
  (document.body || document.documentElement).appendChild(script);
}

/**
 * Loads Monetag scripts only on permitted content routes. Studio and sensitive
 * routes are excluded by the centralized source-code configuration.
 */
export function MonetagScriptLoader() {
  const pathname = usePathname() || '/';

  useEffect(() => {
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
