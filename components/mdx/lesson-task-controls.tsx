'use client';

import type { MouseEvent } from 'react';
import { setLessonStepComplete, useLessonSteps } from '@/lib/learning-progress';
import type { LessonStructureTask } from '@/lib/lesson-structure';
import type { Locale } from '@/lib/types';

export type LessonTaskControlsProps = {
  slug: string;
  locale: Locale;
  tasks: LessonStructureTask[];
  taskIndex: number;
};

function focusHashTarget(hash: string) {
  requestAnimationFrame(() => {
    const target = document.getElementById(hash.slice(1));
    const focusTarget = target?.querySelector<HTMLElement>('h2, h3') ?? target;
    focusTarget?.focus({ preventScroll: true });
  });
}

export function LessonTaskControls({ slug, locale, tasks, taskIndex }: LessonTaskControlsProps) {
  const completed = useLessonSteps(slug, tasks);
  const task = tasks[taskIndex];
  const next = tasks[taskIndex + 1];
  const previous = tasks[taskIndex - 1];
  if (!task) return null;

  const zh = locale === 'zh';
  const nextHash = next ? `#task-${next.id}` : '#lesson-checklist';
  const isComplete = completed.includes(task.id);
  const continueLabel = next
    ? isComplete
      ? zh ? '继续下一步' : 'Continue to the next step'
      : zh ? '完成本步，继续下一步' : 'Complete this step and continue'
    : isComplete
      ? zh ? '返回成果清单' : 'Return to the outcome checklist'
      : zh ? '完成本步，返回成果清单' : 'Complete this step and return to the checklist';

  const completeAndContinue = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    setLessonStepComplete(slug, locale, tasks, task.id, true);
    focusHashTarget(nextHash);
  };

  return (
    <nav className="not-prose mt-8 flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between" aria-label={zh ? '任务步骤' : 'Task steps'}>
      {previous ? (
        <a
          href={`#task-${previous.id}`}
          onClick={() => focusHashTarget(`#task-${previous.id}`)}
          className="inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          ← {zh ? '上一步' : 'Previous step'}
        </a>
      ) : <span className="hidden sm:block" />}
      <a
        href={nextHash}
        onClick={completeAndContinue}
        data-testid={`complete-task-${task.id}`}
        className="inline-flex min-h-11 items-center justify-center rounded-md bg-[color:var(--primary)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--primary)]"
      >
        {continueLabel} →
      </a>
    </nav>
  );
}
