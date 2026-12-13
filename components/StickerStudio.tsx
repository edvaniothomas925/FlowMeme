'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Download,
  Eraser,
  FolderPlus,
  ImagePlus,
  Layers,
  Package,
  Paintbrush,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  AlertCircle,
} from 'lucide-react';
import type { SavedSticker, StickerPack } from '@/types/flowmeme';
import {
  formatBytes,
  validateImageFile,
  validateStickerCompliance,
} from '@/lib/canvas-math';
import { applyStickerOutline } from '@/lib/canvas-render';
import { muxAnimatedWebP } from '@/lib/webp-muxer';
import {
  deletePack,
  deleteSticker,
  listPacks,
  listStickers,
  savePack,
  saveSticker,
} from '@/lib/storage';
import {
  consumePendingStickerImage,
  stageImageForMeme,
  stageImageForVideo,
} from '@/lib/studio-bridge';
import { trackStudioEvent } from '@/lib/analytics';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
  PostExportModal,
  type PostExportData,
} from '@/components/PostExportModal';

type StickerTab = 'estatico' | 'animado' | 'pacotes';
type CutoutTool = 'none' | 'wand' | 'eraser' | 'restore';
type ShapeMask = 'none' | 'circle' | 'rounded' | 'star' | 'heart';
type MotionPreset = 'pulse' | 'shake' | 'float' | 'spin' | 'zoom';

interface AnimFrame {
  canvas: HTMLCanvasElement;
  delayMs: number;
}

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function StickerStudio() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState<StickerTab>('estatico');
  const [savedStickers, setSavedStickers] = useState<SavedSticker[]>([]);
  const [packs, setPacks] = useState<StickerPack[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [postExportData, setPostExportData] = useState<PostExportData | null>(null);
  const [postExportIsAnimated, setPostExportIsAnimated] = useState(false);

  // ---------------- STATIC STICKER STATE ----------------
  const STICKER_SIZE = 512;
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalBufferRef = useRef<HTMLCanvasElement | null>(null);
  const workingMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticFileInputRef = useRef<HTMLInputElement | null>(null);

  const [stickerName, setStickerName] = useState('Meu Sticker');
  const [cutoutTool, setCutoutTool] = useState<CutoutTool>('wand');
  const [wandTolerance, setWandTolerance] = useState(38);
  const [brushSize, setBrushSize] = useState(26);
  const [shapeMask, setShapeMask] = useState<ShapeMask>('none');
  const [outlineWidth, setOutlineWidth] = useState(10);
  const [outlineColor, setOutlineColor] = useState('#FFFFFF');
  const [stickerText, setStickerText] = useState('');
  const [stickerTextColor, setStickerTextColor] = useState('#FFFFFF');
  const [stickerTextY, setStickerTextY] = useState(430);
  const [stickerEmoji, setStickerEmoji] = useState('');
  const [whatsappBgPreview, setWhatsappBgPreview] = useState(false);
  const [webpQuality, setWebpQuality] = useState(86);
  const [estimatedSizeBytes, setEstimatedSizeBytes] = useState<number>(0);
  const isDrawingBrushRef = useRef(false);

  // ---------------- ANIMATED STICKER STATE ----------------
  const animCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animGifInputRef = useRef<HTMLInputElement | null>(null);
  const animFramesInputRef = useRef<HTMLInputElement | null>(null);

  const [animName, setAnimName] = useState('Sticker Animado');
  const [animSourceMode, setAnimSourceMode] = useState<'motion' | 'frames'>('motion');
  const [motionPreset, setMotionPreset] = useState<MotionPreset>('pulse');
  const [animDurationSec, setAnimDurationSec] = useState(2.4);
  const [animSpeed, setAnimSpeed] = useState(1);
  const [animFps, setAnimFps] = useState(12);
  const [animLoopForever, setAnimLoopForever] = useState(true);
  const [animOverlayText, setAnimOverlayText] = useState('TOP!');
  const [animPlaying, setAnimPlaying] = useState(true);
  const [importedFrames, setImportedFrames] = useState<AnimFrame[]>([]);
  const [animBaseImage, setAnimBaseImage] = useState<HTMLImageElement | null>(null);
  const [isExportingAnim, setIsExportingAnim] = useState(false);
  const [lastAnimSize, setLastAnimSize] = useState<number>(0);

  // ---------------- PACKS STATE ----------------
  const [packName, setPackName] = useState('Meu Pacote FlowMeme');
  const [packAuthor, setPackAuthor] = useState('FlowMeme Criador');
  const [selectedPackStickerIds, setSelectedPackStickerIds] = useState<string[]>([]);
  const [editingPackId, setEditingPackId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'sticker' | 'pack';
    id: string;
    name: string;
  } | null>(null);

  const refreshLibrary = useCallback(async () => {
    const [st, pk] = await Promise.all([listStickers(), listPacks()]);
    setSavedStickers(st);
    setPacks(pk);
  }, []);

  useEffect(() => {
    if (tabParam === 'animado' || tabParam === 'pacotes' || tabParam === 'estatico') {
      queueMicrotask(() => setActiveTab(tabParam));
    }
  }, [tabParam]);

  useEffect(() => {
    const currentUrl = postExportData?.previewUrl;
    return () => {
      if (currentUrl && currentUrl.startsWith('blob:')) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [postExportData]);

  useEffect(() => {
    let active = true;
    Promise.all([listStickers(), listPacks()]).then(([st, pk]) => {
      if (!active) return;
      setSavedStickers(st);
      setPacks(pk);
    });
    return () => {
      active = false;
    };
  }, []);

  const applyShapeClip = (
    ctx: CanvasRenderingContext2D,
    shape: ShapeMask,
    size: number
  ) => {
    const half = size / 2;
    const pad = 22;
    const r = half - pad;
    ctx.beginPath();
    if (shape === 'circle') {
      ctx.arc(half, half, r, 0, Math.PI * 2);
    } else if (shape === 'rounded') {
      ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, 72);
    } else if (shape === 'star') {
      const spikes = 10;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? r : r * 0.56;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const px = half + Math.cos(a) * rad;
        const py = half + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === 'heart') {
      ctx.moveTo(half, size - pad - 20);
      ctx.bezierCurveTo(
        pad,
        size * 0.65,
        pad,
        pad + 30,
        half,
        size * 0.34
      );
      ctx.bezierCurveTo(
        size - pad,
        pad + 30,
        size - pad,
        size * 0.65,
        half,
        size - pad - 20
      );
      ctx.closePath();
    }
    ctx.clip();
  };

  const renderStaticComposite = useCallback(() => {
    const outCanvas = staticCanvasRef.current;
    const work = workingMaskCanvasRef.current;
    if (!outCanvas || !work) return;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    const clipped = document.createElement('canvas');
    clipped.width = STICKER_SIZE;
    clipped.height = STICKER_SIZE;
    const cCtx = clipped.getContext('2d');
    if (!cCtx) return;

    if (shapeMask !== 'none') {
      cCtx.save();
      applyShapeClip(cCtx, shapeMask, STICKER_SIZE);
      cCtx.drawImage(work, 0, 0);
      cCtx.restore();
    } else {
      cCtx.drawImage(work, 0, 0);
    }

    const outlined = applyStickerOutline(clipped, outlineWidth, outlineColor);

    ctx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE);
    ctx.drawImage(outlined, 0, 0);

    if (stickerEmoji) {
      ctx.font = '88px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stickerEmoji, 418, 96);
    }

    if (stickerText.trim()) {
      ctx.save();
      ctx.font = '900 50px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#000000';
      ctx.strokeText(stickerText.toUpperCase(), STICKER_SIZE / 2, stickerTextY, 470);
      ctx.fillStyle = stickerTextColor;
      ctx.fillText(stickerText.toUpperCase(), STICKER_SIZE / 2, stickerTextY, 470);
      ctx.restore();
    }

    outCanvas.toBlob(
      (b) => {
        if (b) setEstimatedSizeBytes(b.size);
      },
      'image/webp',
      webpQuality / 100
    );
  }, [
    shapeMask,
    outlineWidth,
    outlineColor,
    stickerText,
    stickerTextColor,
    stickerTextY,
    stickerEmoji,
    webpQuality,
  ]);

  // Load image into static sticker working buffer
  const loadStaticImageFromSrc = useCallback(
    (src: string) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const orig = document.createElement('canvas');
        orig.width = STICKER_SIZE;
        orig.height = STICKER_SIZE;
        const oCtx = orig.getContext('2d');
        if (!oCtx) return;

        const scale = Math.min(
          (STICKER_SIZE - 32) / img.naturalWidth,
          (STICKER_SIZE - 32) / img.naturalHeight
        );
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        oCtx.drawImage(
          img,
          (STICKER_SIZE - dw) / 2,
          (STICKER_SIZE - dh) / 2,
          dw,
          dh
        );

        const work = document.createElement('canvas');
        work.width = STICKER_SIZE;
        work.height = STICKER_SIZE;
        work.getContext('2d', { willReadFrequently: true })?.drawImage(orig, 0, 0);

        originalBufferRef.current = orig;
        workingMaskCanvasRef.current = work;
        setAnimBaseImage(img);
        renderStaticComposite();
      };
      img.onerror = () => {
        setErrorMsg('Não foi possível carregar a imagem para o sticker.');
      };
      img.src = src;
    },
    [renderStaticComposite]
  );

  // Load pending image from Meme Editor or default Cat Judge sample
  useEffect(() => {
    const pending = consumePendingStickerImage();
    if (pending) {
      loadStaticImageFromSrc(pending);
    } else {
      loadStaticImageFromSrc('/templates/cat-judge.jpg');
    }
  }, [loadStaticImageFromSrc]);

  useEffect(() => {
    renderStaticComposite();
  }, [renderStaticComposite]);

  // Flood-fill magic wand background removal (100% local ImageData)
  const runFloodFillAt = (startX: number, startY: number) => {
    const work = workingMaskCanvasRef.current;
    if (!work) return;
    const wCtx = work.getContext('2d');
    if (!wCtx) return;

    const imgData = wCtx.getImageData(0, 0, STICKER_SIZE, STICKER_SIZE);
    const data = imgData.data;

    const sx = Math.max(0, Math.min(STICKER_SIZE - 1, Math.floor(startX)));
    const sy = Math.max(0, Math.min(STICKER_SIZE - 1, Math.floor(startY)));
    const startIdx = (sy * STICKER_SIZE + sx) * 4;
    if (data[startIdx + 3] === 0) return;

    const targetR = data[startIdx];
    const targetG = data[startIdx + 1];
    const targetB = data[startIdx + 2];
    const tolSq = wandTolerance * wandTolerance * 3;

    const visited = new Uint8Array(STICKER_SIZE * STICKER_SIZE);
    const stack = new Int32Array(STICKER_SIZE * STICKER_SIZE);
    let sp = 0;
    stack[sp++] = sy * STICKER_SIZE + sx;

    while (sp > 0) {
      const pos = stack[--sp];
      if (visited[pos]) continue;
      visited[pos] = 1;

      const idx = pos * 4;
      if (data[idx + 3] === 0) continue;

      const dr = data[idx] - targetR;
      const dg = data[idx + 1] - targetG;
      const db = data[idx + 2] - targetB;
      if (dr * dr + dg * dg + db * db <= tolSq) {
        data[idx + 3] = 0; // transparent
        const x = pos % STICKER_SIZE;
        const y = (pos - x) / STICKER_SIZE;
        if (x > 0) stack[sp++] = pos - 1;
        if (x < STICKER_SIZE - 1) stack[sp++] = pos + 1;
        if (y > 0) stack[sp++] = pos - STICKER_SIZE;
        if (y < STICKER_SIZE - 1) stack[sp++] = pos + STICKER_SIZE;
      }
    }

    wCtx.putImageData(imgData, 0, 0);
    renderStaticComposite();
    setStatusMsg('Fundo removido na área seleccionada.');
  };

  const applyBrushAt = (cx: number, cy: number, restore: boolean) => {
    const work = workingMaskCanvasRef.current;
    const orig = originalBufferRef.current;
    if (!work || !orig) return;
    const wCtx = work.getContext('2d');
    if (!wCtx) return;

    wCtx.save();
    wCtx.beginPath();
    wCtx.arc(cx, cy, brushSize / 2, 0, Math.PI * 2);
    wCtx.clip();
    if (restore) {
      wCtx.drawImage(orig, 0, 0);
    } else {
      wCtx.clearRect(cx - brushSize, cy - brushSize, brushSize * 2, brushSize * 2);
    }
    wCtx.restore();
    renderStaticComposite();
  };

  const getStaticCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = staticCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * STICKER_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * STICKER_SIZE,
    };
  };

  const handleStaticPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getStaticCanvasCoords(e);
    if (cutoutTool === 'wand') {
      runFloodFillAt(x, y);
    } else if (cutoutTool === 'eraser' || cutoutTool === 'restore') {
      e.currentTarget.setPointerCapture(e.pointerId);
      isDrawingBrushRef.current = true;
      applyBrushAt(x, y, cutoutTool === 'restore');
    }
  };

  const handleStaticPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingBrushRef.current) return;
    if (cutoutTool !== 'eraser' && cutoutTool !== 'restore') return;
    const { x, y } = getStaticCanvasCoords(e);
    applyBrushAt(x, y, cutoutTool === 'restore');
  };

  const handleStaticPointerUp = () => {
    isDrawingBrushRef.current = false;
  };

  const resetCutout = () => {
    const orig = originalBufferRef.current;
    const work = workingMaskCanvasRef.current;
    if (!orig || !work) return;
    const wCtx = work.getContext('2d');
    if (!wCtx) return;
    wCtx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE);
    wCtx.drawImage(orig, 0, 0);
    setShapeMask('none');
    renderStaticComposite();
    setStatusMsg('Recorte restaurado para a imagem original.');
  };

  const triggerBlobDownload = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSaveExportedBlobToLibrary = async (
    blob: Blob,
    name: string,
    animated: boolean,
    mimeType: SavedSticker['mimeType'],
    durationMs?: number
  ) => {
    const dataUrl = await new Promise<string>((res) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result as string);
      fr.readAsDataURL(blob);
    });
    const item: SavedSticker = {
      id: uid(animated ? 'astk' : 'stk'),
      name: name.trim() || 'Sticker',
      animated,
      mimeType,
      dataUrl,
      width: STICKER_SIZE,
      height: STICKER_SIZE,
      sizeBytes: blob.size,
      durationMs,
      createdAt: Date.now(),
    };
    await saveSticker(item);
    await refreshLibrary();
    setStatusMsg(`Sticker guardado na biblioteca (${formatBytes(blob.size)})!`);
  };

  const handleExportStatic = async (
    format: 'webp' | 'png',
    saveToLib = false
  ) => {
    const canvas = staticCanvasRef.current;
    if (!canvas) return;
    setErrorMsg(null);
    const mime = format === 'webp' ? 'image/webp' : 'image/png';

    let quality = webpQuality / 100;
    let blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, mime, format === 'webp' ? quality : undefined)
    );

    // Auto-optimize WebP below 100KB if user exports WebP and it's oversized
    if (format === 'webp' && blob && blob.size > 100 * 1024) {
      while (blob && blob.size > 100 * 1024 && quality > 0.3) {
        quality -= 0.1;
        blob = await new Promise<Blob | null>((res) =>
          canvas.toBlob(res, 'image/webp', quality)
        );
      }
    }

    if (!blob) {
      setErrorMsg('Não foi possível exportar o sticker.');
      return;
    }

    if (saveToLib) {
      await handleSaveExportedBlobToLibrary(blob, stickerName, false, mime);
      return;
    }

    const fileName = `${(stickerName || 'sticker')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, '-')}.${format}`;
    triggerBlobDownload(blob, fileName);
    trackStudioEvent({
      event: 'sticker_export',
      route: '/stickers',
      tool: 'sticker',
      format,
    });

    const previewUrl = URL.createObjectURL(blob);
    setPostExportIsAnimated(false);
    setPostExportData({
      kind: 'sticker',
      title: stickerName || 'Sticker FlowMeme',
      fileName,
      mimeType: mime,
      sizeBytes: blob.size,
      previewUrl,
      blob,
      alreadySavedToLibrary: false,
    });
    setStatusMsg(`Sticker exportado em ${format.toUpperCase()} (${formatBytes(blob.size)}).`);
  };

  const handleUseStaticStickerIn = (target: 'meme' | 'video') => {
    const canvas = staticCanvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      if (target === 'meme' && stageImageForMeme(dataUrl)) {
        trackStudioEvent({
          event: 'studio_transition',
          route: '/stickers',
          tool: 'sticker',
          format: 'meme',
        });
        router.push('/editor?from=stickers');
      } else if (target === 'video' && stageImageForVideo(dataUrl)) {
        trackStudioEvent({
          event: 'studio_transition',
          route: '/stickers',
          tool: 'sticker',
          format: 'video',
        });
        router.push('/video?from=stickers');
      }
    } catch {
      setErrorMsg('Não foi possível transferir o sticker.');
    }
  };

  // ---------------- ANIMATED STICKER ENGINE ----------------
  const drawAnimatedFrameAt = useCallback(
    (ctx: CanvasRenderingContext2D, progress01: number) => {
      ctx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE);

      if (animSourceMode === 'frames' && importedFrames.length > 0) {
        const idx =
          Math.floor(progress01 * importedFrames.length) % importedFrames.length;
        ctx.drawImage(importedFrames[idx].canvas, 0, 0, STICKER_SIZE, STICKER_SIZE);
      } else if (animBaseImage) {
        ctx.save();
        ctx.translate(STICKER_SIZE / 2, STICKER_SIZE / 2);

        const t = progress01 * Math.PI * 2;
        if (motionPreset === 'pulse') {
          const s = 1 + 0.1 * Math.sin(t);
          ctx.scale(s, s);
        } else if (motionPreset === 'shake') {
          ctx.rotate(Math.sin(t * 2) * 0.14);
          ctx.translate(Math.cos(t * 3) * 14, 0);
        } else if (motionPreset === 'float') {
          ctx.translate(0, Math.sin(t) * 24);
        } else if (motionPreset === 'spin') {
          ctx.rotate(t);
        } else if (motionPreset === 'zoom') {
          const s = 0.72 + 0.34 * (0.5 - 0.5 * Math.cos(t));
          ctx.scale(s, s);
        }

        const scale = Math.min(
          380 / animBaseImage.naturalWidth,
          380 / animBaseImage.naturalHeight
        );
        const dw = animBaseImage.naturalWidth * scale;
        const dh = animBaseImage.naturalHeight * scale;

        ctx.beginPath();
        ctx.roundRect(-dw / 2, -dh / 2, dw, dh, 36);
        ctx.clip();
        ctx.drawImage(animBaseImage, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }

      if (animOverlayText.trim()) {
        ctx.save();
        const bounceY = 442 + Math.sin(progress01 * Math.PI * 2) * 10;
        ctx.font = '900 54px Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#000000';
        ctx.strokeText(animOverlayText.toUpperCase(), STICKER_SIZE / 2, bounceY, 460);
        ctx.fillStyle = '#FACC15';
        ctx.fillText(animOverlayText.toUpperCase(), STICKER_SIZE / 2, bounceY, 460);
        ctx.restore();
      }
    },
    [animSourceMode, importedFrames, animBaseImage, motionPreset, animOverlayText]
  );

  // Live animation preview loop
  useEffect(() => {
    if (activeTab !== 'animado') return;
    let raf = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const canvas = animCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const effectiveDurationMs = Math.max(
            300,
            (animDurationSec / animSpeed) * 1000
          );
          const elapsed = animPlaying ? (now - start) % effectiveDurationMs : 0;
          drawAnimatedFrameAt(ctx, elapsed / effectiveDurationMs);
        }
      }
      if (animPlaying) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [activeTab, animPlaying, animDurationSec, animSpeed, drawAnimatedFrameAt]);

  const handleImportGif = async (file: File) => {
    setErrorMsg(null);
    const val = validateImageFile(file);
    if (!val.ok || file.type !== 'image/gif') {
      setErrorMsg('Seleccione um ficheiro GIF válido (até 25 MB).');
      return;
    }

    try {
      const { parseGIF, decompressFrames } = await import('gifuct-js');
      const buf = await file.arrayBuffer();
      const parsed = parseGIF(buf);
      const decompressed = decompressFrames(parsed, true);
      if (!decompressed.length) {
        throw new Error('O GIF não contém frames válidos.');
      }

      const comp = document.createElement('canvas');
      comp.width = parsed.lsd.width || STICKER_SIZE;
      comp.height = parsed.lsd.height || STICKER_SIZE;
      const cCtx = comp.getContext('2d');
      if (!cCtx) throw new Error('Canvas indisponível.');

      const patchCanvas = document.createElement('canvas');
      const pCtx = patchCanvas.getContext('2d');

      const outFrames: AnimFrame[] = [];
      let totalMs = 0;

      for (const frame of decompressed.slice(0, 60)) {
        const { width, height, top, left } = frame.dims;
        patchCanvas.width = width;
        patchCanvas.height = height;
        if (pCtx) {
          const imgData = new ImageData(
            new Uint8ClampedArray(frame.patch),
            width,
            height
          );
          pCtx.putImageData(imgData, 0, 0);
          if (frame.disposalType === 2) {
            cCtx.clearRect(0, 0, comp.width, comp.height);
          }
          cCtx.drawImage(patchCanvas, left, top);
        }

        const scaled = document.createElement('canvas');
        scaled.width = STICKER_SIZE;
        scaled.height = STICKER_SIZE;
        const sCtx = scaled.getContext('2d');
        if (sCtx) {
          const s = Math.min(STICKER_SIZE / comp.width, STICKER_SIZE / comp.height);
          const dw = comp.width * s;
          const dh = comp.height * s;
          sCtx.drawImage(
            comp,
            (STICKER_SIZE - dw) / 2,
            (STICKER_SIZE - dh) / 2,
            dw,
            dh
          );
        }
        const delayMs = Math.max(40, (frame.delay || 8) * 10);
        totalMs += delayMs;
        outFrames.push({ canvas: scaled, delayMs });
      }

      setImportedFrames(outFrames);
      setAnimSourceMode('frames');
      setAnimDurationSec(Math.min(10, Math.max(0.5, +(totalMs / 1000).toFixed(1))));
      setStatusMsg(`GIF importado com ${outFrames.length} frames optimizados para 512×512.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao descodificar GIF.'
      );
    }
  };

  const handleImportMultiImages = async (files: FileList) => {
    setErrorMsg(null);
    const list = Array.from(files).slice(0, 24);
    const loaded: AnimFrame[] = [];

    for (const file of list) {
      const check = validateImageFile(file);
      if (!check.ok) continue;
      const url = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement | null>((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = url;
      });
      URL.revokeObjectURL(url);
      if (img) {
        const c = document.createElement('canvas');
        c.width = STICKER_SIZE;
        c.height = STICKER_SIZE;
        const ctx = c.getContext('2d');
        if (ctx) {
          const s = Math.min(STICKER_SIZE / img.naturalWidth, STICKER_SIZE / img.naturalHeight);
          const dw = img.naturalWidth * s;
          const dh = img.naturalHeight * s;
          ctx.drawImage(img, (STICKER_SIZE - dw) / 2, (STICKER_SIZE - dh) / 2, dw, dh);
        }
        loaded.push({ canvas: c, delayMs: 220 });
      }
    }

    if (loaded.length === 0) {
      setErrorMsg('Nenhuma imagem válida carregada para a sequência.');
      return;
    }

    setImportedFrames(loaded);
    setAnimSourceMode('frames');
    setStatusMsg(`${loaded.length} imagens adicionadas à animação.`);
  };

  const handleExportAnimated = async (
    format: 'webp' | 'gif',
    saveToLib = false
  ) => {
    setIsExportingAnim(true);
    setErrorMsg(null);
    try {
      const effectiveDurationMs = Math.min(
        10000,
        Math.max(400, (animDurationSec / animSpeed) * 1000)
      );
      const totalFrames =
        animSourceMode === 'frames' && importedFrames.length > 0
          ? importedFrames.length
          : Math.max(8, Math.min(48, Math.round((effectiveDurationMs / 1000) * animFps)));
      const frameDelayMs = Math.round(effectiveDurationMs / totalFrames);

      const off = document.createElement('canvas');
      off.width = STICKER_SIZE;
      off.height = STICKER_SIZE;
      const ctx = off.getContext('2d');
      if (!ctx) throw new Error('Canvas indisponível.');

      let outBlob: Blob;

      if (format === 'webp') {
        let quality = 0.78;
        let webpBytes: Uint8Array | null = null;

        for (let attempt = 0; attempt < 3; attempt++) {
          const webpFrames: { webpBytes: Uint8Array; durationMs: number }[] = [];
          for (let i = 0; i < totalFrames; i++) {
            drawAnimatedFrameAt(ctx, i / totalFrames);
            const dataUrl = off.toDataURL('image/webp', quality);
            webpFrames.push({
              webpBytes: dataUrlToBytes(dataUrl),
              durationMs: frameDelayMs,
            });
          }
          webpBytes = muxAnimatedWebP(
            webpFrames,
            STICKER_SIZE,
            STICKER_SIZE,
            animLoopForever ? 0 : 3
          );
          if (webpBytes.byteLength <= 500 * 1024) break;
          quality -= 0.18;
        }

        if (!webpBytes) throw new Error('Erro ao gerar WebP animado.');
        outBlob = new Blob([webpBytes.buffer as ArrayBuffer], { type: 'image/webp' });
      } else {
        const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
        const gif = GIFEncoder();
        for (let i = 0; i < totalFrames; i++) {
          drawAnimatedFrameAt(ctx, i / totalFrames);
          const rgba = ctx.getImageData(0, 0, STICKER_SIZE, STICKER_SIZE).data;
          const palette = quantize(rgba, 256, {
            format: 'rgba4444',
            oneBitAlpha: true,
          });
          const index = applyPalette(rgba, palette, 'rgba4444');
          const transparentIdx = palette.findIndex((p) => p[3] === 0);
          gif.writeFrame(index, STICKER_SIZE, STICKER_SIZE, {
            palette,
            delay: frameDelayMs,
            repeat: animLoopForever ? 0 : 3,
            transparent: transparentIdx >= 0,
            transparentIndex: transparentIdx >= 0 ? transparentIdx : 0,
            dispose: 2,
          });
        }
        gif.finish();
        const bytes = gif.bytes();
        outBlob = new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' });
      }

      setLastAnimSize(outBlob.size);
      const mimeType = format === 'webp' ? 'image/webp' : 'image/gif';

      if (saveToLib) {
        await handleSaveExportedBlobToLibrary(
          outBlob,
          animName || 'Sticker Animado',
          true,
          mimeType,
          effectiveDurationMs
        );
        return;
      }

      const fileName = `${(animName || 'sticker-animado')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/gi, '-')}.${format}`;
      triggerBlobDownload(outBlob, fileName);
      trackStudioEvent({
        event: 'sticker_export',
        route: '/stickers',
        tool: 'sticker',
        format: `animated-${format}`,
      });

      const previewUrl = URL.createObjectURL(outBlob);
      setPostExportIsAnimated(true);
      setPostExportData({
        kind: 'sticker',
        title: animName || 'Sticker Animado',
        fileName,
        mimeType,
        sizeBytes: outBlob.size,
        previewUrl,
        blob: outBlob,
        alreadySavedToLibrary: false,
      });
      setStatusMsg(
        `Sticker animado exportado em ${format.toUpperCase()} (${formatBytes(outBlob.size)}).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao exportar sticker animado.'
      );
    } finally {
      setIsExportingAnim(false);
    }
  };

  // ---------------- PACKS MANAGEMENT ----------------
  const handleSavePack = async () => {
    setErrorMsg(null);
    if (!packName.trim()) {
      setErrorMsg('Indica o nome do pacote de stickers.');
      return;
    }

    const firstSticker = savedStickers.find((s) =>
      selectedPackStickerIds.includes(s.id)
    );
    let trayIconDataUrl = '';
    if (firstSticker) {
      // Generate 96x96 tray icon
      const img = await new Promise<HTMLImageElement | null>((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = firstSticker.dataUrl;
      });
      if (img) {
        const c = document.createElement('canvas');
        c.width = 96;
        c.height = 96;
        c.getContext('2d')?.drawImage(img, 0, 0, 96, 96);
        trayIconDataUrl = c.toDataURL('image/png');
      }
    }

    const pack: StickerPack = {
      id: editingPackId || uid('pack'),
      name: packName.trim(),
      author: packAuthor.trim() || 'FlowMeme',
      trayIconDataUrl,
      stickerIds: selectedPackStickerIds,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await savePack(pack);
    await refreshLibrary();
    setEditingPackId(null);
    setStatusMsg(`Pacote "${pack.name}" guardado localmente!`);
  };

  const handleExportPackZip = async (pack: StickerPack) => {
    setErrorMsg(null);
    const items = savedStickers.filter((s) => pack.stickerIds.includes(s.id));
    if (items.length === 0) {
      setErrorMsg('Este pacote ainda não tem stickers incluídos.');
      return;
    }

    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();
    const manifestMeta = {
      name: pack.name,
      author: pack.author,
      generatedBy: 'FlowMeme (FlowBusiness)',
      stickerCount: items.length,
    };
    zip.file('pack_info.json', JSON.stringify(manifestMeta, null, 2));

    if (pack.trayIconDataUrl) {
      zip.file('tray_icon.png', dataUrlToBytes(pack.trayIconDataUrl));
    }

    items.forEach((stk, idx) => {
      const ext =
        stk.mimeType === 'image/png'
          ? 'png'
          : stk.mimeType === 'image/gif'
          ? 'gif'
          : 'webp';
      zip.file(
        `sticker_${String(idx + 1).padStart(2, '0')}.${ext}`,
        dataUrlToBytes(stk.dataUrl)
      );
    });

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.name.toLowerCase().replace(/[^a-z0-9-_]+/gi, '-')}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMsg(`Pacote exportado em ZIP (${formatBytes(zipBlob.size)}).`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'sticker') {
      await deleteSticker(deleteTarget.id);
    } else {
      await deletePack(deleteTarget.id);
    }
    await refreshLibrary();
    setDeleteTarget(null);
  };

  const staticCompliance = validateStickerCompliance({
    width: STICKER_SIZE,
    height: STICKER_SIZE,
    animated: false,
    sizeBytes: estimatedSizeBytes,
  });

  const animCompliance = validateStickerCompliance({
    width: STICKER_SIZE,
    height: STICKER_SIZE,
    animated: true,
    durationMs: Math.round((animDurationSec / animSpeed) * 1000),
    sizeBytes: lastAnimSize || undefined,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 space-y-5">
      {/* Header + Sub-Navigation */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Estúdio de Stickers
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Cria stickers transparentes, animados e pacotes organizados em 512×512px.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Modos do estúdio de stickers"
          className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-1"
        >
          {(
            [
              { id: 'estatico', label: 'Estático', icon: Wand2 },
              { id: 'animado', label: 'Animado', icon: Sparkles },
              { id: 'pacotes', label: 'Pacotes', icon: Package },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[40px] ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
        >
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300"
        >
          {statusMsg}
        </div>
      )}

      {/* ==================== TAB 1: STATIC STICKER ==================== */}
      {activeTab === 'estatico' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* Controls Panel */}
          <section className="order-2 lg:order-1 lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={stickerName}
                onChange={(e) => setStickerName(e.target.value)}
                aria-label="Nome do sticker"
                placeholder="Nome do sticker"
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold"
              />
              <input
                ref={staticFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const val = validateImageFile(file);
                  if (!val.ok) {
                    setErrorMsg(val.error || 'Imagem inválida.');
                    return;
                  }
                  const fr = new FileReader();
                  fr.onload = () => loadStaticImageFromSrc(fr.result as string);
                  fr.readAsDataURL(file);
                }}
              />
              <button
                type="button"
                onClick={() => staticFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 min-h-[40px]"
              >
                <Upload className="h-4 w-4" />
                <span>Importar</span>
              </button>
            </div>

            {/* Background Removal Tools */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Recorte e Remoção de Fundo (Local)
                </h2>
                <button
                  type="button"
                  onClick={resetCutout}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-orange-600"
                >
                  <RotateCcw className="h-3 w-3" />
                  Repor
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'wand', label: 'Varinha', icon: Wand2 },
                    { id: 'eraser', label: 'Borracha', icon: Eraser },
                    { id: 'restore', label: 'Restaurar', icon: Paintbrush },
                  ] as const
                ).map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setCutoutTool(tool.id)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold min-h-[38px] ${
                        cutoutTool === tool.id
                          ? 'bg-orange-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tool.label}</span>
                    </button>
                  );
                })}
              </div>

              {cutoutTool === 'wand' ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="wand-tol">Tolerância da Varinha (clica no fundo)</label>
                    <span className="font-mono-tabular">{wandTolerance}</span>
                  </div>
                  <input
                    id="wand-tol"
                    type="range"
                    min={8}
                    max={110}
                    value={wandTolerance}
                    onChange={(e) => setWandTolerance(Number(e.target.value))}
                    className="w-full accent-orange-600"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      runFloodFillAt(18, 18);
                      runFloodFillAt(STICKER_SIZE - 18, 18);
                    }}
                    className="w-full rounded-lg border border-orange-500/40 bg-orange-500/10 py-1.5 text-xs font-semibold text-orange-700 dark:text-orange-300 hover:bg-orange-500/20"
                  >
                    Remover Fundo pelos Cantos Automaticamente
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="brush-size">Tamanho do Pincel</label>
                    <span className="font-mono-tabular">{brushSize}px</span>
                  </div>
                  <input
                    id="brush-size"
                    type="range"
                    min={8}
                    max={72}
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-full accent-orange-600"
                  />
                </div>
              )}

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Processado no teu dispositivo sem servidores externos. A varinha funciona melhor em fundos uniformes; usa a borracha ou formas para recortes manuais.
              </p>
            </div>

            {/* Shape Crop */}
            <div>
              <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Máscara de Recorte por Forma
              </span>
              <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                {(
                  [
                    { id: 'none', label: 'Livre' },
                    { id: 'circle', label: 'Círculo' },
                    { id: 'rounded', label: 'Suave' },
                    { id: 'star', label: 'Estrela' },
                    { id: 'heart', label: 'Coração' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setShapeMask(m.id)}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold ${
                      shapeMask === m.id
                        ? 'bg-orange-600 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Outline */}
            <div className="grid grid-cols-3 gap-3 items-end">
              <div className="col-span-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <label htmlFor="outline-range">Contorno do Sticker</label>
                  <span className="font-mono-tabular">{outlineWidth}px</span>
                </div>
                <input
                  id="outline-range"
                  type="range"
                  min={0}
                  max={20}
                  value={outlineWidth}
                  onChange={(e) => setOutlineWidth(Number(e.target.value))}
                  className="mt-1 w-full accent-orange-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Cor
                </label>
                <input
                  type="color"
                  value={outlineColor}
                  onChange={(e) => setOutlineColor(e.target.value)}
                  className="mt-1 h-9 w-full rounded cursor-pointer"
                />
              </div>
            </div>

            {/* Text & Emoji Overlay */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-100 dark:border-slate-800 pt-3">
              <div>
                <label
                  htmlFor="sticker-text-input"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Texto no sticker
                </label>
                <input
                  id="sticker-text-input"
                  type="text"
                  value={stickerText}
                  onChange={(e) => setStickerText(e.target.value)}
                  placeholder="Ex: TÁ BOM ASSIM"
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Emoji rápido
                </label>
                <div className="mt-1 flex gap-1">
                  {['', '😂', '🔥', '💀', '🇦🇴', '❤️'].map((em) => (
                    <button
                      key={em || 'none'}
                      type="button"
                      onClick={() => setStickerEmoji(em)}
                      className={`flex-1 h-9 rounded-lg border text-sm ${
                        stickerEmoji === em
                          ? 'border-orange-500 bg-orange-500/10'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {em || '∅'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {stickerText && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-xs">
                    <label>Posição vertical</label>
                    <span className="font-mono-tabular">{stickerTextY}px</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={470}
                    value={stickerTextY}
                    onChange={(e) => setStickerTextY(Number(e.target.value))}
                    className="w-full accent-orange-600"
                  />
                </div>
                <div>
                  <label className="block text-xs">Cor do texto</label>
                  <input
                    type="color"
                    value={stickerTextColor}
                    onChange={(e) => setStickerTextColor(e.target.value)}
                    className="mt-1 h-8 w-full rounded"
                  />
                </div>
              </div>
            )}

            {/* Export Controls */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span>Qualidade WebP ({webpQuality}%)</span>
                <span
                  className={`font-mono-tabular font-semibold ${
                    staticCompliance.validFileSize
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600'
                  }`}
                >
                  Est. {formatBytes(estimatedSizeBytes)} / 100 KB
                </span>
              </div>
              <input
                type="range"
                min={35}
                max={100}
                value={webpQuality}
                onChange={(e) => setWebpQuality(Number(e.target.value))}
                className="w-full accent-orange-600"
              />

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleExportStatic('webp', false)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-orange-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-orange-700 min-h-[42px]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>WebP</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportStatic('png', false)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[42px]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportStatic('webp', true)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 dark:bg-slate-800 px-3 py-2.5 text-xs font-bold text-white hover:bg-orange-600 min-h-[42px]"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Guardar</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleUseStaticStickerIn('meme')}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[38px]"
              >
                <ImagePlus className="h-3.5 w-3.5 text-orange-500" />
                <span>Usar este Sticker num Meme</span>
              </button>
            </div>
          </section>

          {/* Preview Area */}
          <section className="order-1 lg:order-2 lg:col-span-7 flex flex-col items-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6">
            <div className="mb-3 flex w-full items-center justify-between gap-3">
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                512 × 512 px · Fundo transparente
              </span>
              <button
                type="button"
                onClick={() => setWhatsappBgPreview((v) => !v)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {whatsappBgPreview ? 'Fundo Xadrez' : 'Pré-visualizar em Chat'}
              </button>
            </div>

            <div
              className={`relative flex items-center justify-center rounded-2xl p-6 w-full max-w-[440px] aspect-square ${
                whatsappBgPreview
                  ? 'bg-[#ECE5DD] dark:bg-[#0B141A]'
                  : 'checkerboard-bg border border-slate-200 dark:border-slate-800'
              }`}
            >
              <canvas
                ref={staticCanvasRef}
                width={STICKER_SIZE}
                height={STICKER_SIZE}
                data-testid="static-sticker-canvas"
                onPointerDown={handleStaticPointerDown}
                onPointerMove={handleStaticPointerMove}
                onPointerUp={handleStaticPointerUp}
                style={{ touchAction: 'none' }}
                className={`h-full w-full cursor-crosshair ${
                  whatsappBgPreview ? 'drop-shadow-md' : ''
                }`}
              />
            </div>

            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 text-center">
              {cutoutTool === 'wand'
                ? 'Clica numa área do fundo na imagem acima para a tornar transparente.'
                : 'Arrasta sobre a imagem para apagar ou restaurar píxeis manualmente.'}
            </p>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: ANIMATED STICKER ==================== */}
      {activeTab === 'animado' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          <section className="order-2 lg:order-1 lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <input
              type="text"
              value={animName}
              onChange={(e) => setAnimName(e.target.value)}
              aria-label="Nome do sticker animado"
              placeholder="Nome do sticker animado"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                ref={animGifInputRef}
                type="file"
                accept="image/gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImportGif(file);
                }}
              />
              <button
                type="button"
                onClick={() => animGifInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[42px]"
              >
                <Upload className="h-4 w-4 text-orange-500" />
                <span>Importar GIF</span>
              </button>

              <input
                ref={animFramesInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    handleImportMultiImages(e.target.files);
                  }
                }}
              />
              <button
                type="button"
                onClick={() => animFramesInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[42px]"
              >
                <Layers className="h-4 w-4 text-orange-500" />
                <span>Sequência Imagens</span>
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setAnimSourceMode('motion')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                  animSourceMode === 'motion'
                    ? 'bg-white dark:bg-slate-900 text-orange-600 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Animar Imagem
              </button>
              <button
                type="button"
                onClick={() => setAnimSourceMode('frames')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                  animSourceMode === 'frames'
                    ? 'bg-white dark:bg-slate-900 text-orange-600 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Frames ({importedFrames.length})
              </button>
            </div>

            {animSourceMode === 'motion' && (
              <div>
                <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Efeito de Movimento
                </span>
                <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'pulse', label: 'Pulsar' },
                      { id: 'shake', label: 'Abanar' },
                      { id: 'float', label: 'Flutuar' },
                      { id: 'spin', label: 'Rodar' },
                      { id: 'zoom', label: 'Zoom' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setMotionPreset(p.id)}
                      className={`rounded-lg py-2 text-[11px] font-semibold ${
                        motionPreset === p.id
                          ? 'bg-orange-600 text-white'
                          : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="anim-text-input"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Texto animado saltitante
              </label>
              <input
                id="anim-text-input"
                type="text"
                value={animOverlayText}
                onChange={(e) => setAnimOverlayText(e.target.value)}
                placeholder="Ex: KKKKK!"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs">
                  <label>Duração</label>
                  <span className="font-mono-tabular">{animDurationSec}s</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={8}
                  step={0.2}
                  value={animDurationSec}
                  onChange={(e) => setAnimDurationSec(Number(e.target.value))}
                  className="w-full accent-orange-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs">
                  <label>Velocidade</label>
                  <span className="font-mono-tabular">{animSpeed}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.25}
                  value={animSpeed}
                  onChange={(e) => setAnimSpeed(Number(e.target.value))}
                  className="w-full accent-orange-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <div className="flex justify-between text-xs">
                  <label>Fluidez (FPS)</label>
                  <span className="font-mono-tabular">{animFps}</span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={20}
                  value={animFps}
                  onChange={(e) => setAnimFps(Number(e.target.value))}
                  className="w-full accent-orange-600"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer pt-3">
                <input
                  type="checkbox"
                  checked={animLoopForever}
                  onChange={(e) => setAnimLoopForever(e.target.checked)}
                  className="h-4 w-4 accent-orange-600"
                />
                <span>Repetição infinita</span>
              </label>
            </div>

            {/* Compliance status */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                {animCompliance.warnings.length === 0 ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span>Compatível com stickers 512×512 (≤10s)</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-4 w-4 text-amber-500" />
                    <span>Atenção às especificações</span>
                  </>
                )}
              </div>
              {animCompliance.warnings.map((w) => (
                <p key={w} className="text-[11px] text-amber-600 dark:text-amber-400">
                  {w}
                </p>
              ))}
              {lastAnimSize > 0 && (
                <p className="text-[11px] font-mono-tabular text-slate-500">
                  Último tamanho gerado: {formatBytes(lastAnimSize)}
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={isExportingAnim}
                onClick={() => handleExportAnimated('webp', false)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-orange-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-50 min-h-[42px]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>WebP</span>
              </button>
              <button
                type="button"
                disabled={isExportingAnim}
                onClick={() => handleExportAnimated('gif', false)}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 min-h-[42px]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>GIF</span>
              </button>
              <button
                type="button"
                disabled={isExportingAnim}
                onClick={() => handleExportAnimated('webp', true)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 dark:bg-slate-800 px-3 py-2.5 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-50 min-h-[42px]"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Guardar</span>
              </button>
            </div>
          </section>

          <section className="order-1 lg:order-2 lg:col-span-7 flex flex-col items-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6">
            <div className="mb-3 flex w-full items-center justify-between">
              <span className="text-xs font-mono-tabular text-slate-500">
                512 × 512 px · {(animDurationSec / animSpeed).toFixed(1)}s
              </span>
              <button
                type="button"
                onClick={() => setAnimPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
              >
                {animPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Reproduzir</span>
                  </>
                )}
              </button>
            </div>

            <div className="checkerboard-bg flex items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-800 p-6 w-full max-w-[420px] aspect-square">
              <canvas
                ref={animCanvasRef}
                width={STICKER_SIZE}
                height={STICKER_SIZE}
                data-testid="animated-sticker-canvas"
                className="h-full w-full"
              />
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 3: STICKER PACKS ==================== */}
      {activeTab === 'pacotes' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Create / Edit Pack */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <FolderPlus className="h-5 w-5 text-orange-600" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingPackId ? 'Editar Pacote' : 'Organizar Novo Pacote'}
              </h2>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="pack-name-input"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Nome do pacote
                </label>
                <input
                  id="pack-name-input"
                  type="text"
                  value={packName}
                  onChange={(e) => setPackName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="pack-author-input"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Autor
                </label>
                <input
                  id="pack-author-input"
                  type="text"
                  value={packAuthor}
                  onChange={(e) => setPackAuthor(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span>Seleccionar stickers guardados</span>
                <span className="font-mono-tabular">
                  {selectedPackStickerIds.length} / 30
                </span>
              </div>

              {savedStickers.length === 0 ? (
                <div className="mt-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-500">
                  Ainda não tens stickers guardados. Cria um sticker estático ou animado e clica em Guardar.
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-4 gap-2 max-h-64 overflow-y-auto p-1">
                  {savedStickers.map((stk) => {
                    const checked = selectedPackStickerIds.includes(stk.id);
                    return (
                      <button
                        key={stk.id}
                        type="button"
                        onClick={() =>
                          setSelectedPackStickerIds((prev) =>
                            checked
                              ? prev.filter((id) => id !== stk.id)
                              : prev.length < 30
                              ? [...prev, stk.id]
                              : prev
                          )
                        }
                        className={`relative aspect-square rounded-xl border p-1 checkerboard-bg ${
                          checked
                            ? 'border-orange-600 ring-2 ring-orange-500/40'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <img
                          src={stk.dataUrl}
                          alt={stk.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSavePack}
              className="w-full rounded-xl bg-orange-600 px-4 py-3 text-xs font-bold text-white hover:bg-orange-700 transition-colors"
            >
              {editingPackId ? 'Actualizar Pacote' : 'Guardar Pacote Localmente'}
            </button>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Nota transparente: os pacotes são exportados em formato ZIP (stickers 512×512 + ícone 96×96) prontos para importação em apps compatíveis. O FlowMeme não instala pacotes directamente no WhatsApp.
            </p>
          </section>

          {/* Saved Stickers & Packs List */}
          <section className="lg:col-span-7 space-y-6">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Os teus pacotes ({packs.length})
              </h2>
              {packs.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-center text-xs text-slate-500">
                  Nenhum pacote criado ainda.
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {packs.map((pk) => {
                    const items = savedStickers.filter((s) =>
                      pk.stickerIds.includes(s.id)
                    );
                    return (
                      <article
                        key={pk.id}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-xl border border-slate-200 dark:border-slate-700 checkerboard-bg overflow-hidden shrink-0 flex items-center justify-center">
                            {pk.trayIconDataUrl ? (
                              <img
                                src={pk.trayIconDataUrl}
                                alt={pk.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <Package className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {pk.name}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {pk.author} · {items.length} stickers
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleExportPackZip(pk)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600 min-h-[38px]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Exportar ZIP</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPackId(pk.id);
                              setPackName(pk.name);
                              setPackAuthor(pk.author);
                              setSelectedPackStickerIds(pk.stickerIds);
                            }}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[38px]"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            aria-label={`Eliminar pacote ${pk.name}`}
                            onClick={() =>
                              setDeleteTarget({
                                kind: 'pack',
                                id: pk.id,
                                name: pk.name,
                              })
                            }
                            className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 min-h-[38px]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Stickers guardados ({savedStickers.length})
              </h2>
              {savedStickers.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-center text-xs text-slate-500">
                  Os stickers que guardares aparecerão aqui.
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {savedStickers.map((stk) => (
                    <article
                      key={stk.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 flex flex-col gap-2"
                    >
                      <div className="aspect-square rounded-xl checkerboard-bg p-2">
                        <img
                          src={stk.dataUrl}
                          alt={stk.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                            {stk.name}
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono-tabular">
                            {stk.animated ? 'Animado' : 'Estático'} ·{' '}
                            {formatBytes(stk.sizeBytes)}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Usar sticker ${stk.name} em meme`}
                          onClick={() => router.push(`/editor?sticker=${stk.id}`)}
                          title="Usar no editor de memes"
                          className="p-1.5 text-slate-500 hover:text-orange-600"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar sticker ${stk.name}`}
                          onClick={() =>
                            setDeleteTarget({
                              kind: 'sticker',
                              id: stk.id,
                              name: stk.name,
                            })
                          }
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      <PostExportModal
        data={postExportData}
        onClose={() => setPostExportData(null)}
        onDownloadAgain={() => {
          if (postExportData) {
            triggerBlobDownload(postExportData.blob, postExportData.fileName);
          }
        }}
        onCreateAnother={() => {
          setPostExportData(null);
          if (!postExportIsAnimated) resetCutout();
        }}
        onSaveStickerToLibrary={
          postExportData && !postExportData.alreadySavedToLibrary
            ? async () => {
                const normalizedMime: SavedSticker['mimeType'] =
                  postExportData.mimeType === 'image/png'
                    ? 'image/png'
                    : postExportData.mimeType === 'image/gif'
                    ? 'image/gif'
                    : 'image/webp';
                await handleSaveExportedBlobToLibrary(
                  postExportData.blob,
                  postExportData.title,
                  postExportIsAnimated,
                  normalizedMime
                );
                setPostExportData((prev) =>
                  prev ? { ...prev, alreadySavedToLibrary: true } : null
                );
              }
            : undefined
        }
        onPrimaryCrossAction={() => {
          const data = postExportData;
          setPostExportData(null);
          if (!postExportIsAnimated) {
            handleUseStaticStickerIn('meme');
          } else if (data) {
            const fr = new FileReader();
            fr.onload = () => {
              if (stageImageForMeme(fr.result as string)) {
                router.push('/editor?from=stickers');
              }
            };
            fr.readAsDataURL(data.blob);
          }
        }}
        primaryCrossLabel="Usar no editor de memes"
        onSecondaryCrossAction={() => {
          setPostExportData(null);
          if (!postExportIsAnimated) {
            handleUseStaticStickerIn('video');
          } else {
            router.push('/video');
          }
        }}
        secondaryCrossLabel="Criar vídeo curto"
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Eliminar ${deleteTarget?.kind === 'pack' ? 'pacote' : 'sticker'}?`}
        message={`Tens a certeza que queres eliminar "${deleteTarget?.name || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
