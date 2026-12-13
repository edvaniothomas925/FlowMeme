import type { AspectPreset, MemeLayer } from '../types/flowmeme';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/wave',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/aac',
]);

export const ALLOWED_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
]);

export const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25MB
export const MAX_MEDIA_BYTES = 80 * 1024 * 1024; // 80MB

export interface ValidationResult {
  ok: boolean;
  error?: string;
}

export function validateImageFile(file: { type: string; size: number; name?: string }): ValidationResult {
  if (!file) {
    return { ok: false, error: 'Nenhum ficheiro seleccionado.' };
  }
  const normalizedType = file.type.toLowerCase();
  if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedType)) {
    return {
      ok: false,
      error: 'Formato não suportado. Use PNG, JPG, WebP ou GIF.',
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: 'O ficheiro está vazio ou corrompido.' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'A imagem excede o limite de 25 MB.',
    };
  }
  return { ok: true };
}

export function validateAudioOrVideoFile(
  file: { type: string; size: number },
  kind: 'audio' | 'video'
): ValidationResult {
  if (!file) {
    return { ok: false, error: 'Nenhum ficheiro seleccionado.' };
  }
  const normalizedType = file.type.toLowerCase();
  const allowed = kind === 'audio' ? ALLOWED_AUDIO_MIME_TYPES : ALLOWED_VIDEO_MIME_TYPES;
  if (!allowed.has(normalizedType)) {
    return {
      ok: false,
      error:
        kind === 'audio'
          ? 'Áudio não suportado. Use MP3, WAV, OGG, M4A ou WebM.'
          : 'Vídeo não suportado. Use MP4, WebM ou OGG.',
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: 'O ficheiro está vazio.' };
  }
  if (file.size > MAX_MEDIA_BYTES) {
    return {
      ok: false,
      error: 'O ficheiro excede o limite de 80 MB.',
    };
  }
  return { ok: true };
}

export function validateRemoteImageUrl(rawUrl: string): ValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Insira um endereço URL válido.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        ok: false,
        error: 'Apenas endereços http:// ou https:// são permitidos.',
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Endereço URL inválido.' };
  }
}

export function computeCanvasDimensions(
  preset: AspectPreset,
  sourceWidth = 1080,
  sourceHeight = 1080
): { width: number; height: number } {
  const maxDim = 1280;
  switch (preset) {
    case '1:1':
      return { width: 1080, height: 1080 };
    case '4:5':
      return { width: 1080, height: 1350 };
    case '16:9':
      return { width: 1280, height: 720 };
    case '9:16':
      return { width: 720, height: 1280 };
    case 'original':
    default: {
      if (sourceWidth <= 0 || sourceHeight <= 0) return { width: 1080, height: 1080 };
      const scale = Math.min(1, maxDim / Math.max(sourceWidth, sourceHeight));
      return {
        width: Math.max(256, Math.round(sourceWidth * scale)),
        height: Math.max(256, Math.round(sourceHeight * scale)),
      };
    }
  }
}

export function hitTestLayers(
  layers: MemeLayer[],
  px: number,
  py: number
): MemeLayer | null {
  // Iterate from top-most layer down to bottom
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i];
    if (!layer.visible) continue;

    const dx = px - layer.x;
    const dy = py - layer.y;
    const rad = (-layer.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    // Transform pointer into layer's local unrotated space
    const localX = dx * cos - dy * sin;
    const localY = dx * sin + dy * cos;

    const halfW = Math.max(24, layer.width / 2);
    const halfH = Math.max(20, layer.height / 2);

    if (
      localX >= -halfW &&
      localX <= halfW &&
      localY >= -halfH &&
      localY <= halfH
    ) {
      return layer;
    }
  }
  return null;
}

export function wrapCanvasText(
  measureTextWidth: (text: string) => number,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (measureTextWidth(candidate) <= maxWidth || !currentLine) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines.length > 0 ? lines : [''];
}

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function createHistory<T>(initial: T): HistoryState<T> {
  return { past: [], present: initial, future: [] };
}

export function pushHistory<T>(
  state: HistoryState<T>,
  next: T,
  maxPast = 40
): HistoryState<T> {
  const nextPast = [...state.past, state.present].slice(-maxPast);
  return {
    past: nextPast,
    present: next,
    future: [],
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  return {
    past: [...state.past, state.present],
    present: next,
    future: state.future.slice(1),
  };
}

export interface StickerValidationReport {
  validDimensions: boolean;
  validDuration: boolean;
  validFileSize: boolean;
  warnings: string[];
}

export function validateStickerCompliance(params: {
  width: number;
  height: number;
  animated: boolean;
  durationMs?: number;
  sizeBytes?: number;
}): StickerValidationReport {
  const warnings: string[] = [];
  const validDimensions = params.width === 512 && params.height === 512;
  if (!validDimensions) {
    warnings.push(
      `Dimensão actual ${params.width}×${params.height}px. O padrão recomendado para stickers é 512×512px.`
    );
  }

  let validDuration = true;
  if (params.animated && typeof params.durationMs === 'number') {
    if (params.durationMs < 300 || params.durationMs > 10000) {
      validDuration = false;
      warnings.push(
        `Duração de ${(params.durationMs / 1000).toFixed(1)}s fora do intervalo recomendado (0.3s – 10s).`
      );
    }
  }

  let validFileSize = true;
  if (typeof params.sizeBytes === 'number') {
    const limit = params.animated ? 500 * 1024 : 100 * 1024;
    if (params.sizeBytes > limit) {
      validFileSize = false;
      warnings.push(
        `Tamanho (${Math.round(params.sizeBytes / 1024)} KB) acima do limite recomendado (${Math.round(limit / 1024)} KB).`
      );
    }
  }

  return {
    validDimensions,
    validDuration,
    validFileSize,
    warnings,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
