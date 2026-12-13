import type {
  EmojiLayer,
  ImageLayer,
  MemeLayer,
  ShapeLayer,
  TextLayer,
} from '../types/flowmeme';
import { wrapCanvasText } from './canvas-math';

const layerImageCache = new Map<string, HTMLImageElement>();

export function preloadLayerImage(
  src: string,
  onLoad?: () => void
): HTMLImageElement | null {
  if (typeof Image === 'undefined' || !src) return null;
  const cached = layerImageCache.get(src);
  if (cached) {
    if (cached.complete && cached.naturalWidth > 0) return cached;
    return cached;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    onLoad?.();
  };
  img.src = src;
  layerImageCache.set(src, img);
  return img;
}

export function drawTextLayer(ctx: CanvasRenderingContext2D, layer: TextLayer) {
  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotation * Math.PI) / 180);

  const fontStr = `${layer.fontWeight} ${layer.fontSize}px "${layer.fontFamily}", Impact, sans-serif`;
  ctx.font = fontStr;
  ctx.textAlign = layer.align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const content = layer.uppercase ? layer.text.toUpperCase() : layer.text;
  const maxWidth = Math.max(80, layer.width - 16);
  const lines = wrapCanvasText((t) => ctx.measureText(t).width, content, maxWidth);
  const lineHeight = layer.fontSize * 1.18;
  const totalHeight = lines.length * lineHeight;

  if (layer.backgroundColor && layer.backgroundColor !== 'transparent') {
    ctx.fillStyle = layer.backgroundColor;
    const padX = 16;
    const padY = 10;
    ctx.beginPath();
    ctx.roundRect(
      -layer.width / 2 - padX / 2,
      -totalHeight / 2 - padY / 2,
      layer.width + padX,
      totalHeight + padY,
      12
    );
    ctx.fill();
  }

  let anchorX = 0;
  if (layer.align === 'left') anchorX = -layer.width / 2 + 12;
  if (layer.align === 'right') anchorX = layer.width / 2 - 12;

  lines.forEach((line, idx) => {
    const lineY = -totalHeight / 2 + lineHeight * (idx + 0.5);

    if (layer.shadowBlur > 0) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = layer.shadowBlur;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.max(2, Math.round(layer.shadowBlur / 2));
    } else {
      ctx.shadowBlur = 0;
    }

    if (layer.strokeWidth > 0) {
      ctx.strokeStyle = layer.strokeColor;
      ctx.lineWidth = layer.strokeWidth;
      ctx.strokeText(line, anchorX, lineY);
    }

    ctx.fillStyle = layer.color;
    ctx.fillText(line, anchorX, lineY);
  });

  ctx.restore();
}

export function drawEmojiLayer(ctx: CanvasRenderingContext2D, layer: EmojiLayer) {
  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.font = `${layer.size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(layer.emoji, 0, 4);
  ctx.restore();
}

export function drawImageLayer(
  ctx: CanvasRenderingContext2D,
  layer: ImageLayer,
  onLoad?: () => void
) {
  const img = preloadLayerImage(layer.src, onLoad);
  if (!img || !img.complete || img.naturalWidth <= 0) return;

  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.drawImage(
    img,
    -layer.width / 2,
    -layer.height / 2,
    layer.width,
    layer.height
  );
  ctx.restore();
}

export function drawShapeLayer(ctx: CanvasRenderingContext2D, layer: ShapeLayer) {
  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotation * Math.PI) / 180);

  const hw = layer.width / 2;
  const hh = layer.height / 2;
  ctx.fillStyle = layer.fillColor;
  ctx.strokeStyle = layer.strokeColor;
  ctx.lineWidth = layer.strokeWidth;
  ctx.lineJoin = 'round';

  switch (layer.shape) {
    case 'rect': {
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, layer.width, layer.height, 14);
      ctx.fill();
      if (layer.strokeWidth > 0) ctx.stroke();
      break;
    }
    case 'censor': {
      ctx.fillStyle = '#09090B';
      ctx.fillRect(-hw, -hh, layer.width, layer.height);
      break;
    }
    case 'circle': {
      ctx.beginPath();
      ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
      ctx.fill();
      if (layer.strokeWidth > 0) ctx.stroke();
      break;
    }
    case 'bubble': {
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, layer.width, layer.height * 0.82, 24);
      ctx.fill();
      if (layer.strokeWidth > 0) ctx.stroke();
      // tail
      ctx.beginPath();
      ctx.moveTo(-hw * 0.35, hh * 0.62);
      ctx.lineTo(-hw * 0.55, hh);
      ctx.lineTo(-hw * 0.05, hh * 0.62);
      ctx.closePath();
      ctx.fill();
      if (layer.strokeWidth > 0) ctx.stroke();
      break;
    }
    case 'arrow': {
      ctx.beginPath();
      const shaftH = hh * 0.36;
      ctx.moveTo(-hw, -shaftH);
      ctx.lineTo(hw * 0.28, -shaftH);
      ctx.lineTo(hw * 0.28, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(hw * 0.28, hh);
      ctx.lineTo(hw * 0.28, shaftH);
      ctx.lineTo(-hw, shaftH);
      ctx.closePath();
      ctx.fill();
      if (layer.strokeWidth > 0) ctx.stroke();
      break;
    }
    case 'star': {
      const spikes = 10;
      const outerR = Math.min(hw, hh);
      const innerR = outerR * 0.62;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      if (layer.strokeWidth > 0) ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export function drawMemeLayer(
  ctx: CanvasRenderingContext2D,
  layer: MemeLayer,
  onAsyncImageLoad?: () => void
) {
  if (!layer.visible) return;
  if (layer.type === 'text') drawTextLayer(ctx, layer);
  else if (layer.type === 'emoji') drawEmojiLayer(ctx, layer);
  else if (layer.type === 'shape') drawShapeLayer(ctx, layer);
  else if (layer.type === 'image') drawImageLayer(ctx, layer, onAsyncImageLoad);
}

export function drawSelectionOverlay(
  ctx: CanvasRenderingContext2D,
  layer: MemeLayer
) {
  ctx.save();
  ctx.translate(layer.x, layer.y);
  ctx.rotate((layer.rotation * Math.PI) / 180);

  const hw = layer.width / 2;
  const hh = layer.height / 2;

  ctx.strokeStyle = '#EA580C';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(-hw - 6, -hh - 6, layer.width + 12, layer.height + 12);

  // Corner handles
  ctx.setLineDash([]);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#EA580C';
  ctx.lineWidth = 3;

  const corners = [
    [-hw - 6, -hh - 6],
    [hw + 6, -hh - 6],
    [hw + 6, hh + 6],
    [-hw - 6, hh + 6],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Generates an alpha-dilated white (or colored) outline around opaque pixels
 * on a transparent sticker canvas.
 */
export function applyStickerOutline(
  sourceCanvas: HTMLCanvasElement,
  outlineWidth: number,
  outlineColor: string
): HTMLCanvasElement {
  if (outlineWidth <= 0) return sourceCanvas;
  const out = document.createElement('canvas');
  out.width = sourceCanvas.width;
  out.height = sourceCanvas.height;
  const ctx = out.getContext('2d');
  if (!ctx) return sourceCanvas;

  // Create tinted silhouette copy
  const sil = document.createElement('canvas');
  sil.width = sourceCanvas.width;
  sil.height = sourceCanvas.height;
  const sCtx = sil.getContext('2d');
  if (!sCtx) return sourceCanvas;

  sCtx.drawImage(sourceCanvas, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = outlineColor;
  sCtx.fillRect(0, 0, sil.width, sil.height);

  // Draw silhouette around a ring of angles for a crisp border
  const steps = 20;
  for (let i = 0; i < steps; i++) {
    const angle = (i * 2 * Math.PI) / steps;
    const dx = Math.cos(angle) * outlineWidth;
    const dy = Math.sin(angle) * outlineWidth;
    ctx.drawImage(sil, dx, dy);
  }
  ctx.drawImage(sourceCanvas, 0, 0);
  return out;
}
