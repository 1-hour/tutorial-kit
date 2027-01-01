'use client';
import { useEffect, useState } from 'react';
import { consentKey, enableCounts, trackLessonEvent } from '@/lib/lesson-analytics';
import type { TutorialSummary } from '@/lib/types';

export function LearningReport({ items, locale }: { items: TutorialSummary[]; locale: string }) {
  const zh = locale === 'zh';
  const [rows, setRows] = useState<{title:string; href:string; count:number|null; total:number}[]>([]);
  const [status, setStatus] = useState('');
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    function refresh() {
      try { setEnabled(sessionStorage.getItem(consentKey) === 'yes'); } catch {}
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
  const share = `${zh ? '我的挑战自评' : 'My challenge self-assessment'} · ${score} · https://1hour.guide/${locale}/`;
  function download() {
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#102239'; ctx.fillRect(0,0,1080,600);
    ctx.fillStyle = '#78ead2'; ctx.font = 'bold 44px sans-serif';
    ctx.fillText(zh ? '挑战清单 · 自评（非实测）' : 'Challenge checklist · Self-assessed, not tested',64,110,950);
    ctx.fillStyle = 'white'; ctx.font = 'bold 156px sans-serif';
    ctx.fillText(score,64,350,950);
    ctx.font = '38px sans-serif'; ctx.fillText(`1hour.guide/${locale}/`,64,520);
    const link = document.createElement('a');
    link.download = `1hour-${locale}.png`; link.href = canvas.toDataURL('image/png'); link.click();
    trackLessonEvent('card_requested');
  }
  return <details id="report" className="my-6 border-y py-4 space-y-3">
    <summary className="cursor-pointer font-semibold">{title} · {score}</summary>
    <p>{note}</p>
    <label className="block"><input type="checkbox" checked={enabled} onChange={e => {
      try { enableCounts(e.target.checked); setEnabled(e.target.checked); }
      catch { setStatus(zh ? '存储不可用' : 'Storage unavailable'); }
    }}/> {zh ? '本标签页统计学习操作次数（关闭清空）' : 'Count learning actions in this tab (disable to clear)'}</label>
    <p>{share}</p>
    <button className="border rounded px-3 py-2" onClick={download}>{zh ? '下载自评卡 PNG' : 'Download self-assessment PNG'}</button>
    <button className="border rounded px-3 py-2" onClick={async () => {
      try { await navigator.clipboard.writeText(share); trackLessonEvent('share_copied'); setStatus(zh ? '分享文案已复制' : 'Share text copied'); }
      catch { setStatus(zh ? '请手动复制上方文案' : 'Copy the text above manually'); }
    }}>{zh ? '复制分享文案' : 'Copy share text'}</button>
    {score.startsWith('—') && <p>{zh ? '部分记录无法读取。' : 'Some records are unavailable.'}</p>}
    {rows.map((r,i) => <a className="block underline" key={r.href} href={r.href}>{lines[i]} → {zh ? '继续学习' : 'Continue learning'}</a>)}
    <button className="border rounded px-3 py-2" onClick={async () => {
      try { await navigator.clipboard.writeText(text); setStatus(zh ? '已复制' : 'Copied'); }
      catch { setStatus(zh ? '请手动复制' : 'Copy manually'); }
    }}>{zh ? '复制报告' : 'Copy report'}</button>
    <span role="status"> {status}</span>
    {['请手动复制','Copy manually'].includes(status) && <textarea aria-label={title} readOnly className="block w-full" rows={rows.length+2} value={text}/>}
  </details>;
}
