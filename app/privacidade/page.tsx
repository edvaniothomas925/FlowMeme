import type { Metadata } from 'next';
import { PrivacyClient } from '@/components/PrivacyClient';

export const metadata: Metadata = {
  title: 'Privacidade, Dados Locais e Publicidade | FlowMeme',
  description:
    'Política de privacidade do FlowMeme: processamento local no navegador, armazenamento IndexedDB, transparência de anúncios Monetag e estatísticas anónimas.',
  alternates: { canonical: '/privacidade' },
};

export default function PrivacidadePage() {
  return <PrivacyClient />;
}
