import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TutorialCatalog } from '@/components/tutorial-catalog';
import { TutorialsProgress } from '@/components/tutorials-progress';
import { ContinueLearning } from '@/components/continue-learning';
import { LearningPathCard } from '@/components/learning-path-card';
import {
  getAllTutorials,
  getUIStrings,
  isValidLocale,
  getLocales,
  getLearningPaths,
  getCategories,
} from '@/lib/content';
import { buildAlternates } from '@/lib/metadata';
import type { Locale } from '@/lib/types';

export async function generateStaticParams() {
  return getLocales().map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return {
    alternates: buildAlternates('tutorials', locale as Locale),
  };
}

export default async function TutorialsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const loc = locale as Locale;

  const ui = getUIStrings(loc);
  const tutorials = getAllTutorials(loc);
  const paths = getLearningPaths(loc);
  const categories = getCategories();
  const zh = loc === 'zh';

  return (
    <div className="editorial-shell mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="mb-2 text-4xl font-bold">{ui.list.title}</h1>
        <p className="text-muted-foreground">
          {zh
            ? '先选一条成果路径，或从完整课程库中挑选一小时能完成的任务。'
            : 'Choose an outcome path, or pick a one-hour task from the full lesson catalogue.'}
        </p>
      </header>

      <ContinueLearning items={tutorials} locale={loc} />
      <TutorialsProgress titles={tutorials.map(t => t.title)} slugs={tutorials.map((tutorial) => tutorial.slug)} locale={loc} />

      <section aria-labelledby="learning-paths-title" className="mb-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="learning-paths-title" className="text-2xl font-bold">
              {zh ? '按成果学习' : 'Learn by outcome'}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {zh ? '按顺序完成课程，每一步都有明确产物。' : 'Follow the lessons in order, with a concrete outcome at each step.'}
            </p>
          </div>
          <span className="text-sm text-muted-foreground">
            {tutorials.length} {ui.home.stats.tutorials.toLowerCase()}
          </span>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {paths.map((path) => (
            <LearningPathCard key={path.id} path={path} locale={loc} />
          ))}
        </div>
      </section>

      <nav aria-label={zh ? '按分类浏览' : 'Browse by category'} className="mb-12 border-y py-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-sm font-medium">{zh ? '按分类浏览' : 'Browse by category'}</span>
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={`/${loc}/categories/${category.slug}/`}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors hover:bg-muted"
            >
              <span aria-hidden>{category.icon}</span>
              {category.name[loc]}
            </Link>
          ))}
        </div>
      </nav>

      <section aria-labelledby="all-tutorials-title">
        <h2 id="all-tutorials-title" className="mb-6 text-2xl font-bold">
          {zh ? '完整课程库' : 'Full lesson catalogue'}
        </h2>
        <TutorialCatalog
          items={tutorials.map((tutorial) => ({
            tutorial,
            categoryDetails: categories.find((category) => category.slug === tutorial.category),
          }))}
          categories={categories}
          locale={loc}
          labels={ui.catalog}
          difficultyLabels={ui.difficulty}
          minLabel={ui.common.min}
        />
      </section>
    </div>
  );
}
