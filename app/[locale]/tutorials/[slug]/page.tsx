import { getLearningPaths as skillPaths } from '@/lib/content';
import { CourseChallenge } from '@/components/course-challenge';
import { LearnWithAI } from '@/components/learn-with-ai';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { format, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import {
  getTutorial,
  getAllTutorialSlugs,
  getTutorialMeta,
  getCategoryBySlug,
  getUIStrings,
  getSiteConfig,
  isValidLocale,
  isTutorialPublishedInLocale,
  getLocales,
} from '@/lib/content';
import { buildAlternates } from '@/lib/metadata';
import { ReadingProgress } from '@/components/reading-progress';
import { ReadingTimer } from '@/components/reading-timer';
import { MDXContent } from '@/components/mdx-content';
import { RelatedAndCTA } from '@/components/related-and-cta';
import { LessonStepNavigation } from '@/components/mdx/lazy-interactive';
import { getLessonStructure } from '@/lib/lesson-structure';
import type { Locale } from '@/lib/types';

export async function generateStaticParams() {
  const params: { locale: string; slug: string }[] = [];
  const slugs = getAllTutorialSlugs();
  for (const locale of getLocales()) {
    for (const slug of slugs) {
      const meta = getTutorialMeta(slug);
      if (!meta) continue;
      if (isTutorialPublishedInLocale(meta, locale)) {
        params.push({ locale, slug });
      }
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) return {};
  const loc = locale as Locale;
  const tut = getTutorial(slug, loc);
  if (!tut) return {};

  const site = getSiteConfig();

  // Per-tutorial OG image. Falls back to global ogImage if file is missing
  // (the framework can't check fs at build time on edge, so we always emit
  // the per-slug URL — the og-gen step writes the file before deploy).
  const ogImageUrl = `${site.url}/og/${slug}-${loc}.png`;

  return {
    title: tut.frontmatter.title,
    description: tut.frontmatter.description,
    alternates: buildAlternates(
      `tutorials/${slug}`,
      loc,
      tut.availableLocales as Locale[],
    ),
    openGraph: {
      title: tut.frontmatter.title,
      description: tut.frontmatter.description,
      url: `${site.url}/${loc}/tutorials/${slug}/`,
      siteName: site.title[loc],
      locale: loc === 'zh' ? 'zh_CN' : 'en_US',
      type: 'article',
      publishedTime: tut.meta.date,
      tags: tut.meta.tags,
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: tut.frontmatter.title }],
    },
    twitter: {
      card: (site.social?.twitterCard as 'summary_large_image' | 'summary') || 'summary_large_image',
      title: tut.frontmatter.title,
      description: tut.frontmatter.description,
      creator: site.author.twitter ? `@${site.author.twitter}` : undefined,
      images: [ogImageUrl],
    },
  };
}

const CATEGORY_BADGE_COLORS: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  pink: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
  green: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  cyan: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300',
  orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
};

export default async function TutorialPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();
  const loc = locale as Locale;

  const tut = getTutorial(slug, loc);
  if (!tut) notFound();

  const ui = getUIStrings(loc);
  const site = getSiteConfig();
  const category = getCategoryBySlug(tut.meta.category);
  const color = category?.color || 'blue';
  const fmt = (d: string) => {
    try {
      const date = parseISO(d);
      if (Number.isNaN(date.getTime())) return d;
      return loc === 'zh'
        ? format(date, 'yyyy年M月d日', { locale: zhCN })
        : format(date, 'MMM d, yyyy');
    } catch {
      return d;
    }
  };
  const dateFormatted = fmt(tut.meta.date);
  const updatedFormatted = tut.meta.updated ? fmt(tut.meta.updated) : null;

  const isInteractivePilot = slug === 'xiaohongshu-personal-selling' || slug === 'claude-code-basics';
  const lessonStructure = getLessonStructure(tut.content);
  const howToSteps = lessonStructure.timeBlocks;

  const jsonLd: Array<Record<string, unknown>> = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: tut.frontmatter.title,
      description: tut.frontmatter.description,
      datePublished: tut.meta.date,
      dateModified: tut.meta.updated || tut.meta.date,
      inLanguage: loc === 'zh' ? 'zh-CN' : 'en',
      author: { '@type': 'Person', name: site.author.name, url: site.author.url },
      mainEntityOfPage: `${site.url}/${loc}/tutorials/${slug}/`,
      image: [`${site.url}/og/${slug}-${loc}.png`],
    },
  ];
  if (howToSteps.length >= 2) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: tut.frontmatter.title,
      totalTime: `PT${tut.meta.duration}M`,
      step: howToSteps.map((title, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        name: title,
        text: title,
      })),
    });
  }

  return (
    <>
      {jsonLd.map((obj, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(obj) }}
        />
      ))}
      <ReadingProgress />
      <article className={`${isInteractivePilot ? 'max-w-6xl' : 'max-w-4xl'} mx-auto px-4 py-10 sm:px-6 sm:py-12 lg:px-8`}>
        <Link
          href={`/${loc}/tutorials/`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          ← {ui.tutorial.back_to_list}
        </Link>

        {/* Header */}
        <header className="mb-10">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground mb-4">
            {category && (
              <span className={`px-2 py-0.5 rounded ${CATEGORY_BADGE_COLORS[color]}`}>
                {category.icon} {category.name[loc]}
              </span>
            )}
            <span>•</span>
            <span>{tut.meta.duration} {ui.common.min}</span>
            <span>•</span>
            <span>{ui.difficulty[tut.meta.difficulty]}</span>
            <span>•</span>
            <span>
              <a
                href={site.author.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground"
              >
                {ui.tutorial.by} {site.author.name}
              </a>
            </span>
            <span>•</span>
            <span>
              {dateFormatted}
              {updatedFormatted && updatedFormatted !== dateFormatted && (
                <> · {ui.tutorial.updated} {updatedFormatted}</>
              )}
            </span>
          </div>
          <h1 className="mb-4 text-3xl font-bold leading-tight sm:text-5xl">
            {tut.frontmatter.title}
          </h1>
          <p className="text-lg text-muted-foreground sm:text-xl">{tut.frontmatter.description}</p>

          {/* Tags stay secondary on small screens. */}
          {tut.meta.tags.length > 0 && (
            <div className="mt-4 hidden flex-wrap gap-2 sm:flex">
              {tut.meta.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="px-2 py-1 text-xs rounded bg-muted text-muted-foreground">
                  #{tag}
                </span>
              ))}
            </div>
          )}
          {(tut.frontmatter.challenge || /^(claude-code-basics|codex-cli(?:-basics)?)$/.test(slug)) && (
            <LearnWithAI locale={loc} title={tut.frontmatter.title} guide={`${site.url.replace(/\/$/, '')}/agents/${slug}.${loc}.json`} />
          )}
          <ReadingTimer title={tut.frontmatter.title} slug={slug} duration={tut.meta.duration} locale={loc} />
        </header>

        {isInteractivePilot && lessonStructure.tasks.length > 0 && (
          <LessonStepNavigation
            slug={slug}
            locale={loc}
            tasks={lessonStructure.tasks}
            variant="mobile"
          />
        )}

        <div className={isInteractivePilot ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-10' : undefined}>
          <div className="min-w-0">
            {/* Body */}
            <div className="prose prose-lg dark:prose-invert max-w-none">
              <MDXContent source={tut.content} locale={loc} slug={slug} />
            </div>

            {tut.frontmatter.challenge && <CourseChallenge key={slug} slug={slug} challenge={tut.frontmatter.challenge} zh={loc === 'zh'} />}
            <nav className="my-8 rounded-xl border p-5 break-words" aria-label={loc === 'zh' ? '技能路径' : 'Skill paths'}>
              <Link className="inline-block py-3 font-bold underline" href={`/${loc}/roadmap/#outcome-paths-title`}>
                {loc === 'zh' ? '技能图谱 · 推荐顺序，非必要前置' : 'Skill map · suggested order, not prerequisites'}
              </Link>
              {skillPaths(loc).map(path => {
                const i = path.tutorials.findIndex(item => item.slug === slug);
                const next = path.tutorials[i + 1];
                return i >= 0 && next ? <Link key={path.id} className="block py-3 text-primary underline" href={`/${loc}/tutorials/${next.slug}/`}>
                  {loc === 'zh' ? '下一小时推荐' : 'Suggested next hour'} → {next.title}
                </Link> : null;
              })}
            </nav>
            {/* Related tutorials + product CTA (mapped in content/cta.yaml) */}
            <RelatedAndCTA slug={slug} locale={loc} category={tut.meta.category} />

            {/* Footer */}
            <div className="mt-16 pt-8 border-t">
              <Link
                href={`/${loc}/tutorials/`}
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                ← {ui.tutorial.back_to_list}
              </Link>
            </div>
          </div>
          {isInteractivePilot && lessonStructure.tasks.length > 0 && (
            <LessonStepNavigation
              slug={slug}
              locale={loc}
              tasks={lessonStructure.tasks}
              variant="desktop"
            />
          )}
        </div>
      </article>
    </>
  );
}
