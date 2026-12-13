import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMonetagConfig,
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

test('Monetag defaults to completely inactive when no official zone credentials are set', () => {
  const cfg = buildMonetagConfig({});
  assert.equal(cfg.globalEnabled, false);
  assert.equal(cfg.formats.vignette.enabled, false);
  assert.equal(cfg.formats.inPagePush.enabled, false);
  assert.equal(cfg.slots['home-feed'].enabled, false);
  assert.equal(resolveAdSlotPolicy('home-feed', '/', undefined, cfg), null);
  assert.equal(isRouteAllowedForFormat('/', cfg.formats.vignette, cfg), false);
});

test('Monetag enforces HTTPS scripts, numeric zone IDs, and excludes studios/admin/offline/privacy', () => {
  const cfg = buildMonetagConfig({
    NEXT_PUBLIC_MONETAG_ENABLED: 'true',
    NEXT_PUBLIC_MONETAG_VIGNETTE_ZONE_ID: '1234567',
    NEXT_PUBLIC_MONETAG_VIGNETTE_SCRIPT_URL: 'https://alwingulla.com/88/tag.min.js',
    NEXT_PUBLIC_MONETAG_INPAGE_PUSH_ENABLED: 'false',
    NEXT_PUBLIC_MONETAG_INPAGE_PUSH_ZONE_ID: '7654321',
    NEXT_PUBLIC_MONETAG_INPAGE_PUSH_SCRIPT_URL: 'https://alwingulla.com/88/push.js',
    NEXT_PUBLIC_MONETAG_HOME_ZONE_ID: '9988776',
    NEXT_PUBLIC_MONETAG_LIBRARY_ZONE_ID: '1122334',
    NEXT_PUBLIC_MONETAG_SEO_ZONE_ID: '4455667',
  });

  // Vignette enabled on content/discovery routes, blocked on studios & sensitive routes
  assert.equal(cfg.formats.vignette.enabled, true);
  assert.equal(cfg.formats.inPagePush.enabled, false);
  assert.equal(isRouteAllowedForFormat('/', cfg.formats.vignette, cfg), true);
  assert.equal(isRouteAllowedForFormat('/biblioteca', cfg.formats.vignette, cfg), true);
  assert.equal(isRouteAllowedForFormat('/memes/angola', cfg.formats.vignette, cfg), true);

  for (const blockedRoute of ['/editor', '/stickers', '/video', '/privacidade', '/offline', '/admin']) {
    assert.equal(
      isRouteAllowedForFormat(blockedRoute, cfg.formats.vignette, cfg),
      false,
      `Vignette must not run on ${blockedRoute}`
    );
  }

  // Slot route enforcement
  assert.ok(resolveAdSlotPolicy('home-feed', '/', undefined, cfg));
  assert.equal(resolveAdSlotPolicy('home-feed', '/editor', undefined, cfg), null);
  assert.ok(resolveAdSlotPolicy('library-infeed', '/biblioteca', undefined, cfg));
  assert.ok(resolveAdSlotPolicy('seo-page-mid', '/memes/angola', undefined, cfg));
  assert.equal(resolveAdSlotPolicy('seo-page-mid', '/privacidade', undefined, cfg), null);

  // Reject insecure http:// script URLs
  const insecureCfg = buildMonetagConfig({
    NEXT_PUBLIC_MONETAG_ENABLED: 'true',
    NEXT_PUBLIC_MONETAG_VIGNETTE_ZONE_ID: '1234567',
    NEXT_PUBLIC_MONETAG_VIGNETTE_SCRIPT_URL: 'http://insecure.example/tag.js',
  });
  assert.equal(insecureCfg.formats.vignette.enabled, false);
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
