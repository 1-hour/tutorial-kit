import Link from 'next/link';
import { CompletedBadge } from './completed-badge';
import type { Category, Locale, TutorialSummary } from '@/lib/types';

const CATEGORY_COLORS: Record<string, string> = {
  blue: 'bg-blue-500',
  purple: 'bg-purple-500',
  pink: 'bg-pink-500',
  green: 'bg-green-500',
  cyan: 'bg-cyan-500',
  orange: 'bg-orange-500',
};

const CATEGORY_BADGE_COLORS: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  pink: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
  green: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  cyan: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300',
  orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
};

export interface TutorialCardLabels {
  minutes: string;
  difficulty: string;
  start: string;
}

export function TutorialCard({
  tutorial,
  locale,
  category,
  labels,
  compact = false,
}: {
  tutorial: TutorialSummary;
  locale: Locale;
  category?: Category;
  labels: TutorialCardLabels;
  compact?: boolean;
}) {
  const color = category?.color || 'blue';

  return (
    <Link
      href={`/${locale}/tutorials/${tutorial.slug}/`}
      data-tutorial-slug={tutorial.slug}
      className="group block h-full rounded-xl border bg-background transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-lg"
    >
      <div className={compact ? 'p-4' : 'p-5'}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <span
            className={`flex h-11 w-11 items-center justify-center rounded-xl text-2xl ${CATEGORY_COLORS[color] || CATEGORY_COLORS.blue}`}
            aria-hidden="true"
          >
            {category?.icon || '📚'}
          </span>
          <CompletedBadge slug={tutorial.slug} locale={locale} />
        </div>
        <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {category && (
            <span className={`rounded px-2 py-0.5 ${CATEGORY_BADGE_COLORS[color] || CATEGORY_BADGE_COLORS.blue}`}>
              {category.name[locale]}
            </span>
          )}
          <span>{tutorial.duration} {labels.minutes}</span>
          <span aria-hidden="true">·</span>
          <span>{labels.difficulty}</span>
        </div>
        <h3 className="mb-1.5 text-base font-semibold leading-snug">{tutorial.title}</h3>
        <p className={`text-sm text-muted-foreground ${compact ? 'line-clamp-1' : 'line-clamp-2'}`}>
          {tutorial.description}
        </p>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-[color:var(--primary)]">
          {labels.start}
          <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
        </span>
      </div>
    </Link>
  );
}
