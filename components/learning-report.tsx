'use client';
import { useEffect, useState } from 'react';
import type { TutorialSummary } from '@/lib/types';

export function LearningReport({ items, locale }: { items: TutorialSummary[]; locale: string }) {
  const zh = locale === 'zh';
  const [rows, setRows] = useState<{title:string; href:string; count:number|null; total:number}[]>([]);
  const [status, setStatus] = useState('');
  useEffect(() => {
    function refresh() {
      setStatus('');
      setRows(items.flatMap(({slug, title, report}) => {
        if (!report) return [];
        const { version, total } = report;
        let count = null;
        try {
          const data = JSON.parse(localStorage.getItem(`1hour:${slug}:challenge:v${version}`) ?? '[]');
          if (Array.isArray(data)) count = data.slice(0,total).filter(x => x === true).length;
        } catch { /* unavailable, not zero */ }
        return [{title, total, count, href:`/${locale}/tutorials/${slug}/#challenge`}];
      }));
    }
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [items, locale]);
  if (!rows.length) return null;
  const title = zh ? '本地学习报告' : 'Local learning report';
  const note = zh ? '仅为自评，不是实测结果。记录只在此浏览器读取，不上传。' : 'Self-assessment, not tested results. Read only in this browser, never uploaded.';
  const score = `${rows.some(r => r.count === null) ? '—' : rows.reduce((n,r)=>n+(r.count ?? 0),0)}/${rows.reduce((n,r)=>n+r.total,0)}`;
  const lines = rows.map(r => `${r.title} · ${r.count ?? '—'}/${r.total}`);
  const text = [`${title} · ${score}`, note, ...lines].join('\n');
  return <details id="report" className="my-6 border-y py-4 space-y-3">
    <summary className="cursor-pointer font-semibold">{title} · {score}</summary>
    <p>{note}</p>
    {score.startsWith('—') && <p>{zh ? '部分记录无法读取。' : 'Some records are unavailable.'}</p>}
    {rows.map((r,i) => <a className="block underline" key={r.href} href={r.href}>{lines[i]} → {zh ? '继续学习' : 'Continue learning'}</a>)}
    <button className="border rounded px-3 py-2" onClick={async () => {
      try { await navigator.clipboard.writeText(text); setStatus(zh ? '已复制' : 'Copied'); }
      catch { setStatus(zh ? '请手动复制' : 'Copy manually'); }
    }}>{zh ? '复制报告' : 'Copy report'}</button>
    <span role="status"> {status}</span>
    {status && <textarea aria-label={title} readOnly className="block w-full" rows={rows.length+2} value={text}/>}
  </details>;
}
