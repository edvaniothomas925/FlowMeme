import React, { Suspense } from 'react';
import { VideoStudio } from '@/components/VideoStudio';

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
