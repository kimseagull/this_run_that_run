"use client";
import { useEffect } from "react";
import { useApiWorkspace } from "@/stores/api-workspace";
export function ApiProvider({ children }: { children: React.ReactNode }) {
  const current = useApiWorkspace((s) => s.current),
    status = useApiWorkspace((s) => s.status),
    init = useApiWorkspace((s) => s.init),
    check = useApiWorkspace((s) => s.checkNow);
  useEffect(() => {
    void init();
  }, [init]);
  useEffect(() => {
    if (status !== "ready") return;
    const timer = setTimeout(() => {
      void check();
    }, 300);
    return () => clearTimeout(timer);
  }, [current, status, check]);
  return children;
}
