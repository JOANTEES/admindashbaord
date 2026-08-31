"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { prefetchCommonAppData } from "@/lib/queries";

export function AppPrefetch() {
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;

    const run = () => prefetchCommonAppData(queryClient);

    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(run, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }

    const timer = setTimeout(run, 0);
    return () => clearTimeout(timer);
  }, [isAuthenticated, isLoading, queryClient]);

  return null;
}
