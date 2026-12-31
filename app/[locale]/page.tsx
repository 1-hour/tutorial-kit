import { LearningReport } from '@/components/learning-report';
import { HomeSearch } from '@/components/home-search';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TutorialCard } from '@/components/tutorial-card';
import { ClassroomPreview } from '@/components/classroom-preview';
import { ContinueLearning } from '@/components/continue-learning';
import { LearningPathCard } from '@/components/learning-path-card';
import { buttonClasses } from '@/components/ui/button-classes';
import {
  getAllTutorials,
  getUIStrings,
  getCategories,
  getLearningPaths,
  isValidLocale,
} from '@/lib/content';
import { buildAlternates } from '@/lib/metadata';
import type { Locale } from '@/lib/types';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return {
    alternates: buildAlternates('', locale as Locale),
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const loc = locale as Locale;

  const ui = getUIStrings(loc);
  const allTutorials = getAllTutorials(loc);
  const categories = getCategories();
  const paths = getLearningPaths(loc);
  const startPath = paths.find((path) => path.id === 'ai-cli') ?? paths[0];
  const startHref = startPath
    ? `/${loc}/tutorials/${startPath.tutorials[0].slug}/`
    : `/${loc}/tutorials/`;

  const featuredSlugs = ['claude-code-basics', 'xiaohongshu-personal-selling'];
  const prioritized = featuredSlugs.flatMap((slug) => {
    const tutorial = allTutorials.find((item) => item.slug === slug);
    return tutorial ? [tutorial] : [];
  });
  const tutorials = [
    ...prioritized,
    ...allTutorials.filter((tutorial) => !featuredSlugs.includes(tutorial.slug)),
  ].slice(0, 3);

  const copy = loc === 'zh'
    ? {
        pathEyebrow: '成果路径',
        pathTitle: '选一个想做出的成果，按顺序完成。',
        pathDesc: '每条路径都由已发布课程组成；从第一课开始，完成一个可核验的产物，再继续下一课。',
        pathCta: '查看完整路线图',
        altiTitle: '不想从头看？',
        altiDesc: '1 分钟测一下你的 AI 学习人格，直接推荐你该从哪一层起步。',
        altiCta: '开始测试',
        altiBadge: 'NEW',
      }
    : {
        pathEyebrow: 'Outcome paths',
        pathTitle: 'Choose an outcome, then follow the lessons in order.',
        pathDesc: 'Every path uses published lessons. Start with lesson one, verify a real outcome, then continue.',
        pathCta: 'View the full roadmap',
        altiTitle: 'Skip the browsing?',
        altiDesc: 'Take a 1-minute personality test and we will recommend your starting layer directly.',
        altiCta: 'Take the test',
        altiBadge: 'NEW',
      };

  const featureKeys = ['timeboxed', 'outcome', 'checkpoint'];

  return (
    <>
      {/* Hero: one clear next action, then the full catalogue. */}
      <section className="editorial-hero mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <h1 className="mb-6 text-5xl font-bold tracking-tight sm:text-6xl">
          {ui.home.hero_title_prefix}{' '}
          <span className="gradient-text">{ui.home.hero_title_highlight}</span>
          {ui.home.hero_title_suffix}
        </h1>
        <p className="mx-auto mb-8 max-w-2xl text-xl text-muted-foreground">
          {ui.home.hero_description}
        </p>
        <HomeSearch zh={loc === 'zh'} />
        <nav className="mb-5" data-testid="goals">
          <p className="font-medium">{loc === 'zh' ? '今天想完成什么？' : 'What do you want to achieve today?'}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {paths.filter(path => path.tutorials.length).slice(0, 3).map(path => (
              <Link key={path.id} className="flex min-h-11 items-center rounded-xl border bg-background px-3 text-sm hover:border-primary"
                href={`/${loc}/tutorials/${path.tutorials[0].slug}/`}>{path.outcome}</Link>
            ))}
          </div>
        </nav>
        <div className="flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href={startHref}
            className={buttonClasses({ className: 'px-6 py-3 text-base' })}
          >
            {ui.home.cta_start}
            <span aria-hidden>→</span>
          </Link>
          <Link
            href={`/${loc}/tutorials/`}
            className={buttonClasses({ variant: 'secondary', className: 'px-6 py-3 text-base' })}
          >
            {ui.home.cta_browse}
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
        <ContinueLearning items={allTutorials} locale={loc} />
        <LearningReport items={allTutorials} locale={loc} />
      </div>

      <ClassroomPreview locale={loc} />

      {/* Outcome paths replace the abstract layer teaser. */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {copy.pathEyebrow}
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{copy.pathTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {copy.pathDesc}
            </p>
          </div>
          <Link
            href={`/${loc}/roadmap/`}
            className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-[color:var(--primary)] hover:underline"
          >
            {copy.pathCta} →
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {paths.map((path) => (
            <LearningPathCard key={path.id} path={path} locale={loc} />
          ))}
        </div>

        <Link
          href={`/${loc}/alti/`}
          className="group mt-5 flex items-center justify-between gap-4 rounded-2xl border bg-background p-4 transition-all hover:-translate-y-0.5 hover:shadow-sm sm:p-5"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span className="shrink-0 text-2xl" aria-hidden>🧭</span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold">{copy.altiTitle}</h3>
                <span className="inline-flex items-center rounded-md bg-foreground px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-background">
                  {copy.altiBadge}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">{copy.altiDesc}</p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium">
            {copy.altiCta}
            <span className="transition-transform group-hover:translate-x-0.5" aria-hidden>→</span>
          </span>
        </Link>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-6xl border-y px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 text-center md:grid-cols-4">
          <div>
            <div className="gradient-text text-3xl font-bold">{allTutorials.length}</div>
            <div className="mt-1 text-sm text-muted-foreground">{ui.home.stats.tutorials}</div>
          </div>
          <div>
            <div className="gradient-text text-3xl font-bold">60{ui.common.min}</div>
            <div className="mt-1 text-sm text-muted-foreground">{ui.home.stats.per_tutorial}</div>
          </div>
          <div>
            <div className="gradient-text text-3xl font-bold">{categories.length}</div>
            <div className="mt-1 text-sm text-muted-foreground">{ui.home.stats.categories}</div>
          </div>
          <div>
            <div className="gradient-text text-3xl font-bold">100%</div>
            <div className="mt-1 text-sm text-muted-foreground">{ui.home.stats.free}</div>
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold">{ui.home.why_title}</h2>
          <p className="text-muted-foreground">{ui.home.why_description}</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {featureKeys.map((key) => {
            const feature = ui.features[key];
            if (!feature) return null;
            return (
              <div key={key} className="rounded-xl border p-6 transition-all hover:-translate-y-0.5 hover:shadow-sm">
                <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured lessons, editorially ordered rather than presented as traffic ranking. */}
      {tutorials.length > 0 && (
        <section className="bg-muted/50 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-end justify-between gap-4">
              <h2 className="text-3xl font-bold">{ui.home.popular_title}</h2>
              <Link
                href={`/${loc}/tutorials/`}
                className="inline-flex min-h-11 items-center text-sm text-[color:var(--primary)] hover:underline"
              >
                {ui.home.cta_browse} →
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {tutorials.map((tutorial) => (
                <TutorialCard
                  key={tutorial.slug}
                  tutorial={tutorial}
                  locale={loc}
                  category={categories.find((category) => category.slug === tutorial.category)}
                  labels={{
                    minutes: ui.common.min,
                    difficulty: ui.difficulty[tutorial.difficulty],
                    start: ui.catalog.start_lesson,
                  }}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
