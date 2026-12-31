'use client';

export function HomeSearch({ zh }: { zh: boolean }) {
  return <button type="button" data-testid="home-search"
    className="mx-auto mb-4 block min-h-12 w-full max-w-xl rounded-xl border-2 border-primary bg-background px-4 text-left shadow-sm"
    onClick={() => window.dispatchEvent(new Event('guide:search'))}>
    {zh ? '搜索教程，例如 Claude Code…' : 'Search tutorials, e.g. Claude Code…'}
  </button>;
}
