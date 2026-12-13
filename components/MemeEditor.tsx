'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Camera,
  Copy,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Link2,
  Palette,
  Redo2,
  RotateCcw,
  Save,
  Share2,
  Smile,
  Shapes,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
  ArrowUp,
  ArrowDown,
  Film,
  X,
} from 'lucide-react';
import type {
  AspectPreset,
  EmojiLayer,
  ExportFormat,
  ImageLayer,
  MemeLayer,
  MemeProject,
  SavedSticker,
  ShapeKind,
  ShapeLayer,
  TemplateCategory,
  TextLayer,
} from '@/types/flowmeme';
import {
  computeCanvasDimensions,
  createHistory,
  hitTestLayers,
  pushHistory,
  redoHistory,
  undoHistory,
  validateImageFile,
  validateRemoteImageUrl,
  type HistoryState,
} from '@/lib/canvas-math';
import {
  drawMemeLayer,
  drawSelectionOverlay,
  preloadLayerImage,
} from '@/lib/canvas-render';
import {
  getTemplateByIdOrSlug,
  MEME_TEMPLATES,
  renderPanelTemplateToDataUrl,
  TEMPLATE_CATEGORIES,
} from '@/lib/templates-data';
import {
  getProject,
  getSticker,
  listStickers,
  recordRecentTemplateId,
  saveProject,
} from '@/lib/storage';
import {
  consumePendingMemeImage,
  stageImageForSticker,
  stageImageForVideo,
} from '@/lib/studio-bridge';
import { trackStudioEvent } from '@/lib/analytics';
import {
  PostExportModal,
  type PostExportData,
} from '@/components/PostExportModal';

const FONT_OPTIONS = [
  { label: 'Impact (Clássica)', value: 'Impact' },
  { label: 'Bricolage Display', value: 'Bricolage Grotesque' },
  { label: 'Jakarta Sans', value: 'Plus Jakarta Sans' },
  { label: 'Arial Black', value: 'Arial Black' },
  { label: 'Georgia Serif', value: 'Georgia' },
  { label: 'JetBrains Mono', value: 'JetBrains Mono' },
];

const EMOJI_PALETTE = [
  '😂', '😭', '🔥', '💀', '👀', '🙌',
  '🇦🇴', '💸', '❤️', '😤', '🤔', '👏',
  '⚡', '🎉', '😎', '🫠', '🤦', '🚀',
  '👑', '💣', '🥶', '🤡', '💯', '☕',
];

const BG_PRESETS = [
  '#0F172A',
  '#FFFFFF',
  '#EA580C',
  '#DC2626',
  '#16A34A',
  '#2563EB',
  '#FACC15',
  '#18181B',
];

type ToolTab = 'imagem' | 'texto' | 'elementos' | 'camadas' | 'modelos';

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function MemeEditor() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const templateParam = searchParams.get('template');
  const projectParam = searchParams.get('project');
  const stickerParam = searchParams.get('sticker');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [projectId, setProjectId] = useState<string>(() => uid('meme'));
  const [title, setTitle] = useState('Novo Meme');
  const [canvasWidth, setCanvasWidth] = useState(1080);
  const [canvasHeight, setCanvasHeight] = useState(1080);
  const [backgroundColor, setBackgroundColor] = useState('#0F172A');
  const [imageSrc, setImageSrc] = useState<string>('');
  const [aspectPreset, setAspectPreset] = useState<AspectPreset>('original');

  const [history, setHistory] = useState<HistoryState<MemeLayer[]>>(() =>
    createHistory<MemeLayer[]>([
      {
        id: uid('txt'),
        type: 'text',
        text: 'TEXTO NO TOPO',
        x: 540,
        y: 110,
        width: 900,
        height: 90,
        rotation: 0,
        opacity: 1,
        visible: true,
        fontFamily: 'Impact',
        fontSize: 58,
        fontWeight: '900',
        color: '#FFFFFF',
        strokeColor: '#000000',
        strokeWidth: 7,
        shadowBlur: 4,
        align: 'center',
        uppercase: true,
      },
      {
        id: uid('txt'),
        type: 'text',
        text: 'TEXTO EM BAIXO',
        x: 540,
        y: 970,
        width: 900,
        height: 90,
        rotation: 0,
        opacity: 1,
        visible: true,
        fontFamily: 'Impact',
        fontSize: 58,
        fontWeight: '900',
        color: '#FFFFFF',
        strokeColor: '#000000',
        strokeWidth: 7,
        shadowBlur: 4,
        align: 'center',
        uppercase: true,
      },
    ])
  );

  const layers = history.present;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ToolTab>('texto');
  const [zoom, setZoom] = useState(1);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // URL import modal / state
  const [urlInput, setUrlInput] = useState('');
  const [showUrlModal, setShowUrlModal] = useState(false);

  // Camera modal
  const [showCameraModal, setShowCameraModal] = useState(false);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Export modal & Post-Export completion flow
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [exportQuality, setExportQuality] = useState(92);
  const [exportScale, setExportScale] = useState<number>(1);
  const [isExporting, setIsExporting] = useState(false);
  const [postExportData, setPostExportData] = useState<PostExportData | null>(null);
  const [savedStickers, setSavedStickers] = useState<SavedSticker[]>([]);

  // Templates filter inside editor
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateCategory, setTemplateCategory] = useState<TemplateCategory | 'Todas'>('Todas');

  // Dragging layer on canvas
  const dragStateRef = useRef<{
    active: boolean;
    layerId: string;
    offsetX: number;
    offsetY: number;
    moved: boolean;
    startLayers: MemeLayer[];
  } | null>(null);

  const [draftLayers, setDraftLayers] = useState<MemeLayer[] | null>(null);
  const activeLayers = draftLayers ?? layers;
  const selectedLayer = activeLayers.find((l) => l.id === selectedId) || null;

  const commitLayers = useCallback((nextLayers: MemeLayer[]) => {
    setHistory((prev) => pushHistory(prev, nextLayers));
  }, []);

  const updateLayerImmediate = useCallback(
    (id: string, patch: Partial<MemeLayer>) => {
      const next = layers.map((l) =>
        l.id === id ? ({ ...l, ...patch } as MemeLayer) : l
      );
      commitLayers(next);
    },
    [layers, commitLayers]
  );

  // Load saved stickers for Elements panel
  useEffect(() => {
    let active = true;
    listStickers().then((items) => {
      if (active) setSavedStickers(items);
    });
    return () => {
      active = false;
    };
  }, []);

  // Cleanup preview ObjectURL when PostExportModal closes/changes
  useEffect(() => {
    const currentUrl = postExportData?.previewUrl;
    return () => {
      if (currentUrl && currentUrl.startsWith('blob:')) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [postExportData]);

  // Load initial template, saved project, sticker overlay, or studio handoff
  useEffect(() => {
    let cancelled = false;

    async function loadFromParams() {
      if (projectParam) {
        const saved = await getProject(projectParam);
        if (saved && !cancelled) {
          setProjectId(saved.id);
          setTitle(saved.title);
          setCanvasWidth(saved.canvasWidth);
          setCanvasHeight(saved.canvasHeight);
          setBackgroundColor(saved.backgroundColor);
          setImageSrc(saved.imageDataUrl || '');
          setHistory(createHistory(saved.layers));
          setSelectedId(saved.layers[0]?.id || null);
          return;
        }
      }

      const pendingImage = consumePendingMemeImage();
      if (pendingImage && !cancelled) {
        const topLayer: TextLayer = {
          id: uid('txt'),
          type: 'text',
          text: 'LEGENDA DO TOPO',
          x: 540,
          y: 110,
          width: 900,
          height: 90,
          rotation: 0,
          opacity: 1,
          visible: true,
          fontFamily: 'Impact',
          fontSize: 56,
          fontWeight: '900',
          color: '#FFFFFF',
          strokeColor: '#000000',
          strokeWidth: 7,
          shadowBlur: 4,
          align: 'center',
          uppercase: true,
        };
        setTitle('Meme do Estúdio');
        setCanvasWidth(1080);
        setCanvasHeight(1080);
        setImageSrc(pendingImage);
        setHistory(createHistory([topLayer]));
        setSelectedId(topLayer.id);
        setStatusMessage('Imagem recebida para criar meme.');
        return;
      }

      if (templateParam) {
        const tpl = getTemplateByIdOrSlug(templateParam);
        if (tpl && !cancelled) {
          const src = tpl.imageUrl || renderPanelTemplateToDataUrl(tpl);
          const tplLayers: MemeLayer[] = tpl.defaultLayers.map((dl) => ({
            ...dl,
            id: uid('txt'),
          }));
          setTitle(tpl.title);
          setCanvasWidth(tpl.width);
          setCanvasHeight(tpl.height);
          setImageSrc(src);
          setHistory(createHistory(tplLayers));
          setSelectedId(tplLayers[0]?.id || null);
          recordRecentTemplateId(tpl.id).catch(() => undefined);
          trackStudioEvent({
            event: 'template_used',
            route: '/editor',
            tool: 'meme',
            templateId: tpl.id,
          });
          return;
        }
      }

      if (stickerParam) {
        const stk = await getSticker(stickerParam);
        if (stk && !cancelled) {
          const stickerLayer: ImageLayer = {
            id: uid('img'),
            type: 'image',
            src: stk.dataUrl,
            label: stk.name,
            x: 540,
            y: 540,
            width: 360,
            height: 360,
            rotation: 0,
            opacity: 1,
            visible: true,
          };
          const captionLayer: TextLayer = {
            id: uid('txt'),
            type: 'text',
            text: 'QUANDO O STICKER VIRAR MEME',
            x: 540,
            y: 120,
            width: 920,
            height: 90,
            rotation: 0,
            opacity: 1,
            visible: true,
            fontFamily: 'Impact',
            fontSize: 52,
            fontWeight: '900',
            color: '#FFFFFF',
            strokeColor: '#000000',
            strokeWidth: 7,
            shadowBlur: 4,
            align: 'center',
            uppercase: true,
          };
          preloadLayerImage(stk.dataUrl);
          setTitle(stk.name);
          setCanvasWidth(1080);
          setCanvasHeight(1080);
          setBackgroundColor('#0F172A');
          setImageSrc('');
          setHistory(createHistory([stickerLayer, captionLayer]));
          setSelectedId(stickerLayer.id);
          setStatusMessage(`Sticker "${stk.name}" adicionado ao canvas.`);
          return;
        }
      }

      // Default: load first popular template if nothing specified
      if (!templateParam && !projectParam && !stickerParam && !cancelled) {
        const defaultTpl = MEME_TEMPLATES[0];
        if (defaultTpl) {
          const src = defaultTpl.imageUrl || renderPanelTemplateToDataUrl(defaultTpl);
          const tplLayers: MemeLayer[] = defaultTpl.defaultLayers.map((dl) => ({
            ...dl,
            id: uid('txt'),
          }));
          setTitle(defaultTpl.title);
          setCanvasWidth(defaultTpl.width);
          setCanvasHeight(defaultTpl.height);
          setImageSrc(src);
          setHistory(createHistory(tplLayers));
          setSelectedId(tplLayers[0]?.id || null);
        }
      }
    }

    loadFromParams();
    return () => {
      cancelled = true;
    };
  }, [templateParam, projectParam, stickerParam]);

  const drawScene = useCallback(
    (includeSelection = true) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvasWidth, canvasHeight);
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      const img = loadedImageRef.current;
      if (img && img.complete && img.naturalWidth > 0) {
        // Fit image nicely (cover/contain balanced: contain inside canvas to avoid cutting off faces)
        const scale = Math.min(
          canvasWidth / img.naturalWidth,
          canvasHeight / img.naturalHeight
        );
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;
        const dx = (canvasWidth - drawW) / 2;
        const dy = (canvasHeight - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
      }

      const layersToDraw = draftLayers ?? layers;
      for (const layer of layersToDraw) {
        drawMemeLayer(ctx, layer, () => {
          const c = canvasRef.current;
          if (!c) return;
          const cCtx = c.getContext('2d');
          if (!cCtx) return;
          drawMemeLayer(cCtx, layer);
        });
      }

      if (includeSelection && selectedId) {
        const sel = layersToDraw.find((l) => l.id === selectedId);
        if (sel && sel.visible) {
          drawSelectionOverlay(ctx, sel);
        }
      }
    },
    [canvasWidth, canvasHeight, backgroundColor, layers, draftLayers, selectedId]
  );

  // Load HTMLImageElement whenever imageSrc changes
  useEffect(() => {
    if (!imageSrc) {
      loadedImageRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImageRef.current = img;
      drawScene(false);
    };
    img.onerror = () => {
      loadedImageRef.current = null;
      setErrorMessage(
        'Não foi possível carregar a imagem (verifique permissões CORS do endereço).'
      );
    };
    img.src = imageSrc;
  }, [imageSrc, drawScene]);

  useEffect(() => {
    drawScene(true);
  }, [drawScene]);

  // Auto-save locally (debounced 1.2s)
  useEffect(() => {
    const timer = setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      // Generate small thumbnail without selection box
      drawScene(false);
      let thumb = '';
      try {
        thumb = canvas.toDataURL('image/jpeg', 0.55);
      } catch {
        thumb = '';
      }
      drawScene(true);

      const project: MemeProject = {
        id: projectId,
        title: title.trim() || 'Meme sem título',
        kind: 'meme',
        canvasWidth,
        canvasHeight,
        backgroundColor,
        imageDataUrl: imageSrc,
        layers,
        thumbnailDataUrl: thumb,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      saveProject(project).catch(() => undefined);
    }, 1200);

    return () => clearTimeout(timer);
  }, [projectId, title, canvasWidth, canvasHeight, backgroundColor, imageSrc, layers, drawScene]);

  // Keyboard shortcuts (Ctrl+Z / Ctrl+Y / Delete)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          setHistory((h) => redoHistory(h));
        } else {
          setHistory((h) => undoHistory(h));
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        setHistory((h) => redoHistory(h));
      } else if (e.key === 'Delete' && selectedId) {
        commitLayers(layers.filter((l) => l.id !== selectedId));
        setSelectedId(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, layers, commitLayers]);

  // Helper: convert pointer event to canvas coordinate space
  const getCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvasWidth / rect.width;
    const scaleY = canvasHeight / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    const hit = hitTestLayers(layers, pt.x, pt.y);
    if (hit) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setSelectedId(hit.id);
      if (hit.type === 'text') setActiveTab('texto');
      else setActiveTab('elementos');

      dragStateRef.current = {
        active: true,
        layerId: hit.id,
        offsetX: pt.x - hit.x,
        offsetY: pt.y - hit.y,
        moved: false,
        startLayers: layers,
      };
    } else {
      setSelectedId(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !drag.active) return;
    const pt = getCanvasPoint(e.clientX, e.clientY);

    let nextX = Math.round(pt.x - drag.offsetX);
    let nextY = Math.round(pt.y - drag.offsetY);

    // Subtle snap to canvas center
    if (Math.abs(nextX - canvasWidth / 2) < 16) nextX = Math.round(canvasWidth / 2);
    if (Math.abs(nextY - canvasHeight / 2) < 16) nextY = Math.round(canvasHeight / 2);

    drag.moved = true;
    const next = drag.startLayers.map((l) =>
      l.id === drag.layerId ? ({ ...l, x: nextX, y: nextY } as MemeLayer) : l
    );
    setDraftLayers(next);
  };

  const handlePointerUp = () => {
    const drag = dragStateRef.current;
    if (!drag) return;
    if (drag.moved && draftLayers) {
      commitLayers(draftLayers);
    }
    dragStateRef.current = null;
    setDraftLayers(null);
  };

  const handleImageFile = (file: File) => {
    setErrorMessage(null);
    const validation = validateImageFile(file);
    if (!validation.ok) {
      setErrorMessage(validation.error || 'Ficheiro inválido.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const probe = new Image();
      probe.onload = () => {
        if (aspectPreset === 'original') {
          const dims = computeCanvasDimensions(
            'original',
            probe.naturalWidth,
            probe.naturalHeight
          );
          setCanvasWidth(dims.width);
          setCanvasHeight(dims.height);
        }
        setImageSrc(dataUrl);
        setStatusMessage('Imagem carregada com sucesso.');
      };
      probe.onerror = () => {
        setErrorMessage('Não foi possível ler a imagem seleccionada.');
      };
      probe.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageFile(file);
  };

  const handleImportUrl = () => {
    setErrorMessage(null);
    const check = validateRemoteImageUrl(urlInput);
    if (!check.ok) {
      setErrorMessage(check.error || 'URL inválido.');
      return;
    }
    setImageSrc(urlInput.trim());
    setShowUrlModal(false);
    setUrlInput('');
    setStatusMessage('Imagem importada por URL.');
  };

  const openCamera = async () => {
    setErrorMessage(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage('A câmara não é suportada neste navegador.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
      });
      mediaStreamRef.current = stream;
      setShowCameraModal(true);
      requestAnimationFrame(() => {
        if (videoPreviewRef.current) {
          videoPreviewRef.current.srcObject = stream;
        }
      });
    } catch {
      setErrorMessage('Permissão da câmara recusada ou dispositivo indisponível.');
    }
  };

  const closeCamera = () => {
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    setShowCameraModal(false);
  };

  const captureFromCamera = () => {
    const vid = videoPreviewRef.current;
    if (!vid) return;
    const temp = document.createElement('canvas');
    temp.width = vid.videoWidth || 720;
    temp.height = vid.videoHeight || 720;
    const ctx = temp.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(vid, 0, 0, temp.width, temp.height);
    const dataUrl = temp.toDataURL('image/png');
    const dims = computeCanvasDimensions('original', temp.width, temp.height);
    setCanvasWidth(dims.width);
    setCanvasHeight(dims.height);
    setImageSrc(dataUrl);
    closeCamera();
    setStatusMessage('Foto capturada da câmara!');
  };

  const addTextLayer = () => {
    const layer: TextLayer = {
      id: uid('txt'),
      type: 'text',
      text: 'NOVO TEXTO',
      x: Math.round(canvasWidth / 2),
      y: Math.round(canvasHeight / 2),
      width: Math.round(canvasWidth * 0.8),
      height: 84,
      rotation: 0,
      opacity: 1,
      visible: true,
      fontFamily: 'Impact',
      fontSize: 54,
      fontWeight: '900',
      color: '#FFFFFF',
      strokeColor: '#000000',
      strokeWidth: 7,
      shadowBlur: 4,
      align: 'center',
      uppercase: true,
    };
    commitLayers([...layers, layer]);
    setSelectedId(layer.id);
    setActiveTab('texto');
  };

  const addEmojiLayer = (emoji: string) => {
    const layer: EmojiLayer = {
      id: uid('emoji'),
      type: 'emoji',
      emoji,
      size: 110,
      x: Math.round(canvasWidth / 2),
      y: Math.round(canvasHeight / 2),
      width: 120,
      height: 120,
      rotation: 0,
      opacity: 1,
      visible: true,
    };
    commitLayers([...layers, layer]);
    setSelectedId(layer.id);
  };

  const addShapeLayer = (shape: ShapeKind) => {
    const layer: ShapeLayer = {
      id: uid('shape'),
      type: 'shape',
      shape,
      x: Math.round(canvasWidth / 2),
      y: Math.round(canvasHeight / 2),
      width: 220,
      height: shape === 'censor' ? 64 : 160,
      rotation: 0,
      opacity: 0.95,
      visible: true,
      fillColor: shape === 'bubble' ? '#FFFFFF' : '#EA580C',
      strokeColor: '#0F172A',
      strokeWidth: 4,
    };
    commitLayers([...layers, layer]);
    setSelectedId(layer.id);
  };

  const addImageLayer = (src: string, label: string) => {
    preloadLayerImage(src);
    const size = Math.min(280, Math.round(Math.min(canvasWidth, canvasHeight) * 0.32));
    const layer: ImageLayer = {
      id: uid('img'),
      type: 'image',
      src,
      label,
      x: Math.round(canvasWidth / 2),
      y: Math.round(canvasHeight / 2),
      width: size,
      height: size,
      rotation: 0,
      opacity: 1,
      visible: true,
    };
    commitLayers([...layers, layer]);
    setSelectedId(layer.id);
    setActiveTab('elementos');
    setStatusMessage(`Sticker "${label}" adicionado ao meme.`);
  };

  const duplicateLayer = (layer: MemeLayer) => {
    const copy: MemeLayer = {
      ...layer,
      id: uid(layer.type),
      x: layer.x + 28,
      y: layer.y + 28,
    };
    commitLayers([...layers, copy]);
    setSelectedId(copy.id);
  };

  const moveLayerOrder = (id: string, dir: 'up' | 'down') => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const targetIdx = dir === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= layers.length) return;
    const next = [...layers];
    const [removed] = next.splice(idx, 1);
    next.splice(targetIdx, 0, removed);
    commitLayers(next);
  };

  const handleSaveNow = async () => {
    drawScene(false);
    let thumb = '';
    try {
      thumb = canvasRef.current?.toDataURL('image/jpeg', 0.6) || '';
    } catch {
      thumb = '';
    }
    drawScene(true);

    await saveProject({
      id: projectId,
      title: title.trim() || 'Meme sem título',
      kind: 'meme',
      canvasWidth,
      canvasHeight,
      backgroundColor,
      imageDataUrl: imageSrc,
      layers,
      thumbnailDataUrl: thumb,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setStatusMessage('Projecto guardado localmente!');
  };

  const renderExportCanvas = (): HTMLCanvasElement => {
    const outW = Math.round(canvasWidth * exportScale);
    const outH = Math.round(canvasHeight * exportScale);
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível.');

    ctx.scale(exportScale, exportScale);
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const img = loadedImageRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      const scale = Math.min(
        canvasWidth / img.naturalWidth,
        canvasHeight / img.naturalHeight
      );
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      ctx.drawImage(
        img,
        (canvasWidth - drawW) / 2,
        (canvasHeight - drawH) / 2,
        drawW,
        drawH
      );
    }

    for (const layer of layers) {
      drawMemeLayer(ctx, layer);
    }
    return out;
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

  const handleExportDownload = async (shareInstead = false) => {
    setIsExporting(true);
    setErrorMessage(null);
    try {
      // Ensure any ImageLayer stickers are loaded before offscreen render
      await Promise.all(
        layers
          .filter((l): l is ImageLayer => l.type === 'image' && l.visible)
          .map(
            (l) =>
              new Promise<void>((resolve) => {
                const img = preloadLayerImage(l.src, () => resolve());
                if (!img || img.complete) resolve();
              })
          )
      );

      const outCanvas = renderExportCanvas();
      const mime =
        exportFormat === 'png'
          ? 'image/png'
          : exportFormat === 'jpeg'
          ? 'image/jpeg'
          : 'image/webp';

      const blob = await new Promise<Blob | null>((resolve) =>
        outCanvas.toBlob(
          (b) => resolve(b),
          mime,
          exportFormat === 'png' ? undefined : exportQuality / 100
        )
      );

      if (!blob) {
        throw new Error(
          'Falha ao gerar o ficheiro. Se importaste uma imagem de outro site sem CORS, tenta descarregar a imagem e carregá-la do teu dispositivo.'
        );
      }

      const safeName = (title || 'flowmeme')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/gi, '-');
      const ext = exportFormat === 'jpeg' ? 'jpg' : exportFormat;
      const fileName = `${safeName}.${ext}`;

      if (shareInstead && navigator.share) {
        const file = new File([blob], fileName, { type: mime });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: title || 'FlowMeme',
          });
          trackStudioEvent({
            event: 'share_click',
            route: '/editor',
            tool: 'meme',
            format: ext,
          });
          setShowExportModal(false);
          setStatusMessage('Partilhado com sucesso!');
          return;
        }
      }

      triggerBlobDownload(blob, fileName);
      trackStudioEvent({
        event: 'meme_export',
        route: '/editor',
        tool: 'meme',
        format: ext,
      });

      const previewUrl = URL.createObjectURL(blob);
      setPostExportData({
        kind: 'meme',
        title: title || 'Meme FlowMeme',
        fileName,
        mimeType: mime,
        sizeBytes: blob.size,
        previewUrl,
        blob,
      });
      setShowExportModal(false);
      setStatusMessage(`Exportado como ${fileName}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao exportar meme.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const getComposedPngDataUrl = (): string => {
    drawScene(false);
    const dataUrl = canvasRef.current?.toDataURL('image/png') || '';
    drawScene(true);
    return dataUrl;
  };

  const handleSendToSticker = () => {
    try {
      const dataUrl = getComposedPngDataUrl();
      if (dataUrl && stageImageForSticker(dataUrl)) {
        trackStudioEvent({
          event: 'studio_transition',
          route: '/editor',
          tool: 'meme',
          format: 'sticker',
        });
        router.push('/stickers');
      }
    } catch {
      setErrorMessage(
        'Não foi possível transferir a imagem por restrições CORS do ficheiro externo.'
      );
    }
  };

  const handleSendToVideo = () => {
    try {
      const dataUrl = getComposedPngDataUrl();
      if (dataUrl && stageImageForVideo(dataUrl)) {
        trackStudioEvent({
          event: 'studio_transition',
          route: '/editor',
          tool: 'meme',
          format: 'video',
        });
        router.push('/video?from=editor');
      }
    } catch {
      setErrorMessage(
        'Não foi possível transferir a imagem por restrições CORS do ficheiro externo.'
      );
    }
  };

  const handleCreateAnotherMeme = () => {
    setPostExportData(null);
    setProjectId(uid('meme'));
    setSelectedId(null);
    setActiveTab('modelos');
    setStatusMessage('Pronto para um novo meme! Escolhe um modelo ou carrega uma imagem.');
  };

  const handleApplyTemplate = (tplId: string) => {
    const tpl = MEME_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    const src = tpl.imageUrl || renderPanelTemplateToDataUrl(tpl);
    const tplLayers: MemeLayer[] = tpl.defaultLayers.map((dl) => ({
      ...dl,
      id: uid('txt'),
    }));
    setTitle(tpl.title);
    setCanvasWidth(tpl.width);
    setCanvasHeight(tpl.height);
    setImageSrc(src);
    setHistory(createHistory(tplLayers));
    setSelectedId(tplLayers[0]?.id || null);
    recordRecentTemplateId(tpl.id).catch(() => undefined);
    setStatusMessage(`Modelo "${tpl.title}" carregado.`);
  };

  const filteredTemplates = MEME_TEMPLATES.filter((t) => {
    const matchesCat =
      templateCategory === 'Todas' || t.category === templateCategory;
    const q = templateSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 space-y-4">
      {/* Top Studio Bar */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:px-4">
        <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto">
          <label htmlFor="meme-title-input" className="sr-only">
            Nome do projecto
          </label>
          <input
            id="meme-title-input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nome do meme"
            className="w-full sm:w-56 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setHistory((h) => undoHistory(h))}
            disabled={history.past.length === 0}
            aria-label="Desfazer alteração"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setHistory((h) => redoHistory(h))}
            disabled={history.future.length === 0}
            aria-label="Refazer alteração"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className="hidden sm:flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-2 h-10">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.15).toFixed(2)))}
              aria-label="Reduzir zoom"
              className="p-1 text-slate-600 dark:text-slate-300 hover:text-orange-600"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="w-11 text-center text-xs font-mono-tabular font-medium">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
              aria-label="Aumentar zoom"
              className="p-1 text-slate-600 dark:text-slate-300 hover:text-orange-600"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Repor zoom 100%"
              className="p-1 text-slate-500 hover:text-orange-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleSaveNow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
          >
            <Save className="h-4 w-4" />
            <span className="hidden sm:inline">Guardar</span>
          </button>

          <button
            type="button"
            onClick={handleSendToSticker}
            className="hidden lg:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
          >
            <Sparkles className="h-4 w-4 text-orange-500" />
            <span>Virar Sticker</span>
          </button>

          <button
            type="button"
            onClick={handleSendToVideo}
            className="hidden xl:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
          >
            <Film className="h-4 w-4 text-orange-500" />
            <span>Criar Vídeo</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-orange-700 transition-colors min-h-[40px]"
          >
            <Download className="h-4 w-4" />
            <span>Exportar</span>
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Fechar aviso"
            className="p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {statusMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Fechar notificação"
            className="p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Studio Split Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        {/* Left/Bottom Tool Selector + Panel (on Desktop col-span-4, on Mobile order-2) */}
        <section
          aria-label="Ferramentas do editor"
          className="order-2 lg:order-1 lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
        >
          {/* Tool Tabs */}
          <div className="grid grid-cols-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50">
            {(
              [
                { id: 'texto', label: 'Texto', icon: Type },
                { id: 'imagem', label: 'Imagem', icon: ImageIcon },
                { id: 'elementos', label: 'Emojis', icon: Smile },
                { id: 'camadas', label: 'Camadas', icon: Layers },
                { id: 'modelos', label: 'Modelos', icon: Shapes },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors min-h-[52px] ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 border-b-2 border-orange-600'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 space-y-4 max-h-[620px] overflow-y-auto">
            {/* TAB: TEXTO */}
            {activeTab === 'texto' && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={addTextLayer}
                  className="w-full rounded-xl bg-slate-900 dark:bg-orange-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-600 dark:hover:bg-orange-700 transition-colors min-h-[42px]"
                >
                  + Adicionar Novo Texto
                </button>

                {selectedLayer && selectedLayer.type === 'text' ? (
                  <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                    <div>
                      <label
                        htmlFor="layer-text-content"
                        className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                      >
                        Conteúdo do texto
                      </label>
                      <textarea
                        id="layer-text-content"
                        rows={2}
                        value={selectedLayer.text}
                        onChange={(e) =>
                          updateLayerImmediate(selectedLayer.id, {
                            text: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="layer-font-family"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                        >
                          Fonte
                        </label>
                        <select
                          id="layer-font-family"
                          value={selectedLayer.fontFamily}
                          onChange={(e) =>
                            updateLayerImmediate(selectedLayer.id, {
                              fontFamily: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
                        >
                          {FONT_OPTIONS.map((f) => (
                            <option key={f.value} value={f.value}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="layer-font-weight"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                        >
                          Espessura
                        </label>
                        <select
                          id="layer-font-weight"
                          value={selectedLayer.fontWeight}
                          onChange={(e) =>
                            updateLayerImmediate(selectedLayer.id, {
                              fontWeight: e.target.value as TextLayer['fontWeight'],
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
                        >
                          <option value="400">Normal (400)</option>
                          <option value="600">SemiBold (600)</option>
                          <option value="700">Negrito (700)</option>
                          <option value="900">Extra Forte (900)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <label htmlFor="text-size-range">Tamanho</label>
                        <span className="font-mono-tabular">
                          {selectedLayer.fontSize}px
                        </span>
                      </div>
                      <input
                        id="text-size-range"
                        type="range"
                        min={18}
                        max={120}
                        value={selectedLayer.fontSize}
                        onChange={(e) =>
                          updateLayerImmediate(selectedLayer.id, {
                            fontSize: Number(e.target.value),
                            height: Math.round(Number(e.target.value) * 1.45),
                          })
                        }
                        className="mt-1 w-full accent-orange-600"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="text-color-input"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                        >
                          Cor do texto
                        </label>
                        <input
                          id="text-color-input"
                          type="color"
                          value={selectedLayer.color}
                          onChange={(e) =>
                            updateLayerImmediate(selectedLayer.id, {
                              color: e.target.value,
                            })
                          }
                          className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="stroke-color-input"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                        >
                          Cor do contorno
                        </label>
                        <input
                          id="stroke-color-input"
                          type="color"
                          value={selectedLayer.strokeColor}
                          onChange={(e) =>
                            updateLayerImmediate(selectedLayer.id, {
                              strokeColor: e.target.value,
                            })
                          }
                          className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <label htmlFor="stroke-width-range">Contorno</label>
                          <span className="font-mono-tabular">
                            {selectedLayer.strokeWidth}px
                          </span>
                        </div>
                        <input
                          id="stroke-width-range"
                          type="range"
                          min={0}
                          max={16}
                          value={selectedLayer.strokeWidth}
                          onChange={(e) =>
                            updateLayerImmediate(selectedLayer.id, {
                              strokeWidth: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full accent-orange-600"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <label htmlFor="shadow-blur-range">Sombra</label>
                          <span className="font-mono-tabular">
                            {selectedLayer.shadowBlur}px
                          </span>
                        </div>
                        <input
                          id="shadow-blur-range"
                          type="range"
                          min={0}
                          max={20}
                          value={selectedLayer.shadowBlur}
                          onChange={(e) =>
                            updateLayerImmediate(selectedLayer.id, {
                              shadowBlur: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full accent-orange-600"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 p-1">
                        {(['left', 'center', 'right'] as const).map((al) => (
                          <button
                            key={al}
                            type="button"
                            onClick={() =>
                              updateLayerImmediate(selectedLayer.id, { align: al })
                            }
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              selectedLayer.align === al
                                ? 'bg-orange-600 text-white'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {al === 'left' ? 'Esq.' : al === 'center' ? 'Centro' : 'Dir.'}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          updateLayerImmediate(selectedLayer.id, {
                            uppercase: !selectedLayer.uppercase,
                          })
                        }
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                          selectedLayer.uppercase
                            ? 'border-orange-500 bg-orange-500/10 text-orange-600 dark:text-orange-400'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        MAIÚSCULAS
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <label htmlFor="text-rotation-range">Rotação</label>
                        <span className="font-mono-tabular">
                          {selectedLayer.rotation}°
                        </span>
                      </div>
                      <input
                        id="text-rotation-range"
                        type="range"
                        min={-180}
                        max={180}
                        value={selectedLayer.rotation}
                        onChange={(e) =>
                          updateLayerImmediate(selectedLayer.id, {
                            rotation: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full accent-orange-600"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Toca num texto no canvas para editar fonte, cor, contorno e rotação, ou adiciona um novo texto acima.
                  </p>
                )}
              </div>
            )}

            {/* TAB: IMAGEM E FUNDO */}
            {activeTab === 'imagem' && (
              <div className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageFile(file);
                  }}
                />

                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-orange-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-600 dark:hover:bg-orange-700 min-h-[42px]"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Carregar Imagem do Dispositivo</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setShowUrlModal(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
                    >
                      <Link2 className="h-4 w-4" />
                      <span>Por URL</span>
                    </button>
                    <button
                      type="button"
                      onClick={openCamera}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
                    >
                      <Camera className="h-4 w-4" />
                      <span>Usar Câmara</span>
                    </button>
                  </div>

                  {imageSrc && (
                    <button
                      type="button"
                      onClick={() => setImageSrc('')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Remover Imagem (Usar Fundo Sólido)
                    </button>
                  )}
                </div>

                {/* Aspect Ratio */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                  <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Proporção do Canvas
                  </span>
                  <div className="mt-2 grid grid-cols-5 gap-1.5">
                    {(['original', '1:1', '4:5', '16:9', '9:16'] as const).map(
                      (ratio) => (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => {
                            setAspectPreset(ratio);
                            const dims = computeCanvasDimensions(
                              ratio,
                              loadedImageRef.current?.naturalWidth || 1080,
                              loadedImageRef.current?.naturalHeight || 1080
                            );
                            setCanvasWidth(dims.width);
                            setCanvasHeight(dims.height);
                          }}
                          className={`rounded-lg py-2 text-[11px] font-semibold transition-colors ${
                            aspectPreset === ratio
                              ? 'bg-orange-600 text-white'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {ratio === 'original' ? 'Auto' : ratio}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Solid Background Color */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <Palette className="h-3.5 w-3.5" />
                      Cor de fundo sólida
                    </span>
                    <input
                      type="color"
                      aria-label="Cor de fundo personalizada"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="h-7 w-10 cursor-pointer rounded border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {BG_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Definir fundo ${hex}`}
                        onClick={() => setBackgroundColor(hex)}
                        style={{ backgroundColor: hex }}
                        className={`h-7 w-7 rounded-full border-2 ${
                          backgroundColor === hex
                            ? 'border-orange-500 scale-110'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: EMOJIS & FORMAS */}
            {activeTab === 'elementos' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Adicionar Emoji
                  </h3>
                  <div className="mt-2 grid grid-cols-6 gap-1.5">
                    {EMOJI_PALETTE.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => addEmojiLayer(em)}
                        className="flex h-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-xl hover:border-orange-500 transition-colors"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Formas e Elementos
                  </h3>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(
                      [
                        { kind: 'bubble', label: 'Balão de Fala' },
                        { kind: 'arrow', label: 'Seta' },
                        { kind: 'rect', label: 'Rectângulo' },
                        { kind: 'circle', label: 'Círculo' },
                        { kind: 'star', label: 'Estrela' },
                        { kind: 'censor', label: 'Barra Censura' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.kind}
                        type="button"
                        onClick={() => addShapeLayer(s.kind)}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-orange-500 transition-colors min-h-[40px]"
                      >
                        + {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Stickers Guardados ({savedStickers.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => router.push('/stickers')}
                      className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline"
                    >
                      Criar sticker
                    </button>
                  </div>
                  {savedStickers.length === 0 ? (
                    <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Guarda stickers no Estúdio de Stickers para os inserires aqui por cima dos teus memes.
                    </p>
                  ) : (
                    <div className="mt-2 grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-1">
                      {savedStickers.map((stk) => (
                        <button
                          key={stk.id}
                          type="button"
                          onClick={() => addImageLayer(stk.dataUrl, stk.name)}
                          title={`Inserir sticker ${stk.name}`}
                          className="aspect-square rounded-xl border border-slate-200 dark:border-slate-700 p-1 checkerboard-bg hover:border-orange-500 transition-colors"
                        >
                          <img
                            src={stk.dataUrl}
                            alt={stk.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedLayer && selectedLayer.type !== 'text' && (
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-3">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-white">
                      Ajustar elemento seleccionado
                    </h4>

                    {selectedLayer.type === 'image' && (
                      <>
                        <div>
                          <div className="flex justify-between text-xs">
                            <label htmlFor="sticker-layer-size">Tamanho do Sticker</label>
                            <span className="font-mono-tabular">
                              {selectedLayer.width}px
                            </span>
                          </div>
                          <input
                            id="sticker-layer-size"
                            type="range"
                            min={64}
                            max={860}
                            value={selectedLayer.width}
                            onChange={(e) => {
                              const sz = Number(e.target.value);
                              updateLayerImmediate(selectedLayer.id, {
                                width: sz,
                                height: sz,
                              });
                            }}
                            className="mt-1 w-full accent-orange-600"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-xs">
                            <label htmlFor="sticker-layer-opacity">Opacidade</label>
                            <span className="font-mono-tabular">
                              {Math.round(selectedLayer.opacity * 100)}%
                            </span>
                          </div>
                          <input
                            id="sticker-layer-opacity"
                            type="range"
                            min={20}
                            max={100}
                            value={Math.round(selectedLayer.opacity * 100)}
                            onChange={(e) =>
                              updateLayerImmediate(selectedLayer.id, {
                                opacity: Number(e.target.value) / 100,
                              })
                            }
                            className="mt-1 w-full accent-orange-600"
                          />
                        </div>
                      </>
                    )}

                    {selectedLayer.type === 'emoji' && (
                      <div>
                        <div className="flex justify-between text-xs">
                          <label htmlFor="emoji-size-range">Tamanho</label>
                          <span className="font-mono-tabular">
                            {selectedLayer.size}px
                          </span>
                        </div>
                        <input
                          id="emoji-size-range"
                          type="range"
                          min={36}
                          max={320}
                          value={selectedLayer.size}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateLayerImmediate(selectedLayer.id, {
                              size: val,
                              width: val + 12,
                              height: val + 12,
                            });
                          }}
                          className="mt-1 w-full accent-orange-600"
                        />
                      </div>
                    )}

                    {selectedLayer.type === 'shape' && (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs">Preenchimento</label>
                            <input
                              type="color"
                              value={selectedLayer.fillColor}
                              onChange={(e) =>
                                updateLayerImmediate(selectedLayer.id, {
                                  fillColor: e.target.value,
                                })
                              }
                              className="mt-1 h-9 w-full rounded"
                            />
                          </div>
                          <div>
                            <label className="block text-xs">Borda</label>
                            <input
                              type="color"
                              value={selectedLayer.strokeColor}
                              onChange={(e) =>
                                updateLayerImmediate(selectedLayer.id, {
                                  strokeColor: e.target.value,
                                })
                              }
                              className="mt-1 h-9 w-full rounded"
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs">
                            <label>Largura</label>
                            <span className="font-mono-tabular">
                              {selectedLayer.width}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={60}
                            max={800}
                            value={selectedLayer.width}
                            onChange={(e) =>
                              updateLayerImmediate(selectedLayer.id, {
                                width: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full accent-orange-600"
                          />
                        </div>
                      </>
                    )}

                    <div>
                      <div className="flex justify-between text-xs">
                        <label>Rotação</label>
                        <span className="font-mono-tabular">
                          {selectedLayer.rotation}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={selectedLayer.rotation}
                        onChange={(e) =>
                          updateLayerImmediate(selectedLayer.id, {
                            rotation: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full accent-orange-600"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB: CAMADAS */}
            {activeTab === 'camadas' && (
              <div className="space-y-2">
                {layers.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                    Nenhuma camada adicionada. Adiciona texto, emojis ou formas.
                  </p>
                ) : (
                  [...layers].reverse().map((layer) => {
                    const label =
                      layer.type === 'text'
                        ? layer.text || 'Texto vazio'
                        : layer.type === 'emoji'
                        ? `Emoji ${layer.emoji}`
                        : layer.type === 'image'
                        ? `Sticker: ${layer.label}`
                        : `Forma (${layer.shape})`;
                    const isSel = layer.id === selectedId;

                    return (
                      <div
                        key={layer.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${
                          isSel
                            ? 'border-orange-500 bg-orange-500/10'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedId(layer.id)}
                          className="flex-1 truncate text-left text-xs font-semibold text-slate-800 dark:text-slate-100"
                        >
                          {label}
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveLayerOrder(layer.id, 'up')}
                            aria-label={`Subir camada ${label}`}
                            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveLayerOrder(layer.id, 'down')}
                            aria-label={`Descer camada ${label}`}
                            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateLayerImmediate(layer.id, {
                                visible: !layer.visible,
                              })
                            }
                            aria-label={
                              layer.visible ? 'Ocultar camada' : 'Mostrar camada'
                            }
                            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            {layer.visible ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateLayer(layer)}
                            aria-label={`Duplicar camada ${label}`}
                            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              commitLayers(layers.filter((l) => l.id !== layer.id));
                              if (selectedId === layer.id) setSelectedId(null);
                            }}
                            aria-label={`Remover camada ${label}`}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB: MODELOS */}
            {activeTab === 'modelos' && (
              <div className="space-y-3">
                <input
                  type="search"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  placeholder="Pesquisar modelos..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTemplateCategory('Todas')}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      templateCategory === 'Todas'
                        ? 'bg-orange-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Todas
                  </button>
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTemplateCategory(cat)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        templateCategory === cat
                          ? 'bg-orange-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {filteredTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleApplyTemplate(tpl.id)}
                      className="group overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 text-left hover:border-orange-500 transition-colors"
                    >
                      <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        {tpl.imageUrl ? (
                          <img
                            src={tpl.imageUrl}
                            alt={tpl.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center bg-slate-800 px-2 text-center text-[11px] font-bold text-white">
                            {tpl.title}
                          </div>
                        )}
                      </div>
                      <div className="p-2">
                        <p className="truncate text-[11px] font-bold text-slate-800 dark:text-slate-100">
                          {tpl.title}
                        </p>
                        <p className="text-[10px] text-slate-500">{tpl.category}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Central Interactive Canvas Area */}
        <section
          aria-label="Área de trabalho do meme"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={handleDrop}
          className={`order-1 lg:order-2 lg:col-span-8 flex flex-col items-center justify-center rounded-2xl border p-3 sm:p-6 min-h-[380px] sm:min-h-[560px] transition-colors ${
            isDraggingOver
              ? 'border-orange-500 bg-orange-500/10'
              : 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-950/60'
          }`}
        >
          <div className="mb-3 flex w-full items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono-tabular">
              {canvasWidth} × {canvasHeight}px · {layers.length} camadas
            </span>
            <span>Arrasta elementos no canvas ou larga uma imagem aqui</span>
          </div>

          <div className="relative flex w-full items-center justify-center overflow-auto">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              data-testid="meme-editor-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              style={{
                width: `${Math.round(Math.min(540, canvasWidth) * zoom)}px`,
                maxWidth: '100%',
                height: 'auto',
                touchAction: 'none',
              }}
              className="rounded-xl shadow-lg cursor-move bg-slate-900"
            />
          </div>

          {selectedLayer && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Seleccionado:
              </span>
              <button
                type="button"
                onClick={() => duplicateLayer(selectedLayer)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Copy className="h-3.5 w-3.5" />
                Duplicar
              </button>
              <button
                type="button"
                onClick={() => {
                  commitLayers(layers.filter((l) => l.id !== selectedLayer.id));
                  setSelectedId(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Import by URL Modal */}
      {showUrlModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="url-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
            <h3
              id="url-modal-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Importar imagem por URL
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Nota: alguns sites bloqueiam exportação directa (CORS). Se acontecer, guarda a imagem e carrega do teu dispositivo.
            </p>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://exemplo.com/imagem.jpg"
              className="mt-3 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUrlModal(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleImportUrl}
                className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700"
              >
                Importar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camera Capture Modal */}
      {showCameraModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="camera-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl">
            <h3
              id="camera-modal-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              Capturar foto da câmara
            </h3>
            <video
              ref={videoPreviewRef}
              autoPlay
              playsInline
              muted
              className="mt-3 w-full rounded-xl bg-black aspect-[4/3] object-cover"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeCamera}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={captureFromCamera}
                className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700"
              >
                Tirar Foto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3
                id="export-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Exportar Meme
              </h3>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                aria-label="Fechar janela de exportação"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Formato do ficheiro
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setExportFormat(fmt)}
                    className={`rounded-xl py-2.5 text-xs font-bold uppercase transition-colors ${
                      exportFormat === fmt
                        ? 'bg-orange-600 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {fmt === 'jpeg' ? 'JPG' : fmt}
                  </button>
                ))}
              </div>
            </div>

            {exportFormat !== 'png' && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <label htmlFor="export-quality-range">Qualidade</label>
                  <span className="font-mono-tabular">{exportQuality}%</span>
                </div>
                <input
                  id="export-quality-range"
                  type="range"
                  min={20}
                  max={100}
                  value={exportQuality}
                  onChange={(e) => setExportQuality(Number(e.target.value))}
                  className="mt-1 w-full accent-orange-600"
                />
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Resolução de saída
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[0.5, 1, 2].map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setExportScale(sc)}
                    className={`rounded-xl py-2 text-xs font-semibold font-mono-tabular ${
                      exportScale === sc
                        ? 'bg-slate-900 dark:bg-slate-700 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {sc}× ({Math.round(canvasWidth * sc)}×
                    {Math.round(canvasHeight * sc)})
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => handleExportDownload(false)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>{isExporting ? 'A exportar...' : 'Descarregar'}</span>
              </button>
              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleExportDownload(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Partilhar</span>
                </button>
              )}
            </div>
          </div>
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
        onCreateAnother={handleCreateAnotherMeme}
        onPrimaryCrossAction={() => {
          setPostExportData(null);
          handleSendToSticker();
        }}
        primaryCrossLabel="Transformar em sticker"
        onSecondaryCrossAction={() => {
          setPostExportData(null);
          handleSendToVideo();
        }}
        secondaryCrossLabel="Criar vídeo com esta imagem"
      />
    </div>
  );
}
