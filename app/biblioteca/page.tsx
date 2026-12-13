import React, { Suspense } from 'react';
import { ContentLibrary } from '@/components/ContentLibrary';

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
