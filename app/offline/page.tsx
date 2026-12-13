import React from 'react';
import Link from 'next/link';
import { WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
        <WifiOff className="h-7 w-7" />
      </div>
      <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
        Estás sem ligação à internet
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        O FlowMeme continua disponível para editar memes, stickers e projectos já guardados no teu dispositivo.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-700"
        >
          Voltar ao Início
        </Link>
        <Link
          href="/editor"
          className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          Abrir Editor
        </Link>
      </div>
    </div>
  );
}
