'use client';

import { useMemo } from 'react';
import {
  parseReadSlugs,
  parseSnapshot,
  parseStepProgress,
  READ_STORAGE_KEY,
  stepProgressStorageKey,
  useLearningSnapshot,
} from '@/lib/learning-progress';

export function CompletedBadge({ slug, locale }: { slug: string; locale: string }) {
  const keys = useMemo(() => [READ_STORAGE_KEY, stepProgressStorageKey(slug)], [slug]);
  const snapshot = useLearningSnapshot(keys);
  const [readRaw, summaryRaw] = parseSnapshot(snapshot, keys);
  const read = parseReadSlugs(readRaw).includes(slug);
  const summary = parseStepProgress(summaryRaw);
  const verified = summary ? summary.done === summary.total : false;
  const inProgress = summary ? summary.done > 0 && !verified : false;
  const zh = locale === 'zh';

  if (!verified && !inProgress && !read) return null;

  const label = verified
    ? zh ? '✓ 成果已验收' : '✓ Self-verified'
    : inProgress
      ? zh ? `进行中 ${summary?.done}/${summary?.total}` : `In progress ${summary?.done}/${summary?.total}`
      : zh ? '已阅读' : 'Read';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${
        verified
          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
          : inProgress
            ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
            : 'bg-muted text-muted-foreground'
      }`}
    >
      {label}
    </span>
  );
}
