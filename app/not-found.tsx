import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-12 text-center space-y-5">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
        <Compass className="h-7 w-7" />
      </div>
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
          Página não encontrada
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          O endereço que procuras mudou ou não existe. Podes voltar ao início ou abrir um dos estúdios do FlowMeme.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Ir para o Início</span>
        </Link>
        <Link
          href="/biblioteca"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <span>Explorar Modelos</span>
        </Link>
      </div>
    </div>
  );
}
