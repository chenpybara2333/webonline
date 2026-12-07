"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  MessageSquareText,
  SlidersHorizontal,
  PenSquare,
  ShieldCheck,
  User,
} from "lucide-react";

const BASE_NAV_ITEMS = [
  { href: "/", label: "全部讨论", icon: MessageSquareText },
  { href: "/setup", label: "配置向导", icon: SlidersHorizontal },
  { href: "/posts/new", label: "发布新帖", icon: PenSquare },
  { href: "/profile", label: "个人中心", icon: User },
] as const;

const ADMIN_NAV_ITEM = {
  href: "/admin",
  label: "管理后台",
  icon: ShieldCheck,
} as const;

interface MobileNavProps {
  showAdmin?: boolean;
}

export function MobileNav({ showAdmin = false }: MobileNavProps) {
  const navItems = showAdmin
    ? [...BASE_NAV_ITEMS, ADMIN_NAV_ITEM]
    : [...BASE_NAV_ITEMS];
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  function isActiveRoute(href: string): boolean {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div ref={containerRef} className="relative md:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-nav-menu"
        aria-label={open ? "关闭导航菜单" : "打开导航菜单"}
        title={open ? "关闭导航菜单" : "打开导航菜单"}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200/80 bg-white text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
      >
        {open ? (
          <X className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Menu className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {open && (
        <nav
          id="mobile-nav-menu"
          aria-label="移动端主导航"
          className="absolute right-0 top-full z-40 mt-2 w-52 origin-top-right rounded-xl border border-zinc-200/90 bg-white/95 p-1.5 shadow-lg backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95"
        >
          <ul className="space-y-0.5">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = isActiveRoute(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={
                      active
                        ? "flex items-center gap-2.5 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300"
                        : "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
