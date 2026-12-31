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

export function TutorialsProgress({ titles, slugs, locale }: { titles: string[]; slugs: string[]; locale: string }) {
  const keys = useMemo(
    () => [READ_STORAGE_KEY, ...slugs.map(stepProgressStorageKey)],
    [slugs],
  );
  const snapshot = useLearningSnapshot(keys);
  const values = parseSnapshot(snapshot, keys);
  const validSlugs = new Set(slugs);
  const readCount = parseReadSlugs(values[0]).filter((slug) => validSlugs.has(slug)).length;
  const rows: { slug: string; title: string; done: number; total: number }[] = [];
  let inProgress = 0;
  let verified = 0;

  slugs.forEach((slug, index) => {
    const summary = parseStepProgress(values[index + 1]);
    if (!summary || summary.done === 0) return;
    rows.push({ slug, title: titles[index], ...summary });
    if (summary.done === summary.total) verified += 1;
    else inProgress += 1;
  });

  if (readCount === 0 && inProgress === 0 && verified === 0) return null;

  const zh = locale === 'zh';
  return (
    <div className="mb-8 rounded-lg border bg-muted/40 p-4" data-testid="tutorials-progress">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">{zh ? '你的课堂记录' : 'Your classroom record'}</span>
        <span className="text-xs text-muted-foreground">{zh ? '仅保存在本机' : 'Saved only on this device'}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
        <span>{zh ? `已阅读 ${readCount} 篇` : `${readCount} read`}</span>
        <span>{zh ? `进行中 ${inProgress} 门` : `${inProgress} in progress`}</span>
        <span className={verified > 0 ? 'font-medium text-green-700 dark:text-green-300' : undefined}>
          {zh ? `成果已验收 ${verified} 门` : `${verified} self-verified`}
        </span>
      </div>
      {rows.length > 0 && <ul className="mt-3 divide-y text-sm">
        {rows.map(row => <li key={row.slug}>
          <a className="flex min-h-11 items-center justify-between gap-3 hover:underline" href={`/${locale}/tutorials/${row.slug}/`}>
            <span>{row.title}</span><span>{row.done}/{row.total}</span>
          </a>
        </li>)}
      </ul>}
    </div>
  );
}
