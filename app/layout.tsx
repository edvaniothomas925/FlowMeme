import type { Metadata, Viewport } from 'next';
import {
  Bricolage_Grotesque,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/AppShell';
import { getSiteBaseUrl } from '@/lib/seo-data';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-mono',
  display: 'swap',
});

const baseUrl = getSiteBaseUrl();

export const viewport: Viewport = {
  themeColor: '#EA5800',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: 'FlowMeme — Criar Memes, Stickers WhatsApp e Vídeos Curtos Grátis',
  description:
    'Ferramenta online gratuita e privada para criar memes personalizados, stickers estáticos e animados para WhatsApp (512×512) e vídeos curtos com voz e som.',
  alternates: {
    canonical: '/',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'FlowMeme',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'FlowMeme — Cria. Diverte. Partilha.',
    description:
      'Estúdio criativo gratuito para memes, stickers para WhatsApp e vídeos curtos com som.',
    type: 'website',
    locale: 'pt_AO',
    siteName: 'FlowMeme',
    images: [
      {
        url: '/pwa-512x512.png',
        width: 512,
        height: 512,
        alt: 'FlowMeme — Estúdio Criativo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FlowMeme — Cria. Diverte. Partilha.',
    description:
      'Estúdio criativo gratuito para memes, stickers para WhatsApp e vídeos curtos com som.',
    images: ['/pwa-512x512.png'],
  },
};

const WEB_APP_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'FlowMeme',
  url: baseUrl,
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Web, Android, iOS',
  inLanguage: 'pt',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  description:
    'Criador gratuito de memes, stickers para WhatsApp e vídeos curtos com som directamente no navegador.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt"
      suppressHydrationWarning
      className={`${bricolage.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <head>
        <meta
          name="monetag"
          content="5e047416da042e0b88149111ecc082a0"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function () {
  var path = window.location.pathname || '/';
  var blocked = ['/editor', '/stickers', '/video', '/privacidade', '/offline', '/admin'];
  var isBlocked = blocked.some(function (prefix) {
    return path === prefix || path.indexOf(prefix + '/') === 0;
  });
  if (!isBlocked && !document.querySelector('script[data-zone="12486124"]')) {
    (function(s){s.dataset.zone='12486124',s.src='https://n6wxm.com/vignette.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')));
  }
})();`,
          }}
        />
      </head>
      <body className="antialiased" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEB_APP_JSON_LD) }}
        />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
