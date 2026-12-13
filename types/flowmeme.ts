export type TemplateCategory =
  | 'Angola'
  | 'Futebol'
  | 'Relacionamentos'
  | 'Fim do mês'
  | 'Trabalho'
  | 'Escola'
  | 'Humor'
  | 'Reacções'
  | 'Animais'
  | 'Amor'
  | 'Amizade'
  | 'Tecnologia'
  | 'Negócios'
  | 'Tendências';

export type LayerType = 'text' | 'emoji' | 'shape' | 'image';

export type ShapeKind = 'rect' | 'circle' | 'bubble' | 'arrow' | 'censor' | 'star';

export interface BaseLayer {
  id: string;
  type: LayerType;
  x: number; // center x in canvas coordinates
  y: number; // center y in canvas coordinates
  width: number;
  height: number;
  rotation: number; // degrees
  opacity: number; // 0..1
  visible: boolean;
}

export interface TextLayer extends BaseLayer {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: '400' | '600' | '700' | '900';
  color: string;
  strokeColor: string;
  strokeWidth: number;
  shadowBlur: number;
  align: 'left' | 'center' | 'right';
  uppercase: boolean;
  backgroundColor?: string;
}

export interface EmojiLayer extends BaseLayer {
  type: 'emoji';
  emoji: string;
  size: number;
}

export interface ShapeLayer extends BaseLayer {
  type: 'shape';
  shape: ShapeKind;
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
}

export interface ImageLayer extends BaseLayer {
  type: 'image';
  src: string;
  label: string;
}

export type MemeLayer = TextLayer | EmojiLayer | ShapeLayer | ImageLayer;

export type AspectPreset = 'original' | '1:1' | '4:5' | '16:9' | '9:16';

export interface MemeProject {
  id: string;
  title: string;
  kind: 'meme' | 'sticker' | 'video';
  canvasWidth: number;
  canvasHeight: number;
  backgroundColor: string;
  imageDataUrl?: string; // base image data URL or template URL
  layers: MemeLayer[];
  thumbnailDataUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SponsorshipMeta {
  campaignId: string;
  sponsorName: string;
  badgeLabel: string;
  ctaLabel?: string;
  ctaUrl?: string;
  active: boolean;
}

export interface MemeTemplate {
  id: string;
  slug: string;
  title: string;
  category: TemplateCategory;
  description: string;
  tags: string[];
  imageUrl?: string; // local /templates/*.jpg or generated panel layout
  panelLayout?: {
    kind:
      | 'split-vertical'
      | 'split-horizontal'
      | 'breaking-news'
      | 'chart-up'
      | 'brain-levels'
      | 'angola-card'
      | 'football-card'
      | 'payday-card';
    accentColor: string;
    secondaryColor: string;
    labels?: string[];
  };
  width: number;
  height: number;
  defaultLayers: Omit<TextLayer, 'id'>[];
  popular?: boolean;
  sponsorship?: SponsorshipMeta;
}

export interface SponsorshipCampaign {
  id: string;
  kind: 'sticker-pack' | 'meme-template' | 'thematic-campaign' | 'direct-banner';
  sponsorName: string;
  title: string;
  description: string;
  targetCategory?: TemplateCategory;
  ctaLabel: string;
  ctaUrl: string;
  active: boolean;
  startsAt?: string;
  endsAt?: string;
}

export interface LocalAnalyticsSummary {
  memeExports: number;
  stickerExports: number;
  videoExports: number;
  shares: number;
  studioTransitions: number;
  lastUpdatedAt: number;
}

export interface SavedSticker {
  id: string;
  name: string;
  animated: boolean;
  mimeType: 'image/webp' | 'image/png' | 'image/gif';
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  durationMs?: number;
  createdAt: number;
}

export interface StickerPack {
  id: string;
  name: string;
  author: string;
  trayIconDataUrl?: string;
  stickerIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface VideoSubtitle {
  id: string;
  text: string;
  startSec: number;
  endSec: number;
  position: 'top' | 'middle' | 'bottom';
  color: string;
  backgroundColor: string;
}

export interface SoundEffectItem {
  id: string;
  name: string;
  category: string;
  durationSec: number;
  description: string;
  presetKey:
    | 'badumtss'
    | 'horn'
    | 'dramatic'
    | 'victory'
    | 'fail'
    | 'applause'
    | 'groove'
    | 'whoosh';
}

export type ExportFormat = 'png' | 'jpeg' | 'webp';
