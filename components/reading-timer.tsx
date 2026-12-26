'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  markLastTutorial,
  markRead,
  parseReadSlugs,
  parseSnapshot,
  parseStepProgress,
  READ_STORAGE_KEY,
  stepProgressStorageKey,
  useLearningSnapshot,
} from '@/lib/learning-progress';

export function ReadingTimer({ slug, duration, locale }: { slug: string; duration: number; locale: string }) {
  const [progress, setProgress] = useState(0);
  const keys = useMemo(() => [READ_STORAGE_KEY, stepProgressStorageKey(slug)], [slug]);
  const snapshot = useLearningSnapshot(keys);
  const [readRaw, summaryRaw] = parseSnapshot(snapshot, keys);
  const read = parseReadSlugs(readRaw).includes(slug);
  const summary = parseStepProgress(summaryRaw);
  const verified = summary ? summary.done === summary.total : false;
  const zh = locale === 'zh';

  useEffect(() => {
    markLastTutorial(slug);
    const handler = () => {
      const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const value = height > 0 ? winScroll / height : 0;
      setProgress(value);
      if (value >= 0.95) markRead(slug);
    };
    handler();
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, [slug]);

  const percent = Math.min(100, Math.max(0, Math.round(progress * 100)));
  const status = verified
    ? zh ? '✓ 成果已自行验收' : '✓ Outcome self-verified'
    : summary && summary.done > 0
      ? zh ? `实操进行中 ${summary.done}/${summary.total}` : `In progress ${summary.done}/${summary.total}`
      : read
        ? zh ? '已阅读' : 'Read'
        : zh ? `${duration} 分钟课程` : `${duration}-minute lesson`;

  return (
    <div className="mt-6 rounded-lg border bg-muted/30 p-4 text-sm" data-testid="lesson-status">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={verified ? 'font-medium text-green-700 dark:text-green-300' : 'font-medium'}>
          {status}
        </span>
        <span className="text-muted-foreground">
          {zh ? `阅读 ${percent}%` : `Read ${percent}%`}
        </span>
      </div>
      <progress
        className="mt-3 h-2 w-full accent-[color:var(--primary)]"
        max={100}
        value={percent}
        aria-label={zh ? '阅读进度' : 'Reading progress'}
      />
    </div>
  );
}
