'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Film,
  FolderOpen,
  Home,
  ImagePlus,
  Moon,
  ShieldCheck,
  Smile,
  Sun,
} from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { PWAInstallButton } from '@/components/PWAInstallButton';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { MonetagScriptLoader } from '@/components/MonetagScriptLoader';
import { trackStudioEvent } from '@/lib/analytics';

const NAV_ITEMS = [
  { href: '/', label: 'Início', icon: Home },
  { href: '/editor', label: 'Memes', icon: ImagePlus },
  { href: '/stickers', label: 'Stickers', icon: Smile },
  { href: '/video', label: 'Vídeo', icon: Film },
  { href: '/biblioteca', label: 'Biblioteca', icon: FolderOpen },
];

const SEO_FOOTER_LINKS = [
  { href: '/memes/angola', label: 'Memes de Angola' },
  { href: '/memes/fim-do-mes', label: 'Memes de Fim do Mês' },
  { href: '/memes/futebol', label: 'Memes de Futebol' },
  { href: '/memes/relacionamento', label: 'Memes de Relacionamento' },
  { href: '/stickers/whatsapp', label: 'Stickers para WhatsApp' },
  { href: '/stickers/animados', label: 'Stickers Animados' },
  { href: '/criar-video-com-fotos', label: 'Criar Vídeo com Fotos' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    trackStudioEvent({
      event: 'page_view',
      route: pathname,
    });
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100 transition-colors">
      <MonetagScriptLoader />

      {/* Desktop & Mobile Top Navigation */}
      <header className="sticky top-0 z-40 h-14 md:h-16 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <Link
            href="/"
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Flow<span className="text-orange-600 dark:text-orange-500">Meme</span>
          </Link>

          {/* Zone 2: Concise Navigation Links (Desktop) */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white ${
                    active
                      ? 'font-semibold text-orange-600 dark:text-orange-400 underline underline-offset-8 decoration-2'
                      : ''
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/editor"
              className="inline-flex items-center justify-center rounded-xl bg-orange-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Criar Meme
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-8">{children}</main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0F17] pb-20 md:pb-6">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-100 dark:border-slate-800/80 pb-4 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Guias e colecções:
            </span>
            {SEO_FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="hover:text-orange-600 dark:hover:text-orange-400 hover:underline transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1 text-xs text-slate-600 dark:text-slate-400">
              <p className="font-medium text-slate-800 dark:text-slate-200">
                FlowMeme — Uma ferramenta do ecossistema{' '}
                <a
                  href="https://flowbusiness2026.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-slate-400 hover:text-orange-600 dark:hover:text-orange-400"
                >
                  FlowBusiness
                </a>
                .
              </p>
              <p>Cria. Diverte. Partilha. Processamento 100% local no teu dispositivo.</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <PWAInstallButton compact />

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === 'dark'
                    ? 'Mudar para tema claro'
                    : 'Mudar para tema escuro'
                }
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[40px]"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-4 w-4 text-amber-400" />
                    <span>Tema Claro</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4 text-slate-600" />
                    <span>Tema Escuro</span>
                  </>
                )}
              </button>

              <Link
                href="/privacidade"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[40px]"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Privacidade</span>
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Thumb Navigation Bar */}
      <nav
        aria-label="Navegação móvel"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-5 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B0F17]/95 backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <OfflineIndicator />
    </div>
  );
}
