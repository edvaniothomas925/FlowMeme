import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { StickerStudio } from '@/components/StickerStudio';

export const metadata: Metadata = {
  title: 'Estúdio de Stickers (WhatsApp 512×512) | FlowMeme',
  description:
    'Remove o fundo de fotos localmente, adiciona contorno branco, cria stickers animados em WebP/GIF e organiza pacotes ZIP no teu navegador.',
  alternates: { canonical: '/stickers' },
};

export default function StickersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-6 text-sm text-slate-500">
          A carregar estúdio de stickers...
        </div>
      }
    >
      <StickerStudio />
    </Suspense>
  );
}
