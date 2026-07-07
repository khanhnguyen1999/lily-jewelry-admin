"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Gem } from "lucide-react";
import { useSession } from "../hooks/use-auth";

/** Blocks the subtree until a session exists; otherwise redirects to /login. */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session, loading } = useSession();

  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, session, router]);

  if (loading || !session) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <span className="flex size-12 animate-pulse items-center justify-center rounded-2xl bg-gold/15">
            <Gem className="size-6 text-gold" />
          </span>
          <p className="text-sm text-muted-foreground">Đang kiểm tra phiên đăng nhập…</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
