export type MonetagFormatKey = 'vignette' | 'inPagePush';

export type AdSlotPosition =
  | 'home-feed'
  | 'library-infeed'
  | 'seo-page-mid'
  | 'seo-page-bottom';

export interface MonetagFormatConfig {
  enabled: boolean;
  zoneId: string;
  scriptUrl: string;
  /** Minimum interval in minutes between impressions where supported by network rules */
  frequencyMinutes: number;
  /** Routes where this format must never run (editors, admin, offline, privacy) */
  excludedPrefixes: string[];
}

export interface MonetagSlotConfig {
  position: AdSlotPosition;
  label: string;
  enabled: boolean;
  zoneId: string;
  minHeightPx: number;
  maxWidthPx: number;
  allowedPrefixes: string[];
}

export interface MonetagConfiguration {
  globalEnabled: boolean;
  formats: Record<MonetagFormatKey, MonetagFormatConfig>;
  slots: Record<AdSlotPosition, MonetagSlotConfig>;
  /** Routes that must never load external ad scripts */
  blockedRoutePrefixes: string[];
}

function isValidExternalScriptUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidZoneId(raw: string): boolean {
  const trimmed = raw.trim();
  return /^[0-9]{5,12}$/.test(trimmed);
}

/**
 * Builds the centralized Monetag configuration from environment variables.
 * Never fabricates zone IDs or script URLs. Ads remain completely inactive
 * unless explicitly enabled AND configured with real FlowMeme zone credentials.
 */
export function buildMonetagConfig(
  env: Record<string, string | undefined> = typeof process !== 'undefined'
    ? process.env
    : {}
): MonetagConfiguration {
  const globalEnabled = env.NEXT_PUBLIC_MONETAG_ENABLED === 'true';

  const vignetteZone = (env.NEXT_PUBLIC_MONETAG_VIGNETTE_ZONE_ID || '').trim();
  const vignetteScript = (env.NEXT_PUBLIC_MONETAG_VIGNETTE_SCRIPT_URL || '').trim();

  const inPagePushEnabled = env.NEXT_PUBLIC_MONETAG_INPAGE_PUSH_ENABLED === 'true';
  const inPagePushZone = (env.NEXT_PUBLIC_MONETAG_INPAGE_PUSH_ZONE_ID || '').trim();
  const inPagePushScript = (env.NEXT_PUBLIC_MONETAG_INPAGE_PUSH_SCRIPT_URL || '').trim();

  const homeZone = (env.NEXT_PUBLIC_MONETAG_HOME_ZONE_ID || '').trim();
  const libraryZone = (env.NEXT_PUBLIC_MONETAG_LIBRARY_ZONE_ID || '').trim();
  const seoZone = (env.NEXT_PUBLIC_MONETAG_SEO_ZONE_ID || '').trim();

  const blockedRoutePrefixes = ['/admin', '/offline', '/privacidade'];
  const studioEditingPrefixes = ['/editor', '/stickers', '/video'];

  return {
    globalEnabled,
    blockedRoutePrefixes,
    formats: {
      // Priority 1: Vignette (only loads when official FlowMeme zoneId + HTTPS scriptUrl are configured)
      vignette: {
        enabled:
          globalEnabled &&
          isValidZoneId(vignetteZone) &&
          isValidExternalScriptUrl(vignetteScript),
        zoneId: vignetteZone,
        scriptUrl: vignetteScript,
        frequencyMinutes: 5,
        excludedPrefixes: [...blockedRoutePrefixes, ...studioEditingPrefixes],
      },
      // Priority 2: In-Page Push (disabled initially; distinct from OS push notifications)
      inPagePush: {
        enabled:
          globalEnabled &&
          inPagePushEnabled &&
          isValidZoneId(inPagePushZone) &&
          isValidExternalScriptUrl(inPagePushScript),
        zoneId: inPagePushZone,
        scriptUrl: inPagePushScript,
        frequencyMinutes: 10,
        excludedPrefixes: [...blockedRoutePrefixes, ...studioEditingPrefixes],
      },
    },
    slots: {
      'home-feed': {
        position: 'home-feed',
        label: 'Publicidade',
        enabled: globalEnabled && isValidZoneId(homeZone),
        zoneId: homeZone,
        minHeightPx: 100,
        maxWidthPx: 970,
        allowedPrefixes: ['/'],
      },
      'library-infeed': {
        position: 'library-infeed',
        label: 'Publicidade',
        enabled: globalEnabled && isValidZoneId(libraryZone),
        zoneId: libraryZone,
        minHeightPx: 100,
        maxWidthPx: 970,
        allowedPrefixes: ['/biblioteca'],
      },
      'seo-page-mid': {
        position: 'seo-page-mid',
        label: 'Publicidade',
        enabled: globalEnabled && isValidZoneId(seoZone),
        zoneId: seoZone,
        minHeightPx: 100,
        maxWidthPx: 970,
        allowedPrefixes: ['/memes', '/stickers/whatsapp', '/stickers/animados', '/criar-video-com-fotos', '/modelos'],
      },
      'seo-page-bottom': {
        position: 'seo-page-bottom',
        label: 'Publicidade',
        enabled: globalEnabled && isValidZoneId(seoZone),
        zoneId: seoZone,
        minHeightPx: 100,
        maxWidthPx: 970,
        allowedPrefixes: ['/memes', '/stickers/whatsapp', '/stickers/animados', '/criar-video-com-fotos', '/modelos'],
      },
    },
  };
}

export const MONETAG_CONFIG = buildMonetagConfig();

export function isRouteAllowedForFormat(
  pathname: string,
  format: MonetagFormatConfig,
  config: MonetagConfiguration = MONETAG_CONFIG
): boolean {
  if (!config.globalEnabled || !format.enabled) return false;
  if (!isValidZoneId(format.zoneId) || !isValidExternalScriptUrl(format.scriptUrl)) {
    return false;
  }
  const normalized = pathname || '/';
  return !format.excludedPrefixes.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

export function resolveAdSlotPolicy(
  position: AdSlotPosition,
  pathname: string,
  overrideZoneId?: string,
  config: MonetagConfiguration = MONETAG_CONFIG
): MonetagSlotConfig | null {
  if (!config.globalEnabled) return null;
  const normalized = pathname || '/';
  if (
    config.blockedRoutePrefixes.some(
      (p) => normalized === p || normalized.startsWith(`${p}/`)
    )
  ) {
    return null;
  }

  const slot = config.slots[position];
  if (!slot) return null;

  const effectiveZone = (overrideZoneId || slot.zoneId).trim();
  if (!isValidZoneId(effectiveZone)) return null;
  if (!overrideZoneId && !slot.enabled) return null;

  const allowed = slot.allowedPrefixes.some((prefix) =>
    prefix === '/'
      ? normalized === '/'
      : normalized === prefix || normalized.startsWith(`${prefix}/`)
  );

  if (!allowed) return null;

  return {
    ...slot,
    enabled: true,
    zoneId: effectiveZone,
  };
}
