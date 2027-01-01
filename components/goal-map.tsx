'use client';
import { trackLessonEvent } from '@/lib/lesson-analytics';
import { useMemo } from 'react';
import type { ResolvedLearningPath } from '@/lib/types';
import { goalKey, skipKey, selectGoal, setSkipped, stepProgressStorageKey, parseStepProgress, parseSnapshot, useLearningSnapshot } from '@/lib/learning-progress';

export function GoalMap({ paths, locale }: { paths: ResolvedLearningPath[]; locale: string }) {
  const zh = locale === 'zh';
  const keys = useMemo(() => [goalKey, ...paths.flatMap(p => p.tutorials.flatMap(t => [skipKey(t.slug), stepProgressStorageKey(t.slug)]))], [paths]);
  const values = parseSnapshot(useLearningSnapshot(keys), keys);
  const path = paths.find(p => p.id === values[0]) ?? paths[0];
  if (!path) return null;
  const nodes = path.tutorials.map(t => {
    const progress = parseStepProgress(values[keys.indexOf(stepProgressStorageKey(t.slug))]);
    return { ...t, progress, done: progress && progress.done === progress.total, skipped: values[keys.indexOf(skipKey(t.slug))] === '1' };
  });
  const next = nodes.find(n => !n.done && !n.skipped);
  const href = (slug: string) => `/${locale}/tutorials/${slug}/`;
  return <section data-testid="goals" className="mx-auto mb-6 max-w-2xl text-left">
    <label className="font-medium">{zh ? '今天想完成什么？' : 'What do you want to achieve today?'}
      <select className="my-3 block min-h-12 w-full rounded-lg border bg-background px-3" value={path.id} onChange={e => { selectGoal(e.target.value); trackLessonEvent('goal_selected'); }}>
        {paths.map(p => <option key={p.id} value={p.id}>{p.outcome}</option>)}
      </select>
    </label>
    <div aria-live="polite">{next ? <a className="block rounded-lg bg-primary p-3 text-primary-foreground" href={href(next.slug)}>
      {zh ? '按路径推荐下一课：' : 'Next in sequence: '}{next.title} →
    </a> : (zh ? '没有待学课程，可展开图谱复习。' : 'Nothing pending. Open the map to review.')}</div>
    <details className="mt-2">
      <summary className="cursor-pointer py-3">{zh ? '技能图谱 · 本机自评，非实测' : 'Skill map · local self-assessment, not tested'}</summary>
      <ol>{nodes.map((n, i) => <li key={n.slug} className="flex flex-wrap items-center justify-between gap-2 border-t py-2 text-sm">
        <a className="min-w-0 flex-1 py-3 hover:underline" href={href(n.slug)}>{i + 1}. {n.title} {n.progress && `${n.progress.done}/${n.progress.total}`}</a>
        {n.done ? (zh ? '自评完成' : 'Self-assessed') : <button className="min-h-11 rounded-lg border px-2" aria-pressed={n.skipped} onClick={() => { setSkipped(n.slug, !n.skipped); if (!n.skipped) trackLessonEvent('lesson_skipped'); }}>
          {n.skipped ? (zh ? '撤销跳过' : 'Undo skip') : (zh ? '已会，跳过' : 'Skip known')}
        </button>}
      </li>)}</ol>
    </details>
  </section>;
}
