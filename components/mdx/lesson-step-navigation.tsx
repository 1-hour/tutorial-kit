'use client';

import { useEffect, useState } from 'react';
import { useLessonSteps } from '@/lib/learning-progress';
import type { LessonStructureTask } from '@/lib/lesson-structure';
import type { Locale } from '@/lib/types';

export type LessonStepNavigationProps = {
  slug: string;
  locale: Locale;
  tasks: LessonStructureTask[];
  variant: 'mobile' | 'desktop';
};

export function LessonStepNavigation({ slug, locale, tasks, variant }: LessonStepNavigationProps) {
  const completed = useLessonSteps(slug, tasks);
  const [current, setCurrent] = useState(tasks[0]?.id ?? '');
  const zh = locale === 'zh';
  const label = zh ? '本课步骤' : 'Lesson steps';

  useEffect(() => {
    const validIds = new Set(tasks.map((task) => task.id));
    const syncFromHash = () => {
      const id = window.location.hash.startsWith('#task-') ? window.location.hash.slice(6) : '';
      if (validIds.has(id)) setCurrent(id);
    };
    const frame = requestAnimationFrame(syncFromHash);
    window.addEventListener('hashchange', syncFromHash);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setCurrent((visible.target as HTMLElement).dataset.lessonTask ?? '');
      },
      { rootMargin: '-12% 0px -68% 0px', threshold: 0 },
    );
    for (const task of tasks) {
      const element = document.getElementById(`task-${task.id}`);
      if (element) observer.observe(element);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', syncFromHash);
      observer.disconnect();
    };
  }, [tasks]);

  const links = (prefix: string) => (
    <ol className="m-0 list-none space-y-1 p-0">
      {tasks.map((task, index) => (
        <li key={task.id}>
          <a
            href={`#task-${task.id}`}
            onClick={() => setCurrent(task.id)}
            aria-current={current === task.id ? 'step' : undefined}
            className={`flex min-h-11 items-start gap-2 rounded-md px-2 py-2 text-sm leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
              current === task.id
                ? 'bg-orange-50 font-semibold text-orange-800 dark:bg-orange-950/40 dark:text-orange-200'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
            data-testid={`${prefix}-step-${task.id}`}
          >
            <span className="w-5 shrink-0 text-xs" aria-hidden="true">
              {completed.includes(task.id) ? '✓' : index + 1}
            </span>
            <span>{task.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  if (variant === 'mobile') {
    return (
      <details className="not-prose mb-8 rounded-lg border bg-muted/20 lg:hidden" data-testid="mobile-lesson-navigation">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 py-2 text-sm font-semibold">
          {label} · {completed.length}/{tasks.length}
        </summary>
        <nav aria-label={label} className="border-t p-2">
          {links('mobile')}
        </nav>
      </details>
    );
  }

  return (
    <aside className="relative hidden lg:block" data-testid="desktop-lesson-navigation">
      <nav aria-label={label} className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto rounded-lg border bg-background/95 p-3">
        <div className="mb-2 flex items-center justify-between px-2">
          <h2 className="text-sm font-semibold">{label}</h2>
          <span className="text-xs text-muted-foreground">{completed.length}/{tasks.length}</span>
        </div>
        {links('desktop')}
      </nav>
    </aside>
  );
}
