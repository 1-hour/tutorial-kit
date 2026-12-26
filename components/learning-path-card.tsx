import Link from 'next/link';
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
                className="inline-flex min-h-8 items-center text-sm font-medium leading-snug hover:text-[color:var(--primary)] hover:underline"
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
        className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90"
      >
        {zh ? '从第一课开始' : 'Start the first lesson'}
        <span className="ml-1.5" aria-hidden>→</span>
      </Link>
    </article>
  );
}
