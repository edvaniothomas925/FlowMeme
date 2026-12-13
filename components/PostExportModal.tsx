'use client';

import React from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  FolderPlus,
  ImagePlus,
  MessageCircle,
  RotateCcw,
  Share2,
  Smile,
  X,
} from 'lucide-react';
import { formatBytes } from '@/lib/canvas-math';
import { trackStudioEvent } from '@/lib/analytics';

export interface PostExportData {
  kind: 'meme' | 'sticker' | 'video';
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  previewUrl: string;
  blob: Blob;
  alreadySavedToLibrary?: boolean;
}

interface PostExportModalProps {
  data: PostExportData | null;
  onClose: () => void;
  onDownloadAgain: () => void;
  onCreateAnother: () => void;
  onPrimaryCrossAction?: () => void;
  primaryCrossLabel?: string;
  onSecondaryCrossAction?: () => void;
  secondaryCrossLabel?: string;
  onSaveStickerToLibrary?: () => Promise<void>;
}

export function PostExportModal({
  data,
  onClose,
  onDownloadAgain,
  onCreateAnother,
  onPrimaryCrossAction,
  primaryCrossLabel,
  onSecondaryCrossAction,
  secondaryCrossLabel,
  onSaveStickerToLibrary,
}: PostExportModalProps) {
  if (!data) return null;

  const canWebShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined';

  const handleNativeShare = async () => {
    if (!canWebShareFiles) return;
    try {
      const file = new File([data.blob], data.fileName, { type: data.mimeType });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: data.title || 'FlowMeme',
          text: 'Criado no FlowMeme (Cria. Diverte. Partilha.)',
        });
        trackStudioEvent({
          event: 'share_click',
          route: typeof window !== 'undefined' ? window.location.pathname : '/',
          tool: data.kind,
          format: data.mimeType,
        });
        return;
      }
      await navigator.share({
        title: data.title || 'FlowMeme',
        text: 'Cria memes, stickers para WhatsApp e vídeos curtos no FlowMeme!',
        url: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
    } catch {
      // user cancelled share sheet
    }
  };

  const whatsappText = encodeURIComponent(
    `Acabei de criar "${data.title}" no FlowMeme! Experimenta também: ${
      typeof window !== 'undefined' ? window.location.origin : 'https://flowmeme.co'
    }`
  );
  const whatsappUrl = `https://wa.me/?text=${whatsappText}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-export-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="post-export-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Exportação concluída!
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                {data.fileName} · {formatBytes(data.sizeBytes)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar resumo de exportação"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Visual Preview */}
        <div
          className={`flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 p-3 max-h-64 ${
            data.kind === 'sticker'
              ? 'checkerboard-bg'
              : 'bg-slate-100 dark:bg-slate-950'
          }`}
        >
          {data.kind === 'video' ? (
            <video
              src={data.previewUrl}
              controls
              playsInline
              loop
              className="max-h-56 w-auto rounded-lg"
            />
          ) : (
            <img
              src={data.previewUrl}
              alt={data.title}
              referrerPolicy="no-referrer"
              className="max-h-56 w-auto rounded-lg object-contain"
            />
          )}
        </div>

        {/* Primary Download & Share Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onDownloadAgain}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-600 transition-colors min-h-[42px]"
          >
            <Download className="h-4 w-4" />
            <span>Descarregar Novamente</span>
          </button>

          {canWebShareFiles ? (
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors min-h-[42px]"
            >
              <Share2 className="h-4 w-4" />
              <span>Partilhar / WhatsApp</span>
            </button>
          ) : (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackStudioEvent({
                  event: 'share_click',
                  route: typeof window !== 'undefined' ? window.location.pathname : '/',
                  tool: data.kind,
                  format: 'whatsapp-link',
                })
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors min-h-[42px]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Partilhar no WhatsApp</span>
            </a>
          )}
        </div>

        {/* Next Creative Steps / Cross-Studio Actions */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Continuar a criar
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onCreateAnother}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-orange-500" />
              <span>
                {data.kind === 'meme'
                  ? 'Criar outro meme'
                  : data.kind === 'sticker'
                  ? 'Criar outro sticker'
                  : 'Criar outro vídeo'}
              </span>
            </button>

            {data.kind === 'sticker' &&
              onSaveStickerToLibrary &&
              !data.alreadySavedToLibrary && (
                <button
                  type="button"
                  onClick={onSaveStickerToLibrary}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
                >
                  <FolderPlus className="h-3.5 w-3.5 text-orange-500" />
                  <span>Adicionar à biblioteca</span>
                </button>
              )}

            {onPrimaryCrossAction && primaryCrossLabel && (
              <button
                type="button"
                onClick={onPrimaryCrossAction}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-500/30 bg-orange-500/10 px-3 py-2.5 text-xs font-bold text-orange-700 dark:text-orange-300 hover:bg-orange-500/20 min-h-[40px]"
              >
                {data.kind === 'meme' ? (
                  <Smile className="h-3.5 w-3.5" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" />
                )}
                <span>{primaryCrossLabel}</span>
              </button>
            )}

            {onSecondaryCrossAction && secondaryCrossLabel && (
              <button
                type="button"
                onClick={onSecondaryCrossAction}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
              >
                <Film className="h-3.5 w-3.5 text-orange-500" />
                <span>{secondaryCrossLabel}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
