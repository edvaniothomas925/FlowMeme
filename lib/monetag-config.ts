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
  frequencyMinutes: number;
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
  blockedRoutePrefixes: string[];
}

const BLOCKED_ROUTE_PREFIXES = ['/admin', '/offline', '/privacidade'];
const STUDIO_ROUTE_PREFIXES = ['/editor', '/video'];
const STUDIO_EXACT_ROUTES = ['/stickers'];

/**
 * Monetag settings are maintained in source code, not Vercel environment
 * variables. Only use zone IDs and script URLs supplied by Monetag.
 */
export const MONETAG_CONFIG: MonetagConfiguration = {
  globalEnabled: true,
  blockedRoutePrefixes: BLOCKED_ROUTE_PREFIXES,
  formats: {
    vignette: {
      enabled: true,
      zoneId: '12486124',
      scriptUrl: 'https://n6wxm.com/vignette.min.js',
      frequencyMinutes: 5,
      excludedPrefixes: [...BLOCKED_ROUTE_PREFIXES, ...STUDIO_ROUTE_PREFIXES, ...STUDIO_EXACT_ROUTES],
    },
    // Keep In-Page Push disabled until a separate official zone is supplied.
    inPagePush: {
      enabled: false,
      zoneId: '',
      scriptUrl: '',
      frequencyMinutes: 10,
      excludedPrefixes: [...BLOCKED_ROUTE_PREFIXES, ...STUDIO_ROUTE_PREFIXES],
    },
  },
  // No display-ad zone IDs have been supplied for these placements yet.
  // They remain disabled and render no empty placeholders.
  slots: {
    'home-feed': {
      position: 'home-feed',
      label: 'Publicidade',
      enabled: false,
      zoneId: '',
      minHeightPx: 100,
      maxWidthPx: 970,
      allowedPrefixes: ['/'],
    },
    'library-infeed': {
      position: 'library-infeed',
      label: 'Publicidade',
      enabled: false,
      zoneId: '',
      minHeightPx: 100,
      maxWidthPx: 970,
      allowedPrefixes: ['/biblioteca'],
    },
    'seo-page-mid': {
      position: 'seo-page-mid',
      label: 'Publicidade',
      enabled: false,
      zoneId: '',
      minHeightPx: 100,
      maxWidthPx: 970,
      allowedPrefixes: [
        '/memes',
        '/stickers/whatsapp',
        '/stickers/animados',
        '/criar-video-com-fotos',
        '/modelos',
      ],
    },
    'seo-page-bottom': {
      position: 'seo-page-bottom',
      label: 'Publicidade',
      enabled: false,
      zoneId: '',
      minHeightPx: 100,
      maxWidthPx: 970,
      allowedPrefixes: [
        '/memes',
        '/stickers/whatsapp',
        '/stickers/animados',
        '/criar-video-com-fotos',
        '/modelos',
      ],
    },
  },
};

function isValidZoneId(raw: string): boolean {
  return /^[0-9]{5,12}$/.test(raw.trim());
}

function isValidExternalScriptUrl(raw: string): boolean {
  try {
    return new URL(raw.trim()).protocol === 'https:';
  } catch {
    return false;
  }
}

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
  const normalized = pathname || '/';
  if (
    !config.globalEnabled ||
    config.blockedRoutePrefixes.some(
      (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
    ) ||
    STUDIO_ROUTE_PREFIXES.some(
      (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
    ) || STUDIO_EXACT_ROUTES.includes(normalized)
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

  return { ...slot, enabled: true, zoneId: effectiveZone };
}
