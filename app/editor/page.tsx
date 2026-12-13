import React, { Suspense } from 'react';
import { MemeEditor } from '@/components/MemeEditor';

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
