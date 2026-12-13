'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, ShieldCheck, Trash2 } from 'lucide-react';
import { clearAllLocalData } from '@/lib/storage';
import {
  clearLocalAnalyticsSummary,
  getLocalAnalyticsSummary,
} from '@/lib/analytics';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import type { LocalAnalyticsSummary } from '@/types/flowmeme';

export function PrivacyClient() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [summary, setSummary] = useState<LocalAnalyticsSummary>({
    memeExports: 0,
    stickerExports: 0,
    videoExports: 0,
    shares: 0,
    studioTransitions: 0,
    lastUpdatedAt: 0,
  });

  useEffect(() => {
    queueMicrotask(() => {
      setSummary(getLocalAnalyticsSummary());
    });
  }, []);

  const handleWipe = async () => {
    await clearAllLocalData();
    clearLocalAnalyticsSummary();
    setSummary(getLocalAnalyticsSummary());
    setConfirmOpen(false);
    setCleared(true);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Privacidade, Dados e Publicidade no FlowMeme
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Transparência total sobre processamento local, medição leve e anúncios.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            1. Processamento 100% local no teu dispositivo
          </h2>
          <p className="mt-1">
            Todas as imagens, fotografias, stickers, gravações de voz e vídeos que crias ou importas no FlowMeme são processados directamente no teu navegador através das APIs Canvas e Web Audio. Nenhuma imagem privada é enviada para servidores externos.
          </p>
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            2. Armazenamento local (IndexedDB e localStorage)
          </h2>
          <p className="mt-1">
            Os teus projectos, favoritos, stickers guardados, pacotes e preferências visuais ficam armazenados apenas no teu dispositivo. Podes apagar tudo a qualquer momento utilizando o botão abaixo.
          </p>
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            3. Câmara e Microfone
          </h2>
          <p className="mt-1">
            O acesso à câmara (para tirar fotos para memes) e ao microfone (para gravar voz em vídeos curtos) só é solicitado quando escolhes explicitamente essas acções. O fluxo de áudio/vídeo é encerrado assim que terminas a captura.
          </p>
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            4. Publicidade (Monetag) e Cookies Técnicos
          </h2>
          <p className="mt-1">
            Para manter o FlowMeme gratuito sem subscrições obrigatórias, podemos apresentar anúncios fornecidos pela rede Monetag exclusivamente em áreas de navegação, catálogo e guias — nunca por cima dos teus botões de edição nem a bloquear descargas. Quando activos, os scripts da rede publicitária podem utilizar identificadores técnicos ou cookies limitados para entrega, frequência e medição de impressões.
          </p>
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            5. Estatísticas anónimas de utilização
          </h2>
          <p className="mt-1">
            Registamos contagens agregadas de exportação (meme, sticker ou vídeo) para melhorar modelos e desempenho, sem recolher fotografias, áudio, texto de memes ou dados pessoais identificáveis.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-orange-500" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Actividade registada apenas neste dispositivo
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <p className="font-mono-tabular text-lg font-extrabold text-slate-900 dark:text-white">
              {summary.memeExports}
            </p>
            <p className="text-[11px] text-slate-500">Memes exportados</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <p className="font-mono-tabular text-lg font-extrabold text-slate-900 dark:text-white">
              {summary.stickerExports}
            </p>
            <p className="text-[11px] text-slate-500">Stickers exportados</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <p className="font-mono-tabular text-lg font-extrabold text-slate-900 dark:text-white">
              {summary.videoExports}
            </p>
            <p className="text-[11px] text-slate-500">Vídeos exportados</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <p className="font-mono-tabular text-lg font-extrabold text-slate-900 dark:text-white">
              {summary.shares}
            </p>
            <p className="text-[11px] text-slate-500">Partilhas iniciadas</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Controlo dos teus dados
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Remove todos os projectos, stickers, pacotes, favoritos e contadores guardados neste navegador.
          </p>
          {cleared && (
            <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Todos os dados locais foram eliminados com sucesso.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-300 dark:border-red-900 px-4 py-2.5 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 min-h-[42px]"
        >
          <Trash2 className="h-4 w-4" />
          <span>Limpar Dados Locais</span>
        </button>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Limpar todos os dados locais?"
        message="Esta acção elimina permanentemente os teus projectos, stickers guardados, pacotes, favoritos e contadores armazenados neste dispositivo."
        confirmLabel="Sim, limpar tudo"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleWipe}
      />
    </div>
  );
}
