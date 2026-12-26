import Link from 'next/link';

type MobileNavItem = {
  href: string;
  label: string;
};

export function MobileNav({ items, label }: { items: MobileNavItem[]; label: string }) {
  return (
    <details className="relative lg:hidden">
      <summary
        className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-lg border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
        aria-label={label}
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </summary>
      <nav className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border bg-background p-2 shadow-lg" aria-label={label}>
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </details>
  );
}
