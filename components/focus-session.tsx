'use client';

import { useEffect, useState } from 'react';

const hour = 3600000;
export function FocusSession({ slug, zh, status }: { slug: string; zh: boolean; status: string }) {
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(hour);
  const [active, setActive] = useState(false);
  const key = `1hour-guide:focus:v1:${slug}`;
  function save(end: number | null, left: number) {
    setDeadline(end);
    setRemaining(left);
    try { localStorage.setItem(key, JSON.stringify({ end, left })); } catch { /* memory only */ }
  }
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const { end, left } = JSON.parse(localStorage.getItem(key) || '{}');
        if (!Number.isInteger(left) || left < 0 || left > hour) return;
        if (end !== null && (!Number.isSafeInteger(end) || end <= 0 || end > Date.now() + hour)) return;
        setRemaining(end === null ? left : Math.max(0, end - Date.now()));
        setDeadline(end);
        setActive(true);
      } catch { /* ignore unavailable or corrupt storage */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [key]);
  useEffect(() => {
    if (!deadline) return;
    const timer = window.setInterval(() => {
      const left = Math.min(hour, Math.max(0, deadline - Date.now()));
      setRemaining(left);
      if (!left) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [deadline]);

  if (!active) return <button className="min-h-11 font-medium underline" data-testid="focus-start" onClick={() => {
    save(Date.now() + hour, hour);
    setActive(true);
  }}>{zh ? '开始 60 分钟专注' : 'Start 60-minute focus'}</button>;

  const seconds = Math.ceil(remaining / 1000);
  return <div data-testid="focus-bar" className="fixed inset-x-0 top-0 z-[60] flex flex-wrap items-center justify-center gap-x-3 border-b bg-background px-2 text-sm shadow">
    <span className="w-full text-center sm:w-auto">{status}</span>
    {seconds ? <>
      <span role="timer" className="font-mono">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>
      <button className="min-h-11 px-2" onClick={() => {
        if (deadline) {
          save(null, Math.min(hour, Math.max(0, deadline - Date.now())));
        } else save(Date.now() + remaining, remaining);
      }}>{deadline ? (zh ? '暂停' : 'Pause') : (zh ? '继续' : 'Resume')}</button>
    </> : <span role="status">{zh ? '时间到，可继续学习' : 'Time’s up — keep learning'}</span>}
    <button className="min-h-11 px-2" onClick={() => {
      try { localStorage.removeItem(key); } catch { /* memory only */ }
      setActive(false);
      setDeadline(null);
    }}>{zh ? '退出专注' : 'Exit focus'}</button>
  </div>;
}
