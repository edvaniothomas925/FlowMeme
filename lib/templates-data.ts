import type { MemeTemplate, TemplateCategory } from '../types/flowmeme';

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Angola',
  'Futebol',
  'Relacionamentos',
  'Fim do mês',
  'Trabalho',
  'Escola',
  'Humor',
  'Reacções',
  'Animais',
  'Tendências',
  'Negócios',
  'Tecnologia',
  'Amizade',
];

function makeBaseTextLayer(
  text: string,
  y: number,
  fontSize = 54,
  overrides: Partial<MemeTemplate['defaultLayers'][number]> = {}
): MemeTemplate['defaultLayers'][number] {
  return {
    type: 'text',
    text,
    x: 540,
    y,
    width: 920,
    height: Math.round(fontSize * 1.45),
    rotation: 0,
    opacity: 1,
    visible: true,
    fontFamily: 'Impact',
    fontSize,
    fontWeight: '900',
    color: '#FFFFFF',
    strokeColor: '#000000',
    strokeWidth: 7,
    shadowBlur: 4,
    align: 'center',
    uppercase: true,
    ...overrides,
  };
}

export const MEME_TEMPLATES: MemeTemplate[] = [
  {
    id: 'shocked-office',
    slug: 'choque-no-escritorio',
    title: 'Choque no Escritório',
    category: 'Trabalho',
    description: 'Quando abres o e-mail às 17h58 de sexta-feira.',
    tags: ['trabalho', 'escritório', 'sexta-feira', 'cliente'],
    imageUrl: '/templates/shocked-office.jpg',
    width: 1080,
    height: 810,
    popular: true,
    defaultLayers: [
      makeBaseTextLayer('QUANDO O CLIENTE DIZ', 85, 52),
      makeBaseTextLayer('"É SÓ UMA ALTERAÇÃO RÁPIDA"', 725, 52),
    ],
  },
  {
    id: 'cat-judge',
    slug: 'gato-juiz',
    title: 'Gato Juiz',
    category: 'Animais',
    description: 'Olhar desconfiado para aquela desculpa repetida.',
    tags: ['gato', 'animais', 'desconfiado', 'reacção'],
    imageUrl: '/templates/cat-judge.jpg',
    width: 1080,
    height: 1080,
    popular: true,
    defaultLayers: [
      makeBaseTextLayer('EU A OUVIR O MEU KAMBA', 95, 52),
      makeBaseTextLayer('"AMANHÃ TE TRANSFIRO"', 980, 54),
    ],
  },
  {
    id: 'thinking-strategy',
    slug: 'estrategia-genial',
    title: 'Estratégia Genial',
    category: 'Humor',
    description: 'Aquele plano infalível que só faz sentido na tua cabeça.',
    tags: ['estratégia', 'humor', 'plano', 'salário'],
    imageUrl: '/templates/thinking-strategy.jpg',
    width: 1080,
    height: 810,
    popular: true,
    defaultLayers: [
      makeBaseTextLayer('NÃO PODES GASTAR O SALÁRIO', 85, 50),
      makeBaseTextLayer('SE ELE ACABAR NO DIA 2', 725, 50),
    ],
  },
  {
    id: 'chill-victory',
    slug: 'paz-absoluta',
    title: 'Paz Absoluta',
    category: 'Amizade',
    description: 'Tudo a arder à volta, mas tu já entregaste a tua parte.',
    tags: ['amizade', 'paz', 'grupo', 'calma'],
    imageUrl: '/templates/chill-victory.jpg',
    width: 1080,
    height: 810,
    popular: true,
    defaultLayers: [
      makeBaseTextLayer('EU DEPOIS DE SILENCIAR', 85, 50),
      makeBaseTextLayer('O GRUPO DA FIRMA NO SÁBADO', 725, 48),
    ],
  },
  {
    id: 'two-choices',
    slug: 'dois-botoes',
    title: 'Dois Botões',
    category: 'Tecnologia',
    description: 'O dilema impossível entre duas decisões críticas.',
    tags: ['tecnologia', 'decisão', 'botões', 'dilema'],
    imageUrl: '/templates/two-choices.jpg',
    width: 1080,
    height: 810,
    popular: true,
    defaultLayers: [
      makeBaseTextLayer('DORMIR 8 HORAS', 100, 48, { x: 340, width: 420 }),
      makeBaseTextLayer('TESTAR EM PRODUÇÃO ÀS 23H', 100, 44, { x: 760, width: 460 }),
    ],
  },
  {
    id: 'street-hustle',
    slug: 'negocio-em-alta',
    title: 'Negócio em Alta',
    category: 'Negócios',
    description: 'Alegria pura quando entra a primeira encomenda do dia.',
    tags: ['negócios', 'vendas', 'encomenda', 'luanda'],
    imageUrl: '/templates/street-hustle.jpg',
    width: 1080,
    height: 810,
    popular: true,
    defaultLayers: [
      makeBaseTextLayer('QUANDO O CLIENTE PAGA', 85, 52),
      makeBaseTextLayer('SEM PEDIR DESCONTO', 725, 54),
    ],
  },
  {
    id: 'angola-kumbu',
    slug: 'fim-de-mes-sem-kumbu',
    title: 'Fim de Mês Sem Kumbu',
    category: 'Angola',
    description: 'Cartão clássico de humor angolano para o grupo da família e amigos.',
    tags: ['angola', 'kumbu', 'fim do mês', 'luanda'],
    panelLayout: {
      kind: 'angola-card',
      accentColor: '#DC2626',
      secondaryColor: '#FACC15',
      labels: ['DIA 05: RODÍZIO', 'DIA 25: PÃO COM ÁGUA'],
    },
    width: 1080,
    height: 1080,
    popular: true,
    defaultLayers: [
      makeBaseTextLayer('EU NO DIA 01 VS EU NO DIA 28', 110, 50, {
        color: '#FEF08A',
      }),
      makeBaseTextLayer('SÓ O WI-FI DO VIZINHO SALVA', 960, 48),
    ],
  },
  {
    id: 'angola-luz',
    slug: 'quando-a-luz-vai-embora',
    title: 'Quando a Luz Vai Embora',
    category: 'Angola',
    description: 'Bateria a 3%, sem gerador e o jogo nos descontos.',
    tags: ['angola', 'energia', 'bateria', 'última hora'],
    panelLayout: {
      kind: 'breaking-news',
      accentColor: '#EA580C',
      secondaryColor: '#0F172A',
      labels: ['ÚLTIMA HORA', 'LUANDA EM ALERTA'],
    },
    width: 1280,
    height: 720,
    defaultLayers: [
      makeBaseTextLayer('ÚLTIMA HORA: A LUZ FOI EMBORA', 140, 52, { x: 640 }),
      makeBaseTextLayer('COM 2% DE BATERIA NO TELEMÓVEL', 580, 46, { x: 640 }),
    ],
  },
  {
    id: 'fim-mes-extrato',
    slug: 'saldo-bancario-dia-25',
    title: 'Saldo no Dia 25',
    category: 'Fim do mês',
    description: 'A contagem decrescente até cair o próximo salário na conta.',
    tags: ['fim do mês', 'salário', 'saldo', 'contas'],
    panelLayout: {
      kind: 'payday-card',
      accentColor: '#EA580C',
      secondaryColor: '#09090B',
      labels: ['DIA 01', 'DIA 25'],
    },
    width: 1080,
    height: 1080,
    defaultLayers: [
      makeBaseTextLayer('A ABRIR A APP DO BANCO NO DIA 25', 110, 48, {
        color: '#FDE047',
      }),
      makeBaseTextLayer('SÓ PARA CONFIRMAR SE O ZERO CONTINUA LÁ', 955, 44),
    ],
  },
  {
    id: 'futebol-descontos',
    slug: 'golo-nos-descontos',
    title: 'Golo nos Descontos',
    category: 'Futebol',
    description: 'Placar dramático para zoar os rivais depois do apito final.',
    tags: ['futebol', 'girabola', 'champions', 'golo', 'rival'],
    panelLayout: {
      kind: 'football-card',
      accentColor: '#16A34A',
      secondaryColor: '#052E16',
      labels: ['MINUTO 90+4', 'PLACAR FINAL'],
    },
    width: 1080,
    height: 1080,
    defaultLayers: [
      makeBaseTextLayer('O ÁRBITRO DEU MAIS 8 MINUTOS', 110, 50, {
        color: '#86EFAC',
      }),
      makeBaseTextLayer('O GRUPO DE FUTEBOL AGORA MESMO', 960, 46),
    ],
  },
  {
    id: 'futebol-var',
    slug: 'revisao-do-var',
    title: 'A Esperar pelo VAR',
    category: 'Futebol',
    description: 'Aquele silêncio tenso antes do árbitro validar ou anular o golo.',
    tags: ['futebol', 'var', 'árbitro', 'reacção'],
    imageUrl: '/templates/shocked-office.jpg',
    width: 1080,
    height: 810,
    defaultLayers: [
      makeBaseTextLayer('EU A FESTEJAR O GOLO', 85, 52),
      makeBaseTextLayer('O VAR A CHAMAR O ÁRBITRO', 725, 52, { color: '#FACC15' }),
    ],
  },
  {
    id: 'amor-mensagem',
    slug: 'visto-as-22h',
    title: 'Visto às 22h',
    category: 'Relacionamentos',
    description: 'Para aquela mensagem lida que nunca mais teve resposta.',
    tags: ['relacionamentos', 'amor', 'whatsapp', 'visto'],
    panelLayout: {
      kind: 'brain-levels',
      accentColor: '#E11D48',
      secondaryColor: '#1F2937',
      labels: ['ENVIOU', 'LEU', 'ONLINE...', 'NÃO RESPONDEU'],
    },
    width: 1080,
    height: 1080,
    defaultLayers: [
      makeBaseTextLayer('DISSE "JÁ TE RESPONDO"', 110, 52, { color: '#FDA4AF' }),
      makeBaseTextLayer('PASSARAM 3 ESTAÇÕES DO ANO', 960, 48),
    ],
  },
  {
    id: 'relacionamento-ciume',
    slug: 'quem-curtiu-a-foto',
    title: 'Investigação no Perfil',
    category: 'Relacionamentos',
    description: 'Quando aparece um comentário suspeito e começa o interrogatório.',
    tags: ['relacionamentos', 'namoro', 'ciúme', 'casal'],
    imageUrl: '/templates/cat-judge.jpg',
    width: 1080,
    height: 1080,
    defaultLayers: [
      makeBaseTextLayer('"É SÓ UMA COLEGA DA FACULDADE"', 95, 48),
      makeBaseTextLayer('EU A VER OS LIKES DE 2021', 975, 48, { color: '#FDA4AF' }),
    ],
  },
  {
    id: 'comparacao-dupla',
    slug: 'comparacao-a-vs-b',
    title: 'Comparação A vs B',
    category: 'Tendências',
    description: 'Formato clássico de dois painéis para comparar escolhas.',
    tags: ['tendências', 'comparação', 'sim', 'não'],
    panelLayout: {
      kind: 'split-vertical',
      accentColor: '#F97316',
      secondaryColor: '#1E293B',
      labels: ['NÃO', 'SIM'],
    },
    width: 1080,
    height: 1080,
    defaultLayers: [
      makeBaseTextLayer('TRABALHAR 12H POR DIA', 260, 48, {
        x: 760,
        width: 480,
        color: '#FFFFFF',
      }),
      makeBaseTextLayer('AUTOMATIZAR COM O FLOWMEME', 780, 46, {
        x: 760,
        width: 480,
        color: '#FDE047',
      }),
    ],
  },
  {
    id: 'expectativa-realidade',
    slug: 'expectativa-vs-realidade',
    title: 'Expectativa vs Realidade',
    category: 'Escola',
    description: 'Dois blocos lado a lado para mostrar a diferença entre planos e prática.',
    tags: ['escola', 'faculdade', 'provas', 'estudo'],
    panelLayout: {
      kind: 'split-horizontal',
      accentColor: '#0EA5E9',
      secondaryColor: '#F43F5E',
      labels: ['EXPECTATIVA', 'REALIDADE'],
    },
    width: 1080,
    height: 810,
    defaultLayers: [
      makeBaseTextLayer('ESTUDAR A SEMANA TODA', 660, 40, {
        x: 270,
        width: 460,
      }),
      makeBaseTextLayer('LER OS SLIDES NO TÁXI', 660, 40, {
        x: 810,
        width: 460,
      }),
    ],
  },
  {
    id: 'grafico-negocios',
    slug: 'negocio-a-subir',
    title: 'Negócio a Subir',
    category: 'Negócios',
    description: 'Gráfico ascendente para vitórias, vendas ou ironias financeiras.',
    tags: ['negócios', 'vendas', 'gráfico', 'crescimento'],
    panelLayout: {
      kind: 'chart-up',
      accentColor: '#16A34A',
      secondaryColor: '#0F172A',
      labels: ['VENDAS +300%'],
    },
    width: 1080,
    height: 810,
    defaultLayers: [
      makeBaseTextLayer('QUANDO VENDES 2 STICKERS', 110, 52),
      makeBaseTextLayer('EMPREENDEDORISMO', 710, 58, { color: '#4ADE80' }),
    ],
  },
  {
    id: 'reacao-segunda',
    slug: 'reuniao-segunda-8h',
    title: 'Reunião às 8h de Segunda',
    category: 'Reacções',
    description: 'Para reagir a reuniões que podiam perfeitamente ser uma mensagem.',
    tags: ['reacções', 'segunda-feira', 'reunião', 'trabalho'],
    imageUrl: '/templates/chill-victory.jpg',
    width: 1080,
    height: 810,
    defaultLayers: [
      makeBaseTextLayer('CHAMADA DE 1 HORA ÀS 8H', 85, 50),
      makeBaseTextLayer('PARA DIZER "VAMOS ALINHAR DEPOIS"', 725, 44),
    ],
  },
];

export function getTemplateByIdOrSlug(idOrSlug: string): MemeTemplate | undefined {
  return MEME_TEMPLATES.find(
    (t) => t.id === idOrSlug || t.slug === idOrSlug
  );
}

/**
 * Generates a crisp local PNG/Canvas image for vector/panel templates
 * so every template renders smoothly on the editor canvas with zero CORS issues.
 */
export function renderPanelTemplateToDataUrl(template: MemeTemplate): string {
  if (typeof document === 'undefined' || !template.panelLayout) {
    return template.imageUrl || '';
  }

  const canvas = document.createElement('canvas');
  canvas.width = template.width;
  canvas.height = template.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const { kind, accentColor, secondaryColor, labels = [] } = template.panelLayout;
  const w = template.width;
  const h = template.height;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, w, h);

  if (kind === 'split-vertical') {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, w / 2, h / 2);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(w / 2, 0, w / 2, h / 2);

    ctx.fillStyle = accentColor;
    ctx.fillRect(0, h / 2, w / 2, h / 2);
    ctx.fillStyle = '#111827';
    ctx.fillRect(w / 2, h / 2, w / 2, h / 2);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 110px Impact, sans-serif';
    ctx.fillStyle = '#F87171';
    ctx.fillText(labels[0] || 'NÃO', w / 4, h / 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(labels[1] || 'SIM', w / 4, (h * 3) / 4);
  } else if (kind === 'split-horizontal') {
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, w / 2, h);
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(w / 2, 0, w / 2, h);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '900 54px Impact, sans-serif';
    ctx.fillText(labels[0] || 'ANTES', w / 4, 100);
    ctx.fillText(labels[1] || 'DEPOIS', (w * 3) / 4, 100);
  } else if (kind === 'breaking-news') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(1, '#1E293B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    ctx.fillStyle = accentColor;
    ctx.fillRect(0, h - 120, w, 120);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[0] || 'ÚLTIMA HORA', w / 2, h - 60);

    ctx.fillStyle = '#DC2626';
    ctx.fillRect(w / 2 - 200, 42, 400, 56);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 28px sans-serif';
    ctx.fillText(labels[1] || 'AO VIVO', w / 2, 71);
  } else if (kind === 'chart-up') {
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    for (let y = 100; y < h; y += 100) {
      ctx.beginPath();
      ctx.moveTo(60, y);
      ctx.lineTo(w - 60, y);
      ctx.stroke();
    }
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(100, h - 160);
    ctx.lineTo(320, h - 220);
    ctx.lineTo(520, h - 190);
    ctx.lineTo(740, h - 420);
    ctx.lineTo(960, 170);
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(980, 145);
    ctx.lineTo(910, 165);
    ctx.lineTo(965, 225);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'angola-card') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#18181B');
    grad.addColorStop(0.5, '#7F1D1D');
    grad.addColorStop(1, '#18181B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = accentColor;
    ctx.fillRect(0, h / 2 - 22, w, 22);
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, h / 2, w, 22);

    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09090B';
    ctx.font = '900 72px Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AO', w / 2, h / 2 + 4);
  } else if (kind === 'football-card') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, secondaryColor);
    grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Pitch lines
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 6;
    ctx.strokeRect(80, 160, w - 160, h - 320);
    ctx.beginPath();
    ctx.moveTo(w / 2, 160);
    ctx.lineTo(w / 2, h - 160);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 110, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 210, h / 2 - 54, 420, 108, 22);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 50px Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[0] || '90+4 MIN', w / 2, h / 2 + 2);
  } else if (kind === 'payday-card') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#09090B');
    grad.addColorStop(1, '#1E293B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Falling bar chart from Dia 01 to Dia 25
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(190, 260, 140, 480);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(470, 480, 140, 260);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(750, 690, 140, 50);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '800 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labels[0] || 'DIA 01', 260, 795);
    ctx.fillText('DIA 15', 540, 795);
    ctx.fillText(labels[1] || 'DIA 25', 820, 795);
  } else if (kind === 'brain-levels') {
    const rowH = h / 4;
    const colors = ['#1E293B', '#334155', '#4C1D95', '#881337'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(0, i * rowH, w, rowH);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, i * rowH + 2, w - 4, rowH - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '900 46px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${i + 1}. ${labels[i] || ''}`, 64, i * rowH + rowH / 2);
    }
  }

  return canvas.toDataURL('image/png');
}
