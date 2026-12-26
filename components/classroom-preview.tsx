import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button-classes';
import { getLearningPaths, getTutorial, getUIStrings } from '@/lib/content';
import { getLessonStructure } from '@/lib/lesson-structure';
import type { Locale } from '@/lib/types';

export function ClassroomPreview({ locale }: { locale: Locale }) {
  const path = getLearningPaths(locale).find((item) => item.id === 'ai-cli');
  const firstLesson = path?.tutorials[0];
  const tutorial = firstLesson ? getTutorial(firstLesson.slug, locale) : null;
  if (!path || !firstLesson || !tutorial) return null;

  const structure = getLessonStructure(tutorial.content);
  const task = structure.tasks[0];
  const verification = structure.tasks.find((item) => item.id === 'outcome-verified');
  if (structure.timeBlocks.length < 5 || !task || !verification) return null;

  const copy = getUIStrings(locale).home.classroom;
  const lessonHref = `/${locale}/tutorials/${firstLesson.slug}/`;

  return (
    <section
      className="border-y bg-muted/30 py-16 sm:py-20"
      aria-labelledby="classroom-preview-title"
      data-testid="classroom-preview"
      data-lesson-slug={firstLesson.slug}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">{copy.eyebrow}</p>
          <h2 id="classroom-preview-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">{copy.description}</p>
        </div>

        <article className="mt-8 overflow-hidden rounded-2xl border bg-background shadow-sm">
          <header className="border-b p-5 sm:p-7">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              {copy.lesson_position.replace('{total}', String(path.tutorials.length))}
            </p>
            <h3 className="mt-2 text-xl font-semibold leading-snug sm:text-2xl">
              {tutorial.frontmatter.title}
            </h3>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {tutorial.frontmatter.description}
            </p>
          </header>

          <div className="grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <section className="border-b p-5 sm:p-7 lg:border-b-0 lg:border-r" aria-labelledby="classroom-timeline-title">
              <h4 id="classroom-timeline-title" className="text-sm font-semibold">{copy.timeline}</h4>
              <ol className="mt-5 space-y-4">
                {structure.timeBlocks.slice(0, 5).map((title, index) => (
                  <li key={title} className="flex items-start gap-3 text-sm leading-relaxed">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums" aria-hidden>
                      {index + 1}
                    </span>
                    <span>{title}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="p-5 sm:p-7" aria-labelledby="classroom-task-title">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{copy.task}</p>
              <h4 id="classroom-task-title" className="mt-2 text-lg font-semibold leading-snug">{task.title}</h4>
              <dl className="mt-5 space-y-4">
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">{copy.action}</dt>
                  <dd className="mt-1 text-sm leading-relaxed">{task.action}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">{copy.input}</dt>
                  <dd className="mt-1 text-sm leading-relaxed">{task.input}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">{copy.output}</dt>
                  <dd className="mt-1 text-sm leading-relaxed">{task.output}</dd>
                </div>
              </dl>
            </section>
          </div>

          <footer className="flex flex-col gap-5 border-t bg-muted/20 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {copy.verification_label}
              </p>
              <h4 className="mt-2 font-semibold">{verification.title}</h4>
              <p className="mt-2 text-sm leading-relaxed">{verification.output}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {copy.verification_description}
              </p>
            </div>
            <Link href={`${lessonHref}#task-${task.id}`} className={buttonClasses({ className: 'shrink-0' })}>
              {copy.cta}
              <span aria-hidden>→</span>
            </Link>
          </footer>
        </article>
      </div>
    </section>
  );
}
