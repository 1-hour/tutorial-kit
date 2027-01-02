'use client';

/**
 * Counterscale beacon（客户端组件）
 *
 * 自建访问统计：无 cookie、无第三方脚本，Image pixel GET /collect。
 * 用 usePathname 跟踪 SPA 路由变化（静态导出 + <Link> 客户端导航都能上报）。
 * localhost 不上报。
 */
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

export function CounterscaleBeacon({
  siteId,
  endpoint,
}: {
  siteId: string;
  endpoint: string;
}) {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') return;

    const isNewVisit = first.current && !sessionStorage.getItem('cs:v');
    sessionStorage.setItem('cs:v', '1');

    const params = new URLSearchParams({
      sid: siteId,
      h: `${window.location.protocol}//${host}`,
      p: pathname,
      r: first.current ? document.referrer : '',
      nv: isNewVisit ? '1' : '0',
      ht: first.current ? '1' : '0',
    });
    first.current = false;

    const img = new Image();
    img.referrerPolicy = 'no-referrer-when-downgrade';
    img.src = `${endpoint}?${params.toString()}`;
  }, [pathname, siteId, endpoint]);

  return null;
}
