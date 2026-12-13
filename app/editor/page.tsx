import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { MemeEditor } from '@/components/MemeEditor';

export const metadata: Metadata = {
  title: 'Editor de Memes Online Grátis | FlowMeme',
  description:
    'Edita memes com texto clássico, emojis, stickers guardados e molduras no teu navegador, sem enviar fotos privadas para servidores.',
  alternates: { canonical: '/editor' },
};

export default function EditorPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-6 text-sm text-slate-500">
          A carregar editor de memes...
        </div>
      }
    >
      <MemeEditor />
    </Suspense>
  );
}
