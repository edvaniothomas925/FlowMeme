import type { Metadata, Viewport } from 'next';
import {
  Bricolage_Grotesque,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/AppShell';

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

export const viewport: Viewport = {
  themeColor: '#EA580C',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'FlowMeme — Cria. Diverte. Partilha.',
  description:
    'Ferramenta gratuita e privada para criar memes, stickers estáticos e animados, e vídeos curtos com som no teu navegador.',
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
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FlowMeme — Cria. Diverte. Partilha.',
    description:
      'Estúdio criativo gratuito para memes, stickers para WhatsApp e vídeos curtos com som.',
  },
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
      <body className="antialiased" suppressHydrationWarning>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
