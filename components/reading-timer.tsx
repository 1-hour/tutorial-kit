'use client';

import { FocusSession } from './focus-session';
import { CompletionConfetti } from './completion-confetti';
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

export function ReadingTimer({ title, slug, duration, locale }: { title: string; slug: string; duration: number; locale: string }) {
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
    <>
    <CompletionConfetti slug={slug} locale={locale} active={verified} />
    <div className="mt-6 rounded-lg border bg-muted/30 p-4 text-sm" data-testid="lesson-status">
      <FocusSession slug={slug} key={slug} zh={zh} status={status} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={verified ? 'font-medium text-green-700 dark:text-green-300' : 'font-medium'}>
          {status}
        </span>
        <span className="text-muted-foreground">
          {zh ? `阅读 ${percent}%` : `Read ${percent}%`}
        </span>
      </div>
      {verified && <section data-testid="completion-card" className="mt-3 rounded-lg border bg-background p-4">
        <strong>{zh ? '成果已自验' : 'Self-verified'} · 1hour.guide</strong>
        <p className="my-2 font-medium">{title}</p>
        <button className="min-h-11 underline" onClick={() => {
          const canvas = document.createElement('canvas');
          canvas.width = 1200;
          canvas.height = 630;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.fillStyle = '#103831';
          ctx.fillRect(0, 0, 1200, 630);
          ctx.fillStyle = '#bcf7ce';
          ctx.font = '36px sans-serif';
          ctx.fillText(zh ? '课程完成 · 成果已自验' : 'Lesson complete · Self-verified', 72, 112);
          ctx.fillText('1hour.guide', 72, 540);
          ctx.fillStyle = 'white';
          ctx.font = 'bold 58px sans-serif';
          const lines = [''];
          for (const char of title) {
            if (lines.length < 3 && ctx.measureText(lines[lines.length - 1] + char).width > 1056) lines.push('');
            lines[lines.length - 1] += char;
          }
          lines.forEach((line, i) => ctx.fillText(line, 72, 250 + i * 80, 1056));
          const link = document.createElement('a');
          link.download = `${slug}.png`;
          link.href = canvas.toDataURL();
          link.click();
        }}>{zh ? '下载成果卡片' : 'Download completion card'}</button>
      </section>}
      <progress
        className="mt-3 h-2 w-full accent-[color:var(--primary)]"
        max={100}
        value={percent}
        aria-label={zh ? '阅读进度' : 'Reading progress'}
      />
    </div>
    </>
  );
}
