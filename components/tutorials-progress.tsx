'use client';

import { useEffect, useState } from 'react';
import { isCompleted } from './reading-timer';

const STORAGE_KEY = 'tutorial-completed';

function readCompleted(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/**
 * TutorialsProgress — "learning archive" bar for the tutorials list page.
 * Reads the localStorage completion set written by ReadingTimer and shows
 * how many tutorials the visitor has finished.
 */
export function TutorialsProgress({
  total,
  locale,
}: {
  total: number;
  locale: string;
}) {
  const [done, setDone] = useState<number | null>(null);

  useEffect(() => {
    setDone(readCompleted().length);
    const onChange = () => setDone(readCompleted().length);
    window.addEventListener('storage', onChange);
    return () => window.removeEventListener('storage', onChange);
  }, []);

  if (done === null || done === 0 || total === 0) return null;

  const pct = Math.min(100, Math.round((done / total) * 100));
  const zh = locale === 'zh';

  return (
    <div className="mb-8 p-4 rounded-lg border bg-muted/40">
      <div className="flex items-center justify-between text-sm mb-2">
        <span className="font-medium">
          {zh ? '🎯 你的学习进度' : '🎯 Your learning progress'}
        </span>
        <span className="text-muted-foreground">
          {done}/{total} {zh ? '已完成' : 'completed'} · {pct}%
        </span>
      </div>
      <div className="h-2 rounded-full bg-background overflow-hidden border">
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct}%`,
            background: 'linear-gradient(90deg, var(--primary) 0%, var(--primary-gradient-end) 100%)',
          }}
        />
      </div>
    </div>
  );
}
