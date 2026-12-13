import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ContentLibrary } from '@/components/ContentLibrary';

export const metadata: Metadata = {
  title: 'Biblioteca de Modelos, Stickers e Efeitos Sonoros | FlowMeme',
  description:
    'Explora modelos de memes em português, Angola, futebol e fim do mês, além dos teus stickers, pacotes ZIP e efeitos sonoros.',
  alternates: { canonical: '/biblioteca' },
};

export default function BibliotecaPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-6 text-sm text-slate-500">
          A carregar biblioteca...
        </div>
      }
    >
      <ContentLibrary />
    </Suspense>
  );
}
