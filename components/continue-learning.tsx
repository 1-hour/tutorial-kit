'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { trackLessonEvent } from '@/lib/lesson-analytics';
import {
  LAST_TUTORIAL_STORAGE_KEY,
  parseReadSlugs,
  parseSnapshot,
  parseStepProgress,
  READ_STORAGE_KEY,
  stepProgressStorageKey,
  useLearningSnapshot,
} from '@/lib/learning-progress';
import type { Locale } from '@/lib/types';

type ContinueLearningItem = {
  slug: string;
  title: string;
};

export function ContinueLearning({ items, locale }: { items: ContinueLearningItem[]; locale: Locale }) {
  const lastKeys = useMemo(() => [LAST_TUTORIAL_STORAGE_KEY], []);
  const lastSnapshot = useLearningSnapshot(lastKeys);
  const lastSlug = parseSnapshot(lastSnapshot, lastKeys)[0];
  const item = items.find((tutorial) => tutorial.slug === lastSlug);
  const keys = useMemo(
    () => [READ_STORAGE_KEY, stepProgressStorageKey(item?.slug ?? '')],
    [item?.slug],
  );
  const snapshot = useLearningSnapshot(keys);
  const [readRaw, summaryRaw] = parseSnapshot(snapshot, keys);
  const summary = item ? parseStepProgress(summaryRaw) : null;
  const read = item ? parseReadSlugs(readRaw).includes(item.slug) : false;
  const zh = locale === 'zh';

  if (!item) return null;

  const progress = summary && summary.done > 0
    ? summary.done === summary.total
      ? zh ? '成果已自行验收' : 'Outcome self-verified'
      : zh ? `实操 ${summary.done}/${summary.total}` : `Practice ${summary.done}/${summary.total}`
    : read
      ? zh ? '已阅读，可继续实操' : 'Read; ready for practice'
      : zh ? '从上次位置继续' : 'Pick up where you left off';

  return (
    <section className="mb-8 rounded-xl border bg-muted/30 p-5" aria-label={zh ? '继续学习' : 'Continue learning'}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--primary)]">
            {zh ? '继续学习' : 'Continue learning'}
          </p>
          <h2 className="mt-1 text-base font-semibold">{item.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{progress} · {zh ? '记录仅保存在本机' : 'Saved only on this device'}</p>
        </div>
        <Link
          href={`/${locale}/tutorials/${item.slug}/`}
          onClick={() => trackLessonEvent('lesson_resume', { tutorial_slug: item.slug, locale })}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90"
        >
          {zh ? '继续课程 →' : 'Resume lesson →'}
        </Link>
      </div>
    </section>
  );
}
