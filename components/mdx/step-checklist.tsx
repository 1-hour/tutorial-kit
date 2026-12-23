'use client';

import { useCallback, useRef, useSyncExternalStore } from 'react';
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
    return saved.filter((id): id is string => typeof id === 'string' && validIds.has(id));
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

  const toggle = (id: string) => {
    const next = completed.includes(id) ? completed.filter((item) => item !== id) : [...completed, id];
    memoryRaw.current = JSON.stringify(next);
    try {
      localStorage.setItem(storageKey, memoryRaw.current);
      memoryRaw.current = null;
    } catch {
      // The in-memory snapshot keeps the current session usable.
    }
    window.dispatchEvent(new CustomEvent(CHECKLIST_EVENT, { detail: storageKey }));
  };

  const done = items.filter((item) => completed.includes(item.id)).length;

  return (
    <section className="not-prose my-6 rounded-lg border bg-muted/40 p-4" data-testid={`step-checklist-${slug}`}>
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
          <li key={item.id}>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted focus-within:outline-2 focus-within:outline-offset-2">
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
          </li>
        ))}
      </ul>
      <p className="mb-0 mt-3 text-xs text-muted-foreground">
        {locale === 'zh' ? '进度只保存在当前浏览器。' : 'Progress is saved only in this browser.'}
      </p>
    </section>
  );
}
