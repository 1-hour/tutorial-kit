'use client';

import { useEffect, useState } from 'react';

import type { Challenge } from '@/lib/types';

export function CourseChallenge({ zh, slug, challenge }: { zh: boolean; slug: string; challenge: Challenge }) {
  const { title, prompt, checks, version } = challenge;
  const key = `1hour:${slug}:challenge:v${version}`;
  const [done, setDone] = useState<boolean[] | null>(null);
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    let values: unknown[] = [];
    try { values = JSON.parse(localStorage.getItem(key) || '[]'); }
    catch { setSaved(false); }
    setDone(checks.map((_, i) => values?.[i] === true));
  }, [key, checks]);

  return (
    <section id="challenge" className="my-10 border-y py-6 space-y-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p>{prompt}</p>
      {challenge.localTest && <details>
        <summary className="cursor-pointer py-3">{zh ? '审阅本地测试' : 'Review local test'}</summary>
        <pre className="overflow-x-auto bg-muted p-3"><code>{challenge.localTest.source}</code></pre>
        <p className="mt-3"><code>{challenge.localTest.command}</code></p>
      </details>}
      <fieldset disabled={!done}>
        <legend className="font-medium" aria-live="polite">{zh ? '自评检查点' : 'Self-assessment'} · {done?.filter(Boolean).length ?? '–'}/{checks.length}</legend>
        {checks.map((text, i) => (
          <label key={i} className="flex items-start gap-3 py-3 cursor-pointer">
            <input type="checkbox" className="mt-1 size-4 shrink-0" checked={done?.[i] ?? false} onChange={e => {
              if (!done) return;
              const next = [...done];
              next[i] = e.target.checked;
              setDone(next);
              try { localStorage.setItem(key, JSON.stringify(next)); setSaved(true); }
              catch { setSaved(false); }
            }} />{text}
          </label>
        ))}
      </fieldset>
      <p role="status" className="text-sm text-muted-foreground">
        {saved ? (zh ? '进度仅保存在此浏览器。' : 'Progress stays in this browser. ') : (zh ? '存储不可用，刷新可能丢失进度。' : 'Storage unavailable. Progress may be lost. ')}
        {zh ? '勾选仅代表自评，本站不运行代码，也不验证结果。' : 'Self-reported only. This site neither runs code nor verifies results.'}
      </p>
    </section>
  );
}
