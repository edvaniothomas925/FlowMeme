'use client';

import React, { useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { clearAllLocalData } from '@/lib/storage';
import { ConfirmDialog } from '@/components/ConfirmDialog';

export default function PrivacidadePage() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cleared, setCleared] = useState(false);

  const handleWipe = async () => {
    await clearAllLocalData();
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
            Privacidade e Segurança no FlowMeme
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Transparência total sobre como os teus ficheiros são tratados.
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
            2. Armazenamento local (IndexedDB)
          </h2>
          <p className="mt-1">
            Os teus projectos, favoritos, stickers guardados e pacotes são armazenados apenas no teu dispositivo (IndexedDB). Podes apagar todos os dados locais a qualquer momento usando o botão abaixo ou limpando os dados do site no navegador.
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
            4. Validação de ficheiros e segurança
          </h2>
          <p className="mt-1">
            O FlowMeme valida os tipos de ficheiro e limites de tamanho antes do carregamento, nunca executa código importado e não injeta HTML externo no documento.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Controlo dos teus dados
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Remove todos os projectos, stickers, pacotes e favoritos guardados neste navegador.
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
        message="Esta acção elimina permanentemente os teus projectos, stickers guardados, pacotes e favoritos armazenados neste dispositivo."
        confirmLabel="Sim, limpar tudo"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleWipe}
      />
    </div>
  );
}
