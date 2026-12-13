import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSeoPageByRoute } from '@/lib/seo-data';
import { SeoLandingTemplate } from '@/components/SeoLandingTemplate';

const ROUTE = '/criar-video-com-fotos';
const PAGE = getSeoPageByRoute(ROUTE);

export const metadata: Metadata = PAGE
  ? {
      title: PAGE.seoTitle,
      description: PAGE.metaDescription,
      alternates: { canonical: PAGE.route },
      openGraph: {
        title: PAGE.seoTitle,
        description: PAGE.metaDescription,
        type: 'article',
        locale: 'pt_AO',
      },
      twitter: {
        card: 'summary_large_image',
        title: PAGE.seoTitle,
        description: PAGE.metaDescription,
      },
    }
  : {};

export default function CriarVideoComFotosPage() {
  if (!PAGE) notFound();
  return <SeoLandingTemplate page={PAGE} />;
}
