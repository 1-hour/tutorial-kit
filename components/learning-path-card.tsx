import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button-classes';
import { getUIStrings } from '@/lib/content';
import type { Locale, ResolvedLearningPath } from '@/lib/types';

export function LearningPathCard({
  path,
  locale,
}: {
  path: ResolvedLearningPath;
  locale: Locale;
}) {
  const zh = locale === 'zh';
  const min = getUIStrings(locale).common.min;
  const first = path.tutorials[0];
  if (!first) return null;

  return (
    <article
      className="flex h-full flex-col rounded-2xl border bg-background p-5 transition-all hover:-translate-y-0.5 hover:shadow-sm sm:p-6"
      data-path-id={path.id}
    >
      <p className="text-xs font-medium text-muted-foreground">
        {zh ? `${path.tutorials.length} 门课` : `${path.tutorials.length} lessons`}
        {' · '}
        {path.totalDuration} {min}
      </p>
      <h3 className="mt-2 text-xl font-semibold leading-snug">{path.outcome}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{path.description}</p>

      <ol className="mt-5 flex-1 space-y-3" aria-label={zh ? '课程顺序' : 'Lesson sequence'}>
        {path.tutorials.map((tutorial, index) => (
          <li key={tutorial.slug} className="flex items-start gap-3">
            <span
              className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold"
              aria-hidden
            >
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <Link
                href={`/${locale}/tutorials/${tutorial.slug}/`}
                className="inline-flex min-h-11 items-center text-sm font-medium leading-snug hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {tutorial.title}
              </Link>
              <p className="text-xs text-muted-foreground">
                {tutorial.duration} {min}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <Link
        href={`/${locale}/tutorials/${first.slug}/`}
        className={buttonClasses({ className: 'mt-6 px-4' })}
      >
        {zh ? '从第一课开始' : 'Start the first lesson'}
        <span className="ml-1.5" aria-hidden>→</span>
      </Link>
    </article>
  );
}
