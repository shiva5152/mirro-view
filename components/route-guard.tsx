"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const PUBLIC_PATHS = ["/", "/login", "/register"];

function isPublic(pathname: string) {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (pathname.startsWith("/reports/")) return true;
  return false;
}

export default function RouteGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const pub = isPublic(pathname);

  useEffect(() => {
    if (!loading && !user && !pub) {
      router.replace("/login");
    }
  }, [loading, user, pub, router]);

  // While checking auth on a protected route, show a full-screen spinner
  if (loading && !pub) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F3F4F6" }}>
        <div className="w-6 h-6 rounded-full border-2 border-gray-200 border-t-green-500 animate-spin" />
      </div>
    );
  }

  // Block render until redirect happens (prevents flash of protected content)
  if (!loading && !user && !pub) {
    return null;
  }

  return <>{children}</>;
}
