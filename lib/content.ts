/**
 * Content loader - reads from external content repository
 */

import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import * as yaml from 'js-yaml';
import readingTime from 'reading-time';
import type {
  Locale,
  SiteConfig,
  Category,
  TutorialMeta,
  TutorialFrontmatter,
  Tutorial,
  TutorialSummary,
  UIStrings,
  Roadmap,
} from './types';

/**
 * Get the content directory.
 * Defaults to ../1hour-guide-content relative to the framework root.
 * Can be overridden via CONTENT_DIR env var.
 */
export function getContentDir(): string {
  if (process.env.CONTENT_DIR) {
    return path.resolve(process.env.CONTENT_DIR);
  }
  return path.resolve(process.cwd(), '../1hour-guide-content');
}

/**
 * Load site configuration (cached per process)
 */
let siteConfigCache: SiteConfig | null = null;
export function getSiteConfig(): SiteConfig {
  if (siteConfigCache) return siteConfigCache;
  const filePath = path.join(getContentDir(), 'site.yaml');
  const raw = fs.readFileSync(filePath, 'utf-8');
  siteConfigCache = yaml.load(raw) as SiteConfig;
  return siteConfigCache;
}

/**
 * Load categories (cached per process)
 */
let categoriesCache: Category[] | null = null;
export function getCategories(): Category[] {
  if (categoriesCache) return categoriesCache;
  const filePath = path.join(getContentDir(), 'categories.yaml');
  const raw = fs.readFileSync(filePath, 'utf-8');
  categoriesCache = yaml.load(raw) as Category[];
  return categoriesCache;
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return getCategories().find((c) => c.slug === slug);
}

/**
 * Get supported locales from site config
 */
export function getLocales(): Locale[] {
  return getSiteConfig().locales;
}

/**
 * Get default locale
 */
export function getDefaultLocale(): Locale {
  return getSiteConfig().defaultLocale;
}

/**
 * Validate a locale string
 */
export function isValidLocale(locale: string): locale is Locale {
  return getLocales().includes(locale as Locale);
}

/**
 * Load UI strings for a locale (cached per locale)
 */
const uiStringsCache: Partial<Record<Locale, UIStrings>> = {};
export function getUIStrings(locale: Locale): UIStrings {
  if (uiStringsCache[locale]) return uiStringsCache[locale]!;
  const filePath = path.join(getContentDir(), 'i18n', `${locale}.yaml`);
  const raw = fs.readFileSync(filePath, 'utf-8');
  const parsed = yaml.load(raw) as UIStrings;
  uiStringsCache[locale] = parsed;
  return parsed;
}

/**
 * Get all tutorial slugs
 */
export function getAllTutorialSlugs(): string[] {
  const tutorialsDir = path.join(getContentDir(), 'tutorials');
  if (!fs.existsSync(tutorialsDir)) return [];
  return fs
    .readdirSync(tutorialsDir)
    .filter((name) => {
      const fullPath = path.join(tutorialsDir, name);
      return fs.statSync(fullPath).isDirectory();
    });
}

/**
 * Load tutorial metadata for a slug
 */
export function getTutorialMeta(slug: string): TutorialMeta | null {
  const metaPath = path.join(getContentDir(), 'tutorials', slug, 'meta.yaml');
  if (!fs.existsSync(metaPath)) return null;
  const raw = fs.readFileSync(metaPath, 'utf-8');
  const meta = yaml.load(raw) as TutorialMeta;
  // js-yaml parses unquoted `date: 2026-06-20` into a JS Date. Normalize to
  // a YYYY-MM-DD string so downstream (metadata, JSON-LD, sort) gets a stable
  // primitive.
  if (meta && (meta as unknown as { date: unknown }).date instanceof Date) {
    const d = (meta as unknown as { date: Date }).date;
    (meta as unknown as { date: string }).date = d.toISOString().slice(0, 10);
  }
  return meta;
}

/**
 * Check if a locale version of a tutorial is published
 */
export function isTutorialPublishedInLocale(meta: TutorialMeta, locale: Locale): boolean {
  if (!meta.published) return false;
  const t = meta.translations?.[locale];
  return t?.status === 'published';
}

/**
 * Get available locales for a tutorial
 */
export function getTutorialAvailableLocales(meta: TutorialMeta): Locale[] {
  if (!meta.published || !meta.translations) return [];
  const locales: Locale[] = [];
  for (const [loc, info] of Object.entries(meta.translations)) {
    if (info.status === 'published') {
      locales.push(loc as Locale);
    }
  }
  return locales;
}

/**
 * Load a single tutorial (meta + frontmatter + content)
 */
export function getTutorial(slug: string, locale: Locale): Tutorial | null {
  const meta = getTutorialMeta(slug);
  if (!meta) return null;
  if (!isTutorialPublishedInLocale(meta, locale)) return null;

  const mdxPath = path.join(getContentDir(), 'tutorials', slug, `${locale}.mdx`);
  if (!fs.existsSync(mdxPath)) return null;

  const raw = fs.readFileSync(mdxPath, 'utf-8');
  const { data, content } = matter(raw);
  const frontmatter = data as TutorialFrontmatter;
  const stats = readingTime(content);

  return {
    meta,
    locale,
    frontmatter,
    content,
    readingTime: Math.ceil(stats.minutes),
    availableLocales: getTutorialAvailableLocales(meta),
  };
}

/**
 * Get all tutorial summaries for a given locale (published + translated)
 */
export function getAllTutorials(locale: Locale): TutorialSummary[] {
  const slugs = getAllTutorialSlugs();
  const summaries: TutorialSummary[] = [];

  for (const slug of slugs) {
    const meta = getTutorialMeta(slug);
    if (!meta) continue;
    if (!isTutorialPublishedInLocale(meta, locale)) continue;

    const mdxPath = path.join(getContentDir(), 'tutorials', slug, `${locale}.mdx`);
    if (!fs.existsSync(mdxPath)) continue;

    const raw = fs.readFileSync(mdxPath, 'utf-8');
    const { data } = matter(raw);
    const fm = data as TutorialFrontmatter;

    summaries.push({
      slug: meta.slug,
      category: meta.category,
      difficulty: meta.difficulty,
      duration: meta.duration,
      tags: meta.tags,
      date: meta.date,
      cover: meta.cover,
      title: fm.title,
      description: fm.description,
      locale,
      availableLocales: getTutorialAvailableLocales(meta),
    });
  }

  // Sort by date desc
  return summaries.sort((a, b) => (a.date < b.date ? 1 : -1));
}

/**
 * Get tutorials by category
 */
export function getTutorialsByCategory(locale: Locale, categorySlug: string): TutorialSummary[] {
  return getAllTutorials(locale).filter((t) => t.category === categorySlug);
}

/**
 * CTA configuration (content/cta.yaml, optional).
 * Product CTA cards at the end of mapped tutorials. Absent file => no CTAs.
 */
export interface CTAProduct {
  name: Record<string, string>;
  tagline?: Record<string, string>;
  url: string;
}

export interface CTAConfig {
  products: Record<string, CTAProduct>;
  pages: Record<string, { product: string; text?: Record<string, string> }>;
}

export interface ResolvedCTA {
  name: string;
  tagline: string;
  text: string;
  url: string; // product url + UTM params
}

let ctaConfigCache: CTAConfig | null | undefined;
export function getCTAConfig(): CTAConfig | null {
  if (ctaConfigCache !== undefined) return ctaConfigCache;
  const filePath = path.join(getContentDir(), 'cta.yaml');
  if (!fs.existsSync(filePath)) {
    ctaConfigCache = null;
    return null;
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  ctaConfigCache = yaml.load(raw) as CTAConfig;
  return ctaConfigCache;
}

/** Resolve the product CTA for a (locale, slug) pair. Returns null when unmapped. */
export function getCTAForPage(slug: string, locale: Locale): ResolvedCTA | null {
  const cfg = getCTAConfig();
  if (!cfg?.products || !cfg.pages) return null;
  const page = cfg.pages[`${locale}/${slug}`] ?? cfg.pages[slug];
  if (!page) return null;
  const product = cfg.products[page.product];
  if (!product) return null;
  const utm = `utm_source=1hour.guide&utm_medium=cta&utm_campaign=${slug}`;
  const base = product.url.endsWith('/') ? product.url.slice(0, -1) : product.url;
  return {
    name: product.name?.[locale] ?? product.name?.en ?? page.product,
    tagline: product.tagline?.[locale] ?? product.tagline?.en ?? '',
    text: page.text?.[locale] ?? page.text?.en ?? '',
    url: `${base}/?${utm}`,
  };
}

/** Same-category tutorials (excluding self), newest first. */
export function getRelatedTutorials(
  slug: string,
  locale: Locale,
  categorySlug: string,
  n = 3,
): TutorialSummary[] {
  return getTutorialsByCategory(locale, categorySlug)
    .filter((t) => t.slug !== slug)
    .slice(0, n);
}

/**
 * Load roadmap (cached per process)
 */
let roadmapCache: Roadmap | null = null;
export function getRoadmap(): Roadmap {
  if (roadmapCache) return roadmapCache;
  const filePath = path.join(getContentDir(), 'roadmap.yaml');
  const raw = fs.readFileSync(filePath, 'utf-8');
  roadmapCache = yaml.load(raw) as Roadmap;
  return roadmapCache;
}

/**
 * Load topics.yaml (upcoming / pipeline). Returns null if file not present
 * (e.g. in dev without topics synced).
 */
export interface TopicItem {
  slug: string;
  category: string;
  status: 'pending' | 'published' | 'draft' | string;
  priority?: string;
  topic?: string;
}
let topicsCache: TopicItem[] | null | undefined;
export function getTopics(): TopicItem[] | null {
  if (topicsCache !== undefined) return topicsCache;
  const filePath = path.join(getContentDir(), 'topics.yaml');
  if (!fs.existsSync(filePath)) {
    topicsCache = null;
    return null;
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  const data = yaml.load(raw) as { queue?: TopicItem[] };
  topicsCache = data?.queue ?? [];
  return topicsCache;
}

/** Count pending topics in given categories (for roadmap "upcoming" badge). */
export function countUpcomingByCategories(categories: string[]): number {
  const topics = getTopics();
  if (!topics) return 0;
  const set = new Set(categories);
  return topics.filter((t) => t.status === 'pending' && set.has(t.category)).length;
}

/**
 * Load ALTI test data (cached per process)
 */
let altiCache: import('./types').ALTIData | null = null;
export function getALTI(): import('./types').ALTIData {
  if (altiCache) return altiCache;
  const filePath = path.join(getContentDir(), 'alti.yaml');
  const raw = fs.readFileSync(filePath, 'utf-8');
  altiCache = yaml.load(raw) as import('./types').ALTIData;
  return altiCache;
}
