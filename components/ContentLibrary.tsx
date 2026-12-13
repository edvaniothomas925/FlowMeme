'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Clock,
  Heart,
  ImagePlus,
  Music,
  Search,
  Smile,
  Trash2,
  Volume2,
} from 'lucide-react';
import { MEME_TEMPLATES, TEMPLATE_CATEGORIES } from '@/lib/templates-data';
import { BUILTIN_SOUND_EFFECTS, previewSoundEffect } from '@/lib/sound-engine';
import {
  deleteProject,
  deleteSticker,
  getFavoriteIds,
  getRecentTemplateIds,
  getTemplateUsageCounts,
  listProjects,
  listStickers,
  toggleFavoriteId,
} from '@/lib/storage';
import { formatBytes } from '@/lib/canvas-math';
import type { MemeProject, SavedSticker, TemplateCategory } from '@/types/flowmeme';
import { TemplatePreviewCard } from '@/components/TemplatePreviewCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AdSlot } from '@/components/AdSlot';
import { SponsoredCollectionBanner } from '@/components/SponsoredCollectionBanner';

type LibraryTab = 'modelos' | 'favoritos' | 'stickers' | 'history' | 'sons';

export function ContentLibrary() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as LibraryTab) || 'modelos';

  const [activeTab, setActiveTab] = useState<LibraryTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory | 'Todas'>('Todas');

  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [projects, setProjects] = useState<MemeProject[]>([]);
  const [stickers, setStickers] = useState<SavedSticker[]>([]);
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>({});

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'project' | 'sticker';
    id: string;
    name: string;
  } | null>(null);

  const loadLocal = async () => {
    const [favs, recents, projs, stks, counts] = await Promise.all([
      getFavoriteIds(),
      getRecentTemplateIds(),
      listProjects(),
      listStickers(),
      getTemplateUsageCounts(),
    ]);
    setFavorites(favs);
    setRecentIds(recents);
    setProjects(projs);
    setStickers(stks);
    setUsageCounts(counts);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      getFavoriteIds(),
      getRecentTemplateIds(),
      listProjects(),
      listStickers(),
      getTemplateUsageCounts(),
    ]).then(([favs, recents, projs, stks, counts]) => {
      if (!active) return;
      setFavorites(favs);
      setRecentIds(recents);
      setProjects(projs);
      setStickers(stks);
      setUsageCounts(counts);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleFav = async (id: string) => {
    const next = await toggleFavoriteId(id);
    setFavorites(next);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'project') {
      await deleteProject(deleteTarget.id);
    } else {
      await deleteSticker(deleteTarget.id);
    }
    await loadLocal();
    setDeleteTarget(null);
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredTemplates = MEME_TEMPLATES.filter((t) => {
    const matchCat =
      selectedCategory === 'Todas' || t.category === selectedCategory;
    const matchSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.tags.some((tag) => tag.toLowerCase().includes(q));
    return matchCat && matchSearch;
  });

  const firstGroup = filteredTemplates.slice(0, 6);
  const secondGroup = filteredTemplates.slice(6);

  const favoriteTemplates = MEME_TEMPLATES.filter((t) =>
    favorites.includes(t.id)
  );
  const recentTemplates = recentIds
    .map((id) => MEME_TEMPLATES.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => !!t);

  const filteredSounds = BUILTIN_SOUND_EFFECTS.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q)
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Biblioteca de Conteúdos
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Modelos por categoria, favoritos, stickers guardados, histórico local e sons originais.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar modelos ou sons..."
            aria-label="Pesquisar na biblioteca"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Secções da biblioteca"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5"
      >
        {(
          [
            { id: 'modelos', label: `Modelos (${MEME_TEMPLATES.length})`, icon: ImagePlus },
            { id: 'favoritos', label: `Favoritos (${favorites.length})`, icon: Heart },
            { id: 'stickers', label: `Stickers (${stickers.length})`, icon: Smile },
            { id: 'history', label: `Histórico (${projects.length})`, icon: Clock },
            { id: 'sons', label: `Sons (${BUILTIN_SOUND_EFFECTS.length})`, icon: Music },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[40px] ${
                active
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: MODELOS */}
      {activeTab === 'modelos' && (
        <div className="space-y-6">
          {/* Categories Filter */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('Todas')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors min-h-[36px] ${
                selectedCategory === 'Todas'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-orange-500'
              }`}
            >
              Todas
            </button>
            {TEMPLATE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors min-h-[36px] ${
                  selectedCategory === cat
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-orange-500'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <SponsoredCollectionBanner
            category={selectedCategory === 'Todas' ? undefined : selectedCategory}
          />

          {selectedCategory === 'Angola' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <strong className="text-slate-900 dark:text-white">
                  Categoria Angola:
                </strong>{' '}
                modelos originais inspirados no quotidiano, humor e expressões culturais angolanas e lusófonas.
              </div>
              <Link
                href="/memes/angola"
                className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline whitespace-nowrap"
              >
                Ver guia Angola
              </Link>
            </div>
          )}

          {filteredTemplates.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
              Nenhum modelo encontrado para a pesquisa actual.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {firstGroup.map((tpl) => (
                  <TemplatePreviewCard
                    key={tpl.id}
                    template={tpl}
                    isFavorite={favorites.includes(tpl.id)}
                    onToggleFavorite={handleToggleFav}
                    usageCount={usageCounts[tpl.id]}
                    showModelPageLink
                  />
                ))}
              </div>

              {secondGroup.length > 0 && (
                <>
                  <AdSlot position="library-infeed" />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {secondGroup.map((tpl) => (
                      <TemplatePreviewCard
                        key={tpl.id}
                        template={tpl}
                        isFavorite={favorites.includes(tpl.id)}
                        onToggleFavorite={handleToggleFav}
                        usageCount={usageCounts[tpl.id]}
                        showModelPageLink
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB: FAVORITOS */}
      {activeTab === 'favoritos' && (
        <div>
          {favoriteTemplates.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Ainda não marcaste nenhum modelo como favorito.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Toca no coração em qualquer modelo para o guardar aqui.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {favoriteTemplates.map((tpl) => (
                <TemplatePreviewCard
                  key={tpl.id}
                  template={tpl}
                  isFavorite={true}
                  onToggleFavorite={handleToggleFav}
                  usageCount={usageCounts[tpl.id]}
                  showModelPageLink
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: STICKERS GUARDADOS */}
      {activeTab === 'stickers' && (
        <div>
          {stickers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Nenhum sticker guardado ainda.
              </p>
              <Link
                href="/stickers"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white"
              >
                Abrir Estúdio de Stickers
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {stickers.map((stk) => (
                <article
                  key={stk.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col gap-2.5"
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
                      <p className="truncate text-xs font-bold">{stk.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono-tabular">
                        {stk.animated ? 'Animado' : 'Estático'} ·{' '}
                        {formatBytes(stk.sizeBytes)}
                      </p>
                    </div>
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
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Link
                      href={`/editor?sticker=${encodeURIComponent(stk.id)}`}
                      className="inline-flex items-center justify-center rounded-lg bg-slate-900 dark:bg-slate-800 px-2 py-2 text-[11px] font-semibold text-white hover:bg-orange-600 transition-colors"
                    >
                      Usar em Meme
                    </Link>
                    <Link
                      href={`/video?sticker=${encodeURIComponent(stk.id)}`}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-orange-500 transition-colors"
                    >
                      Usar em Vídeo
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: HISTÓRICO & PROJECTOS */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {recentTemplates.length > 0 && (
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                Modelos usados recentemente
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {recentTemplates.map((tpl) => (
                  <TemplatePreviewCard
                    key={tpl.id}
                    template={tpl}
                    isFavorite={favorites.includes(tpl.id)}
                    onToggleFavorite={handleToggleFav}
                    usageCount={usageCounts[tpl.id]}
                  />
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
              Projectos guardados no navegador ({projects.length})
            </h2>
            {projects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500">
                Ainda não há histórico de projectos guardados.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {projects.map((p) => (
                  <article
                    key={p.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                      {p.thumbnailDataUrl && (
                        <img
                          src={p.thumbnailDataUrl}
                          alt={p.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-bold truncate">{p.title}</h3>
                        <p className="text-xs text-slate-500 font-mono-tabular">
                          {p.canvasWidth}×{p.canvasHeight} ·{' '}
                          {new Date(p.updatedAt).toLocaleDateString('pt-PT')}
                        </p>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Link
                          href={`/editor?project=${encodeURIComponent(p.id)}`}
                          className="flex-1 inline-flex items-center justify-center rounded-lg bg-slate-900 dark:bg-slate-800 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                        >
                          Editar
                        </Link>
                        <button
                          type="button"
                          aria-label={`Eliminar projecto ${p.title}`}
                          onClick={() =>
                            setDeleteTarget({
                              kind: 'project',
                              id: p.id,
                              name: p.title,
                            })
                          }
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: SONS DISPONÍVEIS */}
      {activeTab === 'sons' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSounds.map((sfx) => (
            <article
              key={sfx.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{sfx.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{sfx.durationSec}s</span>
                </div>
                <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  {sfx.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {sfx.description}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => previewSoundEffect(sfx.presetKey)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[38px]"
                >
                  <Volume2 className="h-4 w-4 text-orange-500" />
                  <span>Ouvir</span>
                </button>
                <Link
                  href={`/video?sfx=${encodeURIComponent(sfx.id)}`}
                  className="flex-1 inline-flex items-center justify-center rounded-xl bg-slate-900 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600 min-h-[38px]"
                >
                  Usar no Vídeo
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Confirmar eliminação"
        message={`Queres eliminar "${deleteTarget?.name || ''}" do armazenamento local?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
