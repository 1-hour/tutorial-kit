'use client';

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { lessonElapsedSeconds, trackLessonEvent } from '@/lib/lesson-analytics';
import { beginLesson, writeStepProgress } from '@/lib/learning-progress';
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

const EMPTY_STEPS: string[] = [];
const CHECKLIST_EVENT = '1hour-guide:step-checklist';
const subscribeToMount = () => () => {};
const getMountedSnapshot = () => true;
const getServerSnapshot = () => false;
const getEmptySteps = () => EMPTY_STEPS;

function parseSteps(raw: string | null, items: Step[]) {
  if (!raw) return EMPTY_STEPS;
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return EMPTY_STEPS;
    const validIds = new Set(items.map((item) => item.id));
    return [...new Set(saved.filter((id): id is string => typeof id === 'string' && validIds.has(id)))];
  } catch {
    return EMPTY_STEPS;
  }
}

export function StepChecklist({ slug, locale, title, items }: StepChecklistProps) {
  const storageKey = `1hour-guide:step-checklist:v1:${slug}`;
  const memoryRaw = useRef<string | null>(null);
  const cache = useRef<{ raw: string | null; items: Step[]; value: string[] } | null>(null);
  const ready = useSyncExternalStore(subscribeToMount, getMountedSnapshot, getServerSnapshot);

  const subscribe = useCallback(
    (onChange: () => void) => {
      const onStorage = (event: StorageEvent) => {
        if (event.key === storageKey || event.key === null) onChange();
      };
      const onChecklist = (event: Event) => {
        if ((event as CustomEvent<string>).detail === storageKey) onChange();
      };
      window.addEventListener('storage', onStorage);
      window.addEventListener(CHECKLIST_EVENT, onChecklist);
      return () => {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener(CHECKLIST_EVENT, onChecklist);
      };
    },
    [storageKey],
  );

  const getSnapshot = useCallback(() => {
    let raw = memoryRaw.current;
    if (raw === null) {
      try {
        raw = localStorage.getItem(storageKey);
      } catch {
        // Use the in-memory snapshot when storage is blocked.
      }
    }
    if (!cache.current || cache.current.raw !== raw || cache.current.items !== items) {
      cache.current = { raw, items, value: parseSteps(raw, items) };
    }
    return cache.current.value;
  }, [items, storageKey]);

  const completed = useSyncExternalStore(subscribe, getSnapshot, getEmptySteps);
  const done = items.filter((item) => completed.includes(item.id)).length;

  useEffect(() => {
    if (ready) writeStepProgress(slug, done, items.length);
  }, [done, items.length, ready, slug]);

  const toggle = (id: string) => {
    const checking = !completed.includes(id);
    const next = checking ? [...completed, id] : completed.filter((item) => item !== id);
    const start = beginLesson(slug, completed.length > 0);

    memoryRaw.current = JSON.stringify(next);
    try {
      localStorage.setItem(storageKey, memoryRaw.current);
      memoryRaw.current = null;
    } catch {
      // The in-memory snapshot keeps the current session usable.
    }
    window.dispatchEvent(new CustomEvent(CHECKLIST_EVENT, { detail: storageKey }));

    if (start.isNew && start.startedAt) {
      trackLessonEvent('lesson_start', { tutorial_slug: slug, locale });
    }
    if (checking) {
      trackLessonEvent('lesson_step_completed', { tutorial_slug: slug, locale, step_id: id });
    }
    if (completed.length < items.length && next.length === items.length) {
      trackLessonEvent('lesson_outcome_self_verified', {
        tutorial_slug: slug,
        locale,
        step_id: 'outcome-verified',
        ...(start.startedAt
          ? { elapsed_seconds: lessonElapsedSeconds(start.startedAt) }
          : {}),
      });
    }
  };

  const verified = done === items.length && items.length > 0;

  return (
    <section id="lesson-checklist" className="not-prose my-6 scroll-mt-24 rounded-lg border bg-muted/40 p-4" data-testid={`step-checklist-${slug}`}>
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
                onChange={() => toggle(item.id)}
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
