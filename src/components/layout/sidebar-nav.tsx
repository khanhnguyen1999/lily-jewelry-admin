"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gem, LayoutDashboard, Package, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/products", label: "Sản phẩm", icon: Package, exact: false },
  { href: "/products/new", label: "Thêm sản phẩm", icon: Plus, exact: true },
];

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <Link href="/" className="flex items-center gap-2.5 px-5 py-5" onClick={onNavigate}>
        <span className="flex size-8 items-center justify-center rounded-xl bg-gold/15">
          <Gem className="size-4.5 text-gold" />
        </span>
        <span className="text-[15px] font-semibold tracking-tight">
          Lily <span className="text-gold">Jewelry</span>
        </span>
      </Link>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {links.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          // "Thêm sản phẩm" must not light up "Sản phẩm" and vice-versa
          const isNewPage = pathname === "/products/new";
          const highlighted = href === "/products" ? active && !isNewPage : active;
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                highlighted
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
              )}
            >
              <Icon className={cn("size-4.5", highlighted && "text-gold")} />
              {label}
            </Link>
          );
        })}
      </nav>

      <p className="px-5 py-4 text-xs text-muted-foreground">
        Lily Jewelry · {new Date().getFullYear()}
      </p>
    </div>
  );
}
