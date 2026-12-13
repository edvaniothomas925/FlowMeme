import type { MetadataRoute } from 'next';
import { getSiteBaseUrl, SEO_LANDING_PAGES } from '@/lib/seo-data';
import { MEME_TEMPLATES } from '@/lib/templates-data';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteBaseUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/editor`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/stickers`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/video`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/biblioteca`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/privacidade`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
  ];

  const seoRoutes: MetadataRoute.Sitemap = SEO_LANDING_PAGES.map((page) => ({
    url: `${baseUrl}${page.route}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const templateRoutes: MetadataRoute.Sitemap = MEME_TEMPLATES.map((tpl) => ({
    url: `${baseUrl}/modelos/${tpl.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  return [...staticRoutes, ...seoRoutes, ...templateRoutes];
}
