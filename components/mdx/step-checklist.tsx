'use client';

import { useEffect, useSyncExternalStore } from 'react';
import {
  setLessonStepComplete,
  useLessonSteps,
  writeStepProgress,
} from '@/lib/learning-progress';
import type { Locale } from '@/lib/types';

type Step = {
  id: string;
  label: string;
};

export type StepChecklistProps = {
  slug: string;
  locale: Locale;
  title: string;
  items: Step[];
};

const subscribeToMount = () => () => {};
const getMountedSnapshot = () => true;
const getServerSnapshot = () => false;

export function StepChecklist({ slug, locale, title, items }: StepChecklistProps) {
  const ready = useSyncExternalStore(subscribeToMount, getMountedSnapshot, getServerSnapshot);
  const completed = useLessonSteps(slug, items);
  const done = items.filter((item) => completed.includes(item.id)).length;

  useEffect(() => {
    if (ready) writeStepProgress(slug, done, items.length);
  }, [done, items.length, ready, slug]);

  const verified = done === items.length && items.length > 0;

  return (
    <section id="lesson-checklist" tabIndex={-1} className="not-prose my-6 scroll-mt-24 rounded-lg border bg-muted/40 p-4 focus:outline-none" data-testid={`step-checklist-${slug}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-base font-semibold">{title}</h3>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {done}/{items.length}
        </span>
      </div>
      <progress
        className="mb-3 h-2 w-full accent-[color:var(--primary)]"
        max={items.length}
        value={done}
        aria-label={title}
      />
      <ul className="m-0 list-none space-y-1 p-0">
        {items.map((item) => (
          <li key={item.id} className="flex min-h-11 items-center rounded-md hover:bg-muted focus-within:outline-2 focus-within:outline-offset-2">
            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-start gap-3 px-2 py-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 shrink-0 accent-[color:var(--primary)]"
                checked={completed.includes(item.id)}
                disabled={!ready}
                onChange={() => setLessonStepComplete(slug, locale, items, item.id, !completed.includes(item.id))}
              />
              <span className={completed.includes(item.id) ? 'text-muted-foreground line-through' : undefined}>
                {item.label}
              </span>
            </label>
            <a
              href={`#task-${item.id}`}
              className="flex min-h-11 shrink-0 items-center px-2 text-xs font-medium text-[color:var(--primary)] hover:underline"
              aria-label={`${locale === 'zh' ? '转到步骤' : 'Go to task'}: ${item.label}`}
            >
              {locale === 'zh' ? '前往 →' : 'Go →'}
            </a>
          </li>
        ))}
      </ul>
      <p className="mb-0 mt-3 text-xs text-muted-foreground">
        {verified
          ? locale === 'zh'
            ? '已由你在本机自行核验；这不是外部结果认证。'
            : 'Self-verified on this device; this is not external certification.'
          : locale === 'zh'
            ? '进度只保存在当前浏览器。'
            : 'Progress is saved only in this browser.'}
      </p>
    </section>
  );
}
