'use client';

import { useCallback, useSyncExternalStore } from 'react';

export const READ_STORAGE_KEY = 'tutorial-completed';
export const LAST_TUTORIAL_STORAGE_KEY = '1hour-guide:last-tutorial:v1';
const LEARNING_EVENT = '1hour-guide:learning-progress';
const memoryRaw = new Map<string, string>();

export type StepProgress = {
  done: number;
  total: number;
};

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
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === READ_STORAGE_KEY ||
      event.key === LAST_TUTORIAL_STORAGE_KEY ||
      event.key?.startsWith('1hour-guide:step-progress:') ||
      event.key?.startsWith('1hour-guide:lesson-started-at:')
    ) {
      onChange();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(LEARNING_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(LEARNING_EVENT, onChange);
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
