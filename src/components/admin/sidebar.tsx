"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { focusRing } from "./styles";

export type AdminNavItem = { href: string; label: string };

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Admin kenar menüsü: masaüstünde sabit, mobilde açılır/kapanır. */
export function AdminSidebar({ items }: { items: AdminNavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const listId = useId();
  const current = items.find((i) => isActive(pathname, i.href));

  return (
    <nav aria-label="Yönetim menüsü" className="md:w-56 md:shrink-0">
      <button
        type="button"
        className={`flex w-full items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-900 md:hidden dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 ${focusRing}`}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
      >
        <span>Menü{current ? `: ${current.label}` : ""}</span>
        <span aria-hidden="true">{open ? "▲" : "▼"}</span>
      </button>
      <ul id={listId} className={`${open ? "mt-2 block" : "hidden"} space-y-0.5 md:sticky md:top-4 md:mt-0 md:block`}>
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={`block rounded-lg border-l-4 px-3 py-2 text-sm ${focusRing} ${
                  active
                    ? "border-amber-500 bg-amber-50 font-semibold text-neutral-900 dark:bg-amber-500/10 dark:text-amber-200"
                    : "border-transparent text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
