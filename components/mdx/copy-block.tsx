'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useToast } from '@/components/toast';
import type { Locale } from '@/lib/types';

export type CopyBlockProps = {
  slug: string;
  locale: Locale;
  copyId: string;
  text: string;
  language?: string;
  label?: string;
};

type CopyStatus = 'idle' | 'copying' | 'success' | 'error';

const subscribeToMount = () => () => {};
const getMountedSnapshot = () => true;
const getServerSnapshot = () => false;

export function CopyBlock({ slug, locale, copyId, text, language = 'text', label }: CopyBlockProps) {
  const { toast } = useToast();
  const [status, setStatus] = useState<CopyStatus>('idle');
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useSyncExternalStore(subscribeToMount, getMountedSnapshot, getServerSnapshot);

  useEffect(() => {
    return () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  const copy = async () => {
    if (status === 'copying') return;
    setStatus('copying');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(text);
      setStatus('success');
      toast(locale === 'zh' ? '已复制' : 'Copied', 'success');
    } catch {
      setStatus('error');
      toast(
        locale === 'zh' ? '复制失败，请手动选择文本复制' : 'Copy failed; select the text and copy it manually',
        'error',
      );
    }
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setStatus('idle'), 2200);
  };

  const buttonLabel =
    status === 'copying'
      ? locale === 'zh'
        ? '复制中…'
        : 'Copying…'
      : status === 'success'
        ? locale === 'zh'
          ? '已复制 ✓'
          : 'Copied ✓'
        : status === 'error'
          ? locale === 'zh'
            ? '重试复制'
            : 'Retry copy'
          : locale === 'zh'
            ? '复制'
            : 'Copy';

  return (
    <div className="not-prose my-5 overflow-hidden rounded-lg border" data-testid={`copy-block-${slug}-${copyId}`}>
      <div className="flex min-h-11 items-center justify-between gap-3 border-b bg-muted px-4 py-1 text-xs text-muted-foreground">
        <span>{label ?? language}</span>
        {mounted && (
          <button
            type="button"
            className="min-h-11 shrink-0 cursor-pointer px-2 text-sm font-medium text-foreground hover:text-[color:var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60"
            onClick={copy}
            disabled={status === 'copying'}
          >
            {buttonLabel}
          </button>
        )}
      </div>
      <pre className="m-0 overflow-x-auto rounded-none bg-zinc-950 p-4 text-sm text-zinc-100">
        <code className={`language-${language}`}>{text}</code>
      </pre>
    </div>
  );
}
