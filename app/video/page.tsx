import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { VideoStudio } from '@/components/VideoStudio';

export const metadata: Metadata = {
  title: 'Criador de Vídeos Curtos com Fotos e Áudio | FlowMeme',
  description:
    'Cria vídeos verticais 9:16, quadrados 1:1 ou horizontais 16:9 com fotos, voz gravada, efeitos sonoros e legendas cronometradas.',
  alternates: { canonical: '/video' },
};

export default function VideoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-6 text-sm text-slate-500">
          A carregar estúdio de vídeo...
        </div>
      }
    >
      <VideoStudio />
    </Suspense>
  );
}
