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
  ResolvedLearningPath,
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
  // js-yaml parses unquoted ISO dates into JS Dates. Normalize both date fields
  // so downstream metadata, JSON-LD, sorting, and formatting get stable strings.
  const dateFields = meta as unknown as { date: unknown; updated?: unknown };
  for (const key of ['date', 'updated'] as const) {
    const value = dateFields[key];
    if (value instanceof Date) dateFields[key] = value.toISOString().slice(0, 10);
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
  const c = frontmatter.challenge;
  const nonempty = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
  if (c !== undefined && (!c || !Number.isSafeInteger(c.version) || c.version < 1 ||
    (c.localTest !== undefined && (!c.localTest || !nonempty(c.localTest.command) || !nonempty(c.localTest.source))) ||
    !nonempty(c.title) || !nonempty(c.prompt) || !Array.isArray(c.checks) ||
    !c.checks.length || !c.checks.every(nonempty) || new Set(c.checks).size !== c.checks.length)) {
    throw new Error(`Invalid challenge: ${slug}/${locale}`);
  }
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
      hasChallenge: fm.challenge !== undefined,
        report: fm.challenge && { version: fm.challenge.version, total: fm.challenge.checks.length },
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

/** Resolve only paths whose complete lesson sequence is published in this locale. */
export function getLearningPaths(locale: Locale): ResolvedLearningPath[] {
  const paths = getRoadmap().paths ?? [];
  const bySlug = new Map(getAllTutorials(locale).map((tutorial) => [tutorial.slug, tutorial]));

  const edges = new Map<string, Set<string>>();
  for (const { tutorials, id } of paths) {
    if (!tutorials.length) throw new Error(`Empty path: ${id}`);
    tutorials.forEach((slug, i) => {
      if (!bySlug.has(slug)) throw new Error(`Missing ${locale}/${slug} in ${id}`);
      if (!edges.has(slug)) edges.set(slug, new Set());
      if (i) edges.get(tutorials[i - 1])!.add(slug);
    });
  }
  const active = new Set<string>(), done = new Set<string>();
  function visit(slug: string) {
    if (active.has(slug)) throw new Error(`Path cycle: ${slug}`);
    if (done.has(slug)) return;
    active.add(slug);
    edges.get(slug)?.forEach(visit);
    active.delete(slug);
    done.add(slug);
  }
  edges.forEach((_, slug) => visit(slug));

  return paths.flatMap((learningPath) => {
    const tutorials = learningPath.tutorials
      .map((slug) => bySlug.get(slug))
      .filter((tutorial): tutorial is TutorialSummary => Boolean(tutorial));
    if (tutorials.length !== learningPath.tutorials.length || tutorials.length === 0) return [];

    return [{
      id: learningPath.id,
      outcome: learningPath.outcome[locale],
      description: learningPath.description[locale],
      tutorials,
      totalDuration: tutorials.reduce((total, tutorial) => total + tutorial.duration, 0),
    }];
  });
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
