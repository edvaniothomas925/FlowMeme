import type { MemeTemplate, TemplateCategory } from '../types/flowmeme';
import { MEME_TEMPLATES } from './templates-data';

export interface SeoLandingPageDef {
  slug: string;
  route: string;
  seoTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  filterCategories: TemplateCategory[];
  tips: Array<{ title: string; body: string }>;
  faqs: Array<{ question: string; answer: string }>;
  relatedLinks: Array<{ label: string; href: string }>;
}

export function getSiteBaseUrl(): string {
  const raw = (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://flowmeme.co').trim();
  return raw.replace(/\/+$/, '');
}

export const SEO_LANDING_PAGES: SeoLandingPageDef[] = [
  {
    slug: 'memes-angola',
    route: '/memes/angola',
    seoTitle: 'Memes de Angola Grátis — Criar e Partilhar no WhatsApp | FlowMeme',
    metaDescription:
      'Cria memes angolanos engraçados sobre o quotidiano de Luanda, fim de mês e trabalho. Edita rápido no telemóvel e partilha no WhatsApp sem marca obrigatória.',
    h1: 'Criar Memes de Angola para WhatsApp e Redes Sociais',
    intro:
      'Explora modelos feitos para o humor do dia-a-dia angolano: kumbu, apagões, táxi, família e trabalho. Personaliza o texto em segundos directamente no telemóvel, sem enviar fotos privadas para servidores.',
    primaryCtaLabel: 'Abrir Editor de Memes',
    primaryCtaHref: '/editor?template=angola-kumbu',
    secondaryCtaLabel: 'Criar Stickers de Angola',
    secondaryCtaHref: '/stickers',
    filterCategories: ['Angola', 'Humor', 'Trabalho'],
    tips: [
      {
        title: 'Frases curtas e directas',
        body: 'Nos grupos de WhatsApp, memes com 4 a 8 palavras por bloco lêem-se num segundo e têm muito mais partilhas.',
      },
      {
        title: 'Contraste forte para ecrãs pequenos',
        body: 'Usa texto branco com contorno preto ou amarelo destaque sobre fundos escuros para garantir leitura mesmo com brilho baixo.',
      },
      {
        title: 'Transforma em sticker em 1 clique',
        body: 'Depois de montar o meme, podes enviá-lo directamente para o Estúdio de Stickers para exportar em 512×512.',
      },
    ],
    faqs: [
      {
        question: 'Posso usar as minhas próprias fotos para fazer memes?',
        answer:
          'Sim. Podes carregar fotos do telemóvel, usar a câmara ou colar um URL compatível. Tudo é processado localmente no teu dispositivo.',
      },
      {
        question: 'Funciona com internet lenta ou offline?',
        answer:
          'Sim. O FlowMeme é uma PWA optimizada para dispositivos móveis e continua disponível mesmo em ligações instáveis.',
      },
    ],
    relatedLinks: [
      { label: 'Memes de Fim do Mês', href: '/memes/fim-do-mes' },
      { label: 'Stickers para WhatsApp', href: '/stickers/whatsapp' },
      { label: 'Criar Vídeo com Fotos e Som', href: '/criar-video-com-fotos' },
    ],
  },
  {
    slug: 'memes-fim-do-mes',
    route: '/memes/fim-do-mes',
    seoTitle: 'Memes de Fim do Mês e Salário — Gerador Gratuito | FlowMeme',
    metaDescription:
      'Faz memes divertidos sobre salário, dia 25 e contas do fim do mês em português. Escolhe um modelo pronto e exporta em PNG, JPG ou WebP.',
    h1: 'Memes de Fim do Mês, Salário e Dia 25',
    intro:
      'Quando o ordenado desaparece antes do dia 10, só o humor salva. Usa os nossos cartões e gráficos de finanças pessoais para criar memes perfeitos para colegas de trabalho e amigos.',
    primaryCtaLabel: 'Editar Meme de Fim do Mês',
    primaryCtaHref: '/editor?template=fim-mes-extrato',
    secondaryCtaLabel: 'Ver Modelos de Negócios',
    secondaryCtaHref: '/biblioteca',
    filterCategories: ['Fim do mês', 'Angola', 'Negócios'],
    tips: [
      {
        title: 'Usa o formato quadrado 1:1',
        body: 'O formato 1080×1080 preenche melhor o feed do Instagram, Facebook e pré-visualizações no WhatsApp.',
      },
      {
        title: 'Combina gráfico e legenda curta',
        body: 'Modelos com barras ou gráficos ascendentes funcionam bem tanto para ironias salariais como para pequenas vitórias.',
      },
    ],
    faqs: [
      {
        question: 'É preciso criar conta para exportar os memes?',
        answer:
          'Não. Podes editar e descarregar quantos memes quiseres gratuitamente, sem registo e sem marcas obrigatórias.',
      },
    ],
    relatedLinks: [
      { label: 'Memes de Angola', href: '/memes/angola' },
      { label: 'Memes de Futebol', href: '/memes/futebol' },
      { label: 'Biblioteca Completa', href: '/biblioteca' },
    ],
  },
  {
    slug: 'memes-relacionamento',
    route: '/memes/relacionamento',
    seoTitle: 'Memes de Relacionamento e Mensagens — Criar Online | FlowMeme',
    metaDescription:
      'Cria memes sobre namoro, mensagens lidas sem resposta e humor de casal em português. Pronto para partilhar nos Estados do WhatsApp.',
    h1: 'Memes de Relacionamento, Namoro e Mensagens Ignoradas',
    intro:
      'Do famoso "visto às 22h" às discussões clássicas sobre ciúmes e encontros, cria memes de relacionamento com texto personalizado e emojis em poucos segundos.',
    primaryCtaLabel: 'Criar Meme de Relacionamento',
    primaryCtaHref: '/editor?template=amor-mensagem',
    secondaryCtaLabel: 'Fazer Sticker de Casal',
    secondaryCtaHref: '/stickers',
    filterCategories: ['Relacionamentos', 'Amizade', 'Reacções'],
    tips: [
      {
        title: 'Adiciona emojis e balões de fala',
        body: 'Na aba Emojis e Formas do editor podes inserir balões de conversa e emojis para simular diálogos.',
      },
      {
        title: 'Guarda versões para várias respostas',
        body: 'Os projectos ficam guardados localmente no teu navegador para editares novamente quando quiseres.',
      },
    ],
    faqs: [
      {
        question: 'As imagens privadas que carrego ficam guardadas num servidor?',
        answer:
          'Nunca. Todas as imagens permanecem exclusivamente no teu navegador através de IndexedDB local.',
      },
    ],
    relatedLinks: [
      { label: 'Stickers Animados', href: '/stickers/animados' },
      { label: 'Memes de Angola', href: '/memes/angola' },
      { label: 'Criar Vídeo com Áudio', href: '/criar-video-com-fotos' },
    ],
  },
  {
    slug: 'memes-futebol',
    route: '/memes/futebol',
    seoTitle: 'Memes de Futebol, VAR e Golos — Gerador Online | FlowMeme',
    metaDescription:
      'Cria memes de futebol na hora do apito final, decisões do VAR e golos nos descontos. Modelos prontos para provocar os amigos no WhatsApp.',
    h1: 'Memes de Futebol, VAR e Provocações pós-Jogo',
    intro:
      'Acabou o clássico ou houve polémica no VAR? Abre um cartão de placar ou reacção, escreve o resultado e envia para o grupo do futebol antes de o árbitro chegar ao balneário.',
    primaryCtaLabel: 'Criar Meme de Futebol',
    primaryCtaHref: '/editor?template=futebol-descontos',
    secondaryCtaLabel: 'Fazer Vídeo com Som de Buzina',
    secondaryCtaHref: '/video?sfx=sfx-horn',
    filterCategories: ['Futebol', 'Reacções', 'Humor'],
    tips: [
      {
        title: 'Experimenta com efeito sonoro no Vídeo',
        body: 'No Criador de Vídeos podes juntar a foto do jogo com o som de Buzina de Rua ou Suspense Dramático.',
      },
      {
        title: 'Cria stickers de reacção rápida',
        body: 'Recorta a cara do jogador ou amigo no Estúdio de Stickers com contorno branco para usar nos dias de jogo.',
      },
    ],
    faqs: [
      {
        question: 'Posso exportar em qualidade alta para Instagram e WhatsApp?',
        answer:
          'Sim. O editor permite exportar em PNG, JPG ou WebP com escala até 2× para máxima nitidez.',
      },
    ],
    relatedLinks: [
      { label: 'Stickers para WhatsApp', href: '/stickers/whatsapp' },
      { label: 'Criar Vídeo com Fotos', href: '/criar-video-com-fotos' },
      { label: 'Memes de Fim do Mês', href: '/memes/fim-do-mes' },
    ],
  },
  {
    slug: 'stickers-whatsapp',
    route: '/stickers/whatsapp',
    seoTitle: 'Criar Stickers para WhatsApp Online Grátis (512×512) | FlowMeme',
    metaDescription:
      'Remove o fundo de fotos localmente, adiciona contorno branco e texto, e exporta stickers 512×512 em WebP e pacotes ZIP para WhatsApp.',
    h1: 'Criador de Stickers Estáticos e Pacotes para WhatsApp',
    intro:
      'Transforma qualquer fotografia ou meme num sticker limpo de 512×512 px com fundo transparente, contorno branco estilo autocolante e limite automático abaixo de 100 KB.',
    primaryCtaLabel: 'Abrir Estúdio de Stickers',
    primaryCtaHref: '/stickers',
    secondaryCtaLabel: 'Fazer Stickers Animados',
    secondaryCtaHref: '/stickers/animados',
    filterCategories: ['Reacções', 'Animais', 'Angola'],
    tips: [
      {
        title: 'Remoção de fundo local sem limites',
        body: 'Usa a Varinha Mágica para fundos lisos ou o pincel Borracha/Restaurar e máscaras de círculo, estrela ou coração para recorte manual.',
      },
      {
        title: 'Pré-visualiza em modo chat',
        body: 'Activa a pré-visualização em chat para confirmar o contraste do contorno antes de descarregar em WebP ou PNG.',
      },
      {
        title: 'Organiza pacotes em ZIP',
        body: 'Reúne até 30 stickers com ícone 96×96 e exporta um ficheiro .zip pronto para apps compatíveis de importação de figurinhas.',
      },
    ],
    faqs: [
      {
        question: 'O FlowMeme instala o pacote automaticamente dentro do WhatsApp?',
        answer:
          'Por restrições dos navegadores web, o FlowMeme exporta os stickers em WebP/PNG (512×512) e pacotes completos em .zip para importares através de uma aplicação compatível de stickers.',
      },
    ],
    relatedLinks: [
      { label: 'Stickers Animados (GIF e WebP)', href: '/stickers/animados' },
      { label: 'Editor de Memes', href: '/editor' },
      { label: 'Biblioteca de Stickers', href: '/biblioteca?tab=stickers' },
    ],
  },
  {
    slug: 'stickers-animados',
    route: '/stickers/animados',
    seoTitle: 'Criar Stickers Animados para WhatsApp (GIF e WebP) | FlowMeme',
    metaDescription:
      'Converte GIFs ou fotos em stickers animados 512×512 WebP e GIF com validação automática de duração e peso até 500 KB.',
    h1: 'Criador de Stickers Animados em WebP e GIF',
    intro:
      'Importa um GIF existente, junta uma sequência de imagens ou aplica efeitos de movimento (Pulsar, Abanar, Flutuar, Rodar e Zoom) a uma foto com texto saltitante.',
    primaryCtaLabel: 'Criar Sticker Animado',
    primaryCtaHref: '/stickers?tab=animado',
    secondaryCtaLabel: 'Stickers Estáticos',
    secondaryCtaHref: '/stickers/whatsapp',
    filterCategories: ['Humor', 'Reacções', 'Tendências'],
    tips: [
      {
        title: 'Mantém a duração abaixo de 5 segundos',
        body: 'Stickers entre 1,5s e 3s ficam mais fluidos e permanecem facilmente abaixo do limite recomendado de 500 KB.',
      },
      {
        title: 'Controla FPS e velocidade',
        body: 'Ajustar para 10–12 FPS reduz drasticamente o tamanho final do ficheiro mantendo animação nítida.',
      },
    ],
    faqs: [
      {
        question: 'Quais formatos de saída são suportados?',
        answer:
          'Podes exportar em WebP animado (ideal para figurinhas modernas) ou GIF clássico, ambos redimensionados automaticamente para 512×512 px.',
      },
    ],
    relatedLinks: [
      { label: 'Stickers Estáticos 512×512', href: '/stickers/whatsapp' },
      { label: 'Criar Vídeo Curto com Som', href: '/criar-video-com-fotos' },
      { label: 'Biblioteca Local', href: '/biblioteca' },
    ],
  },
  {
    slug: 'criar-video-com-fotos',
    route: '/criar-video-com-fotos',
    seoTitle: 'Criar Vídeo Curto com Fotos, Voz e Efeitos Sonoros | FlowMeme',
    metaDescription:
      'Monta vídeos verticais 9:16, quadrados 1:1 ou horizontais 16:9 com fotos, voz pelo microfone, efeitos sonoros e legendas cronometradas.',
    h1: 'Criar Vídeos Curtos com Fotos, Voz e Efeitos Sonoros',
    intro:
      'Ideal para Estados do WhatsApp, Reels, Shorts e TikTok. Combina imagens ou clips de vídeo com efeitos sonoros originais offline, gravação de microfone e legendas temporizadas.',
    primaryCtaLabel: 'Abrir Criador de Vídeo',
    primaryCtaHref: '/video',
    secondaryCtaLabel: 'Explorar Sons Disponíveis',
    secondaryCtaHref: '/biblioteca?tab=sons',
    filterCategories: ['Tendências', 'Humor', 'Angola'],
    tips: [
      {
        title: 'Escolhe o formato certo para o destino',
        body: 'Usa 9:16 (Vertical) para Status do WhatsApp, Reels e TikTok; 1:1 para feeds quadrados; e 16:9 para YouTube.',
      },
      {
        title: 'Sincroniza legendas curtas',
        body: 'Divide a piada ou história em 2 ou 3 legendas rápidas com tempos de início e fim claros para prender a atenção.',
      },
    ],
    faqs: [
      {
        question: 'Preciso de enviar os meus áudios ou vídeos para a nuvem?',
        answer:
          'Não. A mistura de áudio e vídeo é renderizada directamente no navegador via Web Audio API e Canvas.',
      },
    ],
    relatedLinks: [
      { label: 'Biblioteca de Sons', href: '/biblioteca?tab=sons' },
      { label: 'Memes de Futebol', href: '/memes/futebol' },
      { label: 'Stickers para WhatsApp', href: '/stickers/whatsapp' },
    ],
  },
];

export function getSeoPageByRoute(route: string): SeoLandingPageDef | undefined {
  return SEO_LANDING_PAGES.find((p) => p.route === route);
}

export function getTemplateSeoMetadata(template: MemeTemplate) {
  const baseUrl = getSiteBaseUrl();
  const canonicalPath = `/modelos/${template.slug}`;
  const title = `${template.title} — Modelo de Meme Grátis | FlowMeme`;
  const description = `${template.description} Personaliza o modelo "${template.title}" (${template.category}) em português no FlowMeme e exporta para WhatsApp.`;

  return {
    title,
    description,
    canonicalUrl: `${baseUrl}${canonicalPath}`,
    canonicalPath,
    keywords: [template.title, template.category, 'meme grátis', 'FlowMeme', ...template.tags],
    ogImage: template.imageUrl ? `${baseUrl}${template.imageUrl}` : `${baseUrl}/pwa-512x512.png`,
  };
}

export function getRelatedTemplatesForModel(template: MemeTemplate): MemeTemplate[] {
  const sameCategory = MEME_TEMPLATES.filter(
    (t) => t.id !== template.id && t.category === template.category
  );
  const others = MEME_TEMPLATES.filter(
    (t) => t.id !== template.id && t.category !== template.category
  );
  return [...sameCategory, ...others].slice(0, 3);
}
