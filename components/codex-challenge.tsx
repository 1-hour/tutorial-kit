'use client';

import { useEffect, useState } from 'react';

const key = '1hour:codex-cli-basics:challenge:v1';

export function CodexChallenge({ zh }: { zh: boolean }) {
  const [done, setDone] = useState<boolean[] | null>(null);
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    let values: unknown[] = [];
    try { values = JSON.parse(localStorage.getItem(key) || '[]'); }
    catch { setSaved(false); }
    setDone([0, 1, 2].map(i => values?.[i] === true));
  }, []);

  const checks = zh ? [
    '我先让 Codex 只读分析，并确认了项目的启动命令。',
    '我让它只改 README，写明前置条件和启动步骤。',
    '我检查了 git diff 和 git status，确认没有无关改动，并对照项目配置核实了命令。',
  ] : [
    'I asked Codex to inspect the project without edits and identified the start command.',
    'I limited edits to the README and documented prerequisites and startup steps.',
    'I reviewed git diff and git status for unrelated changes and checked the command against the project configuration.',
  ];

  return (
    <section id="challenge" className="my-10 border-y py-6 space-y-3">
      <h2 className="text-xl font-semibold">{zh ? '独立挑战 · 补全启动说明' : 'Solo challenge · Write a quick start'}</h2>
      <p>{zh ? '选一个干净的练习仓库，自己设计 Codex CLI 提示词，让新同事能按 README 启动项目。' : 'In a clean practice repo, write your own Codex CLI prompts so a teammate can start the project from the README.'}</p>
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
