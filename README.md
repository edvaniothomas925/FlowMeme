# FlowMeme — Cria. Diverte. Partilha.

**FlowMeme** é um estúdio criativo gratuito, rápido e focado em privacidade, integrado no ecossistema **FlowBusiness**, pensado para criadores de conteúdo, pequenas empresas e utilizadores de WhatsApp em Angola e nos países lusófonos.

---

## Funcionalidades Implementadas

- **Editor de Memes (`/editor`)**:
  - Upload de imagens (clique ou arrastar e largar), importação por URL (com validação), captura pela câmara e fundos de cor sólida.
  - Múltiplas camadas de texto editáveis, arrastáveis e rotacionáveis com fontes variadas, contorno, sombra, alinhamento e maiúsculas.
  - Emojis, formas (balões de fala, setas, rectângulos, círculos, estrelas, barra de censura), gestor de camadas, desfazer/refazer e zoom.
  - Exportação real em **PNG**, **JPG** e **WebP** com controlo de qualidade e resolução (`0.5×`, `1×`, `2×`).
- **Criador de Stickers Estáticos e Animados (`/stickers`)**:
  - Canvas transparente `512×512px`, remoção de fundo local (Varinha Mágica + Borracha/Pincel de Restauro + Recorte por Forma), contorno branco/colorido e pré-visualização em fundo de chat.
  - Importação de GIFs animados, sequências de imagens ou animação por movimento de imagem única, com controlo de duração, velocidade, FPS e repetição.
  - Exportação em **WebP** (incluindo WebP animado via muxer RIFF nativo), **PNG** e **GIF**, além de pacotes exportados em **ZIP**.
- **Criador de Vídeos Curtos com Som (`/video`)**:
  - Formatos `1:1`, `9:16` e `16:9` (claramente separados dos stickers tradicionais).
  - Importação de imagem ou vídeo, legendas cronometradas, gravação de voz pelo microfone, importação de áudio e biblioteca de efeitos sonoros sintetizados offline via Web Audio API.
  - Exportação combinando canvas e áudio via `MediaRecorder` (`MP4` quando suportado pelo navegador ou `WebM`).
- **Biblioteca de Conteúdos (`/biblioteca`)**:
  - 10 categorias incluindo **Angola**, pesquisa, favoritos, histórico local, stickers guardados e sons originais.
- **PWA e Privacidade (`/privacidade`, `/offline`)**:
  - Instalável (Web App Manifest, ícones PNG/SVG, Service Worker e página offline).
  - Processamento 100% local e armazenamento em IndexedDB com opção de limpar dados locais.

---

## Tecnologias

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 + Lucide Icons
- HTML5 Canvas 2D, Web Audio API, MediaRecorder, IndexedDB
- `jszip`, `gifuct-js`, `gifenc` + muxer RIFF Animated WebP em TypeScript

---

## Instalação, Desenvolvimento e Build

```bash
npm install
npm run dev
```

Para validar tipos, lint e build de produção:

```bash
npm run lint
npm run build
```

---

## Deploy na Vercel

1. Importar o repositório no painel da Vercel (preset **Next.js**).
2. Comando de build: `npm run build`.
3. Nenhuma variável de ambiente obrigatória ou base de dados externa é necessária para as funcionalidades principais.

---

## Limitações Conhecidas

- **Remoção automática de fundo**: utiliza algoritmo local de cor/varinha mágica, funcionando melhor em fundos uniformes; fundos complexos devem ser ajustados com a borracha manual ou recorte por forma.
- **Exportação de vídeo**: depende do suporte de codecs `MediaRecorder` do navegador (`MP4` nativo em Safari/Chromium compatíveis; `WebM` como alternativa padrão noutros navegadores).
- **Pacotes de stickers**: são exportados em arquivo `.zip` (`WebP 512×512` + `tray_icon.png 96×96`) para importação manual em aplicações compatíveis; a aplicação web não instala pacotes directamente no WhatsApp.
- **Imagens importadas por URL**: sites externos sem cabeçalhos CORS podem impedir a exportação do canvas por segurança do navegador.
