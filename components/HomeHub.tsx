'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  Film,
  FolderOpen,
  ImagePlus,
  Smile,
  Trash2,
} from 'lucide-react';
import { MEME_TEMPLATES } from '@/lib/templates-data';
import {
  deleteProject,
  getFavoriteIds,
  getTemplateUsageCounts,
  listPacks,
  listProjects,
  listStickers,
  toggleFavoriteId,
} from '@/lib/storage';
import type { MemeProject } from '@/types/flowmeme';
import { TemplatePreviewCard } from '@/components/TemplatePreviewCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AdSlot } from '@/components/AdSlot';
import { SponsoredCollectionBanner } from '@/components/SponsoredCollectionBanner';

export function HomeHub() {
  const [projects, setProjects] = useState<MemeProject[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>({});
  const [stickerCount, setStickerCount] = useState(0);
  const [packCount, setPackCount] = useState(0);
  const [loadingLocal, setLoadingLocal] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<MemeProject | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      listProjects(),
      getFavoriteIds(),
      listStickers(),
      listPacks(),
      getTemplateUsageCounts(),
    ])
      .then(([proj, favs, stickers, packs, counts]) => {
        if (!active) return;
        setProjects(proj);
        setFavorites(favs);
        setStickerCount(stickers.length);
        setPackCount(packs.length);
        setUsageCounts(counts);
      })
      .finally(() => {
        if (active) setLoadingLocal(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleFavorite = async (id: string) => {
    const next = await toggleFavoriteId(id);
    setFavorites(next);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteProject(deleteTarget.id);
    setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  // Sort by real local usage when available, preserving curated popular fallback
  const popularTemplates = [...MEME_TEMPLATES]
    .sort((a, b) => {
      const diff = (usageCounts[b.id] || 0) - (usageCounts[a.id] || 0);
      if (diff !== 0) return diff;
      return Number(!!b.popular) - Number(!!a.popular);
    })
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 space-y-10">
      {/* Compact Studio Launch Header */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              FlowMeme · Cria. Diverte. Partilha.
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
              Estúdio criativo gratuito para memes, stickers e vídeos curtos
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
              Edita imagens, remove fundos para WhatsApp, anima GIFs e cria vídeos com voz ou efeitos sonoros — tudo processado localmente no teu dispositivo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/editor"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white hover:bg-orange-700 transition-colors min-h-[44px]"
            >
              <ImagePlus className="h-4 w-4" />
              <span>Criar Meme</span>
            </Link>
            <Link
              href="/stickers"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-orange-500/50 transition-colors min-h-[44px]"
            >
              <Smile className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              <span>Criar Sticker</span>
            </Link>
            <Link
              href="/video"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-orange-500/50 transition-colors min-h-[44px]"
            >
              <Film className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              <span>Criar Vídeo</span>
            </Link>
          </div>
        </div>

        {/* 3 Studio Shortcuts Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-slate-100 dark:border-slate-800 pt-6">
          <Link
            href="/editor"
            className="group flex items-start justify-between gap-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 p-4 hover:bg-orange-50/60 dark:hover:bg-slate-800/70 transition-colors"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Editor de Memes
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Textos, contorno, emojis, stickers guardados, formas e exportação PNG, JPG ou WebP.
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-orange-600 transition-colors mt-0.5" />
          </Link>

          <Link
            href="/stickers"
            className="group flex items-start justify-between gap-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 p-4 hover:bg-orange-50/60 dark:hover:bg-slate-800/70 transition-colors"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Stickers Estáticos e Animados
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Fundo transparente, contorno branco, GIF/WebP animado e pacotes ZIP.
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-orange-600 transition-colors mt-0.5" />
          </Link>

          <Link
            href="/biblioteca"
            className="group flex items-start justify-between gap-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 p-4 hover:bg-orange-50/60 dark:hover:bg-slate-800/70 transition-colors"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Biblioteca Local
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-mono-tabular">
                {stickerCount} stickers · {packCount} pacotes · {favorites.length} favoritos
              </p>
            </div>
            <FolderOpen className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-orange-600 transition-colors mt-0.5" />
          </Link>
        </div>
      </section>

      <SponsoredCollectionBanner />

      {/* Popular Templates */}
      <section aria-labelledby="modelos-populares-heading">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="modelos-populares-heading"
              className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
            >
              Modelos em destaque
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Escolhe um modelo para começar a editar em segundos
            </p>
          </div>
          <Link
            href="/biblioteca"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline whitespace-nowrap shrink-0"
          >
            <span>Ver biblioteca</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {popularTemplates.map((template) => (
            <TemplatePreviewCard
              key={template.id}
              template={template}
              isFavorite={favorites.includes(template.id)}
              onToggleFavorite={handleToggleFavorite}
              usageCount={usageCounts[template.id]}
              showModelPageLink
            />
          ))}
        </div>
      </section>

      <AdSlot position="home-feed" />

      {/* Recent Local Projects */}
      <section aria-labelledby="projectos-recentes-heading">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            <h2
              id="projectos-recentes-heading"
              className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
            >
              Projectos recentes no dispositivo
            </h2>
          </div>
          {projects.length > 0 && (
            <Link
              href="/biblioteca?tab=history"
              className="text-xs sm:text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline whitespace-nowrap shrink-0"
            >
              Ver todos
            </Link>
          )}
        </div>

        {loadingLocal ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-44 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 animate-pulse"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-8 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Ainda não tens projectos guardados neste dispositivo.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Tudo o que criares no editor é guardado automaticamente no teu navegador com total privacidade.
            </p>
            <Link
              href="/editor"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-600 transition-colors"
            >
              <ImagePlus className="h-4 w-4" />
              <span>Criar primeiro meme</span>
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {projects.slice(0, 8).map((project) => (
              <article
                key={project.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {project.thumbnailDataUrl ? (
                    <img
                      src={project.thumbnailDataUrl}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      Sem pré-visualização
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {project.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                      {project.canvasWidth}×{project.canvasHeight} ·{' '}
                      {new Date(project.updatedAt).toLocaleDateString('pt-PT')}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <Link
                      href={`/editor?project=${encodeURIComponent(project.id)}`}
                      className="flex-1 inline-flex items-center justify-center rounded-lg bg-slate-900 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600 transition-colors min-h-[38px]"
                    >
                      Abrir
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      aria-label={`Eliminar projecto ${project.title}`}
                      className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Eliminar projecto?"
        message={`Tens a certeza que queres eliminar "${deleteTarget?.title || ''}"? Esta acção não pode ser desfeita.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
