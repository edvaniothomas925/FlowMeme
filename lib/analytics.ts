import type { LocalAnalyticsSummary } from '../types/flowmeme';

export type StudioEventName =
  | 'page_view'
  | 'meme_export'
  | 'sticker_export'
  | 'video_export'
  | 'share_click'
  | 'studio_transition'
  | 'template_used';

export interface StudioAnalyticsPayload {
  event: StudioEventName;
  route: string;
  tool?: 'meme' | 'sticker' | 'video' | 'library';
  format?: string;
  templateId?: string;
  timestamp: number;
}

const STORAGE_KEY = 'flowmeme-analytics-summary-v1';

const DEFAULT_SUMMARY: LocalAnalyticsSummary = {
  memeExports: 0,
  stickerExports: 0,
  videoExports: 0,
  shares: 0,
  studioTransitions: 0,
  lastUpdatedAt: 0,
};

export function getLocalAnalyticsSummary(): LocalAnalyticsSummary {
  if (typeof window === 'undefined') return { ...DEFAULT_SUMMARY };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SUMMARY };
    const parsed = JSON.parse(raw) as Partial<LocalAnalyticsSummary>;
    return {
      memeExports: Number(parsed.memeExports) || 0,
      stickerExports: Number(parsed.stickerExports) || 0,
      videoExports: Number(parsed.videoExports) || 0,
      shares: Number(parsed.shares) || 0,
      studioTransitions: Number(parsed.studioTransitions) || 0,
      lastUpdatedAt: Number(parsed.lastUpdatedAt) || 0,
    };
  } catch {
    return { ...DEFAULT_SUMMARY };
  }
}

export function clearLocalAnalyticsSummary(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Records privacy-safe product telemetry locally (and optionally dispatches
 * non-PII event metadata to an explicitly configured analytics endpoint).
 * Never transmits user images, audio, videos, or personal identifiers.
 * Ad impressions and CPM remain reported strictly by Monetag.
 */
export function trackStudioEvent(
  payload: Omit<StudioAnalyticsPayload, 'timestamp'>
): void {
  if (typeof window === 'undefined') return;

  const eventRecord: StudioAnalyticsPayload = {
    ...payload,
    timestamp: Date.now(),
  };

  try {
    const current = getLocalAnalyticsSummary();
    if (payload.event === 'meme_export') current.memeExports += 1;
    else if (payload.event === 'sticker_export') current.stickerExports += 1;
    else if (payload.event === 'video_export') current.videoExports += 1;
    else if (payload.event === 'share_click') current.shares += 1;
    else if (payload.event === 'studio_transition') current.studioTransitions += 1;
    current.lastUpdatedAt = eventRecord.timestamp;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore private browsing quota issues
  }

  const endpoint = (process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT || '').trim();
  if (endpoint && endpoint.startsWith('https://') && navigator.sendBeacon) {
    try {
      const body = JSON.stringify({
        event: eventRecord.event,
        route: eventRecord.route,
        tool: eventRecord.tool,
        format: eventRecord.format,
        templateId: eventRecord.templateId,
      });
      navigator.sendBeacon(
        endpoint,
        new Blob([body], { type: 'application/json' })
      );
    } catch {
      // non-blocking
    }
  }
}
