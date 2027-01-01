'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { lessonElapsedSeconds, trackLessonEvent } from '@/lib/lesson-analytics';
import type { Locale } from '@/lib/types';

export const READ_STORAGE_KEY = 'tutorial-completed';
export const LAST_TUTORIAL_STORAGE_KEY = '1hour-guide:last-tutorial:v1';
const LEARNING_EVENT = '1hour-guide:learning-progress';
const CHECKLIST_EVENT = '1hour-guide:step-checklist';
const memoryRaw = new Map<string, string>();

export type LessonStep = {
  id: string;
};

export type StepProgress = {
  done: number;
  total: number;
};

export function stepChecklistStorageKey(slug: string) {
  return `1hour-guide:step-checklist:v1:${slug}`;
}

export function stepProgressStorageKey(slug: string) {
  return `1hour-guide:step-progress:v1:${slug}`;
}

function lessonStartedAtStorageKey(slug: string) {
  return `1hour-guide:lesson-started-at:v1:${slug}`;
}

function readRaw(key: string): string | null {
  if (memoryRaw.has(key)) return memoryRaw.get(key) ?? null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string) {
  memoryRaw.set(key, value);
  try {
    localStorage.setItem(key, value);
    memoryRaw.delete(key);
  } catch {
    // Keep the in-memory value when browser storage is unavailable.
  }
  window.dispatchEvent(new CustomEvent(LEARNING_EVENT, { detail: key }));
  if (key.startsWith('1hour-guide:step-checklist:')) {
    window.dispatchEvent(new CustomEvent(CHECKLIST_EVENT, { detail: key }));
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === READ_STORAGE_KEY ||
      event.key === LAST_TUTORIAL_STORAGE_KEY ||
      event.key?.startsWith('1hour-guide:step-checklist:') ||
      event.key?.startsWith('1hour-guide:step-progress:') ||
      event.key?.startsWith('1hour-guide:lesson-started-at:')
    ) {
      onChange();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(LEARNING_EVENT, onChange);
  window.addEventListener(CHECKLIST_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(LEARNING_EVENT, onChange);
    window.removeEventListener(CHECKLIST_EVENT, onChange);
  };
}

const getServerSnapshot = () => '';

/** A stable serialized snapshot; storage values remain the source of truth. */
export function useLearningSnapshot(keys: string[]) {
  const getSnapshot = useCallback(
    () => JSON.stringify(keys.map((key) => readRaw(key))),
    [keys],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function parseSnapshot(snapshot: string, keys: string[]): Array<string | null> {
  if (!snapshot) return keys.map(() => null);
  try {
    const values: unknown = JSON.parse(snapshot);
    if (!Array.isArray(values) || values.length !== keys.length) return keys.map(() => null);
    return values.map((value) => (typeof value === 'string' ? value : null));
  } catch {
    return keys.map(() => null);
  }
}

export function parseReadSlugs(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? value.filter((slug): slug is string => typeof slug === 'string' && slug.length > 0)
      : [];
  } catch {
    return [];
  }
}

export function parseStepProgress(raw: string | null): StepProgress | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const { done, total } = value as Record<string, unknown>;
    if (
      typeof done !== 'number' ||
      typeof total !== 'number' ||
      !Number.isInteger(done) ||
      !Number.isInteger(total) ||
      total <= 0 ||
      total > 100 ||
      done < 0 ||
      done > total
    ) {
      return null;
    }
    return { done, total };
  } catch {
    return null;
  }
}

export function parseLessonSteps(raw: string | null, items: readonly LessonStep[]): string[] {
  if (!raw) return [];
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    const validIds = new Set(items.map((item) => item.id));
    return [...new Set(saved.filter((id): id is string => typeof id === 'string' && validIds.has(id)))];
  } catch {
    return [];
  }
}

export function useLessonSteps(slug: string, items: readonly LessonStep[]) {
  const keys = useMemo(() => [stepChecklistStorageKey(slug)], [slug]);
  const snapshot = useLearningSnapshot(keys);
  return useMemo(
    () => parseLessonSteps(parseSnapshot(snapshot, keys)[0], items),
    [items, keys, snapshot],
  );
}

/** Complete from a task or toggle from the checklist. Repeated completions are no-ops. */
export function setLessonStepComplete(
  slug: string,
  locale: Locale,
  items: readonly LessonStep[],
  id: string,
  complete: boolean,
) {
  if (!items.some((item) => item.id === id)) return false;
  const storageKey = stepChecklistStorageKey(slug);
  const completed = parseLessonSteps(readRaw(storageKey), items);
  const checking = complete && !completed.includes(id);
  const unchecking = !complete && completed.includes(id);
  if (!checking && !unchecking) return false;

  const next = checking ? [...completed, id] : completed.filter((item) => item !== id);
  // Keep first achievements separate from the reversible checklist, including legacy progress.
  const milestonesKey = `1hour-guide:lesson-milestones:v1:${slug}`;
  const achieved = new Set([...parseLessonSteps(readRaw(milestonesKey), items), ...completed]);
  const firstCheck = checking && !achieved.has(id);
  const finishKey = `1hour-guide:lesson-finished:v1:${slug}`;
  const firstFinish = next.length === items.length && !readRaw(finishKey);
  if (firstFinish || completed.length === items.length) writeRaw(finishKey, '1');
  const start = beginLesson(slug, achieved.size > 0);
  if (checking) achieved.add(id);
  writeRaw(milestonesKey, JSON.stringify([...achieved]));
  writeRaw(storageKey, JSON.stringify(next));

  if (start.isNew && start.startedAt) {
    trackLessonEvent('lesson_start', { tutorial_slug: slug, locale });
  }
  if (firstCheck) {
    trackLessonEvent('lesson_step_completed', { tutorial_slug: slug, locale, step_id: id });
  }
  if (firstFinish) {
    trackLessonEvent('lesson_completed', { tutorial_slug: slug, locale });
    trackLessonEvent('lesson_outcome_self_verified', {
      tutorial_slug: slug,
      locale,
      step_id: 'outcome-verified',
      ...(start.startedAt
        ? { elapsed_seconds: lessonElapsedSeconds(start.startedAt) }
        : {}),
    });
  }
  return true;
}

export function markRead(slug: string) {
  const read = parseReadSlugs(readRaw(READ_STORAGE_KEY));
  if (!read.includes(slug)) {
    writeRaw(READ_STORAGE_KEY, JSON.stringify([...read, slug]));
  }
}

export function markLastTutorial(slug: string) {
  if (readRaw(LAST_TUTORIAL_STORAGE_KEY) !== slug) {
    writeRaw(LAST_TUTORIAL_STORAGE_KEY, slug);
  }
}

export function writeStepProgress(slug: string, done: number, total: number) {
  writeRaw(stepProgressStorageKey(slug), JSON.stringify({ done, total }));
}

export function beginLesson(
  slug: string,
  hasExistingProgress: boolean,
): { startedAt: number | null; isNew: boolean } {
  const key = lessonStartedAtStorageKey(slug);
  const existing = Number(readRaw(key));
  if (Number.isFinite(existing) && existing > 0) return { startedAt: existing, isNew: false };
  if (hasExistingProgress) return { startedAt: null, isNew: false };
  const startedAt = Date.now();
  writeRaw(key, String(startedAt));
  return { startedAt, isNew: true };
}

export const goalKey = '1hour-guide:goal:v1';
export const skipKey = (slug: string) => `1hour-guide:skip:v1:${slug}`;
export function selectGoal(id: string) { writeRaw(goalKey, id); }
export function setSkipped(slug: string, skip: boolean) { writeRaw(skipKey(slug), skip ? '1' : '0'); }
