import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MONETAG_CONFIG,
  isRouteAllowedForFormat,
  resolveAdSlotPolicy,
} from './monetag-config';
import {
  getRelatedTemplatesForModel,
  getSeoPageByRoute,
  getTemplateSeoMetadata,
  SEO_LANDING_PAGES,
} from './seo-data';
import {
  getTemplateByIdOrSlug,
  MEME_TEMPLATES,
  TEMPLATE_CATEGORIES,
} from './templates-data';
import { getActiveSponsorships } from './sponsorship-config';

test('Monetag uses the supplied FlowMeme Vignette zone directly from source code', () => {
  const cfg = MONETAG_CONFIG;
  assert.equal(cfg.globalEnabled, true);
  assert.equal(cfg.formats.vignette.enabled, true);
  assert.equal(cfg.formats.vignette.zoneId, '12486124');
  assert.equal(cfg.formats.vignette.scriptUrl, 'https://n6wxm.com/vignette.min.js');
  assert.equal(cfg.formats.inPagePush.enabled, false);
  assert.equal(isRouteAllowedForFormat('/', cfg.formats.vignette, cfg), true);
  assert.equal(isRouteAllowedForFormat('/biblioteca', cfg.formats.vignette, cfg), true);
  assert.equal(isRouteAllowedForFormat('/memes/angola', cfg.formats.vignette, cfg), true);
});

test('Monetag blocks studio and sensitive routes and does not render unconfigured display slots', () => {
  const cfg = MONETAG_CONFIG;
  for (const blockedRoute of ['/editor', '/stickers', '/video', '/privacidade', '/offline', '/admin']) {
    assert.equal(
      isRouteAllowedForFormat(blockedRoute, cfg.formats.vignette, cfg),
      false,
      `Vignette must not run on ${blockedRoute}`
    );
  }

  assert.equal(resolveAdSlotPolicy('home-feed', '/', undefined, cfg), null);
  assert.equal(resolveAdSlotPolicy('library-infeed', '/biblioteca', undefined, cfg), null);
  assert.equal(resolveAdSlotPolicy('seo-page-mid', '/memes/angola', undefined, cfg), null);
  assert.equal(isRouteAllowedForFormat('/stickers/whatsapp', cfg.formats.vignette, cfg), true);
  assert.equal(resolveAdSlotPolicy('home-feed', '/editor', '1234567', cfg), null);
});

test('Monetag rejects non-HTTPS script URLs and invalid zone IDs', () => {
  const invalidFormat = {
    ...MONETAG_CONFIG.formats.vignette,
    zoneId: 'not-a-zone',
    scriptUrl: 'http://insecure.example/tag.js',
  };
  assert.equal(isRouteAllowedForFormat('/', invalidFormat, MONETAG_CONFIG), false);
});

test('SEO landing pages have unique routes, titles, meta descriptions, and valid lookup', () => {
  assert.ok(SEO_LANDING_PAGES.length >= 7);
  const routes = new Set(SEO_LANDING_PAGES.map((p) => p.route));
  const titles = new Set(SEO_LANDING_PAGES.map((p) => p.seoTitle));
  const descs = new Set(SEO_LANDING_PAGES.map((p) => p.metaDescription));

  assert.equal(routes.size, SEO_LANDING_PAGES.length);
  assert.equal(titles.size, SEO_LANDING_PAGES.length);
  assert.equal(descs.size, SEO_LANDING_PAGES.length);

  for (const route of [
    '/memes/angola',
    '/memes/fim-do-mes',
    '/memes/relacionamento',
    '/memes/futebol',
    '/stickers/whatsapp',
    '/stickers/animados',
    '/criar-video-com-fotos',
  ]) {
    assert.ok(getSeoPageByRoute(route), `Missing SEO page for ${route}`);
  }
});

test('MEME_TEMPLATES have unique IDs and slugs, cover key categories, and generate valid SEO metadata', () => {
  const ids = new Set(MEME_TEMPLATES.map((t) => t.id));
  const slugs = new Set(MEME_TEMPLATES.map((t) => t.slug));
  assert.equal(ids.size, MEME_TEMPLATES.length);
  assert.equal(slugs.size, MEME_TEMPLATES.length);

  for (const requiredCat of ['Angola', 'Futebol', 'Relacionamentos', 'Fim do mês'] as const) {
    assert.ok(TEMPLATE_CATEGORIES.includes(requiredCat));
    assert.ok(
      MEME_TEMPLATES.some((t) => t.category === requiredCat),
      `Expected at least one template in category ${requiredCat}`
    );
  }

  const catJudge = getTemplateByIdOrSlug('gato-juiz');
  assert.ok(catJudge);
  assert.equal(catJudge.id, 'cat-judge');

  const meta = getTemplateSeoMetadata(catJudge);
  assert.ok(meta.title.includes(catJudge.title));
  assert.equal(meta.canonicalPath, '/modelos/gato-juiz');

  const related = getRelatedTemplatesForModel(catJudge);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.id !== catJudge.id));
});

test('Sponsorship architecture defaults to inactive with zero fake campaigns', () => {
  assert.deepEqual(getActiveSponsorships(), []);
});
