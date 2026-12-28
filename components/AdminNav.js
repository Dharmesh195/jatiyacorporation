'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// A client component because the current path is the only thing it needs, and Next 15
// does not expose the request path to a server layout.
export default function AdminNav({ items }) {
  const pathname = usePathname();

  return (
    <nav className="admin__nav" aria-label="Admin sections">
      {items.map(([href, label]) => {
        // /admin would otherwise match every section, so it only matches exactly.
        const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? 'page' : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
