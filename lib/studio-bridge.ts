/**
 * Cross-studio local handoff keys via sessionStorage.
 * Keeps all exported images, stickers, and intermediate compositions strictly
 * inside the user's browser without server uploads.
 */

export const STUDIO_BRIDGE_KEYS = {
  PENDING_STICKER_IMAGE: 'flowmeme-pending-sticker',
  PENDING_MEME_IMAGE: 'flowmeme-pending-meme-image',
  PENDING_VIDEO_IMAGE: 'flowmeme-pending-video-image',
} as const;

export function stageImageForSticker(dataUrl: string): boolean {
  if (typeof window === 'undefined' || !dataUrl) return false;
  try {
    sessionStorage.setItem(STUDIO_BRIDGE_KEYS.PENDING_STICKER_IMAGE, dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function consumePendingStickerImage(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = sessionStorage.getItem(STUDIO_BRIDGE_KEYS.PENDING_STICKER_IMAGE);
    if (val) sessionStorage.removeItem(STUDIO_BRIDGE_KEYS.PENDING_STICKER_IMAGE);
    return val;
  } catch {
    return null;
  }
}

export function stageImageForMeme(dataUrl: string): boolean {
  if (typeof window === 'undefined' || !dataUrl) return false;
  try {
    sessionStorage.setItem(STUDIO_BRIDGE_KEYS.PENDING_MEME_IMAGE, dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function consumePendingMemeImage(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = sessionStorage.getItem(STUDIO_BRIDGE_KEYS.PENDING_MEME_IMAGE);
    if (val) sessionStorage.removeItem(STUDIO_BRIDGE_KEYS.PENDING_MEME_IMAGE);
    return val;
  } catch {
    return null;
  }
}

export function stageImageForVideo(dataUrl: string): boolean {
  if (typeof window === 'undefined' || !dataUrl) return false;
  try {
    sessionStorage.setItem(STUDIO_BRIDGE_KEYS.PENDING_VIDEO_IMAGE, dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function consumePendingVideoImage(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = sessionStorage.getItem(STUDIO_BRIDGE_KEYS.PENDING_VIDEO_IMAGE);
    if (val) sessionStorage.removeItem(STUDIO_BRIDGE_KEYS.PENDING_VIDEO_IMAGE);
    return val;
  } catch {
    return null;
  }
}
