"use client";

import { useEffect } from "react";
import { useWorkspaceStore } from "@/stores/workspace-store";

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const storageError = useWorkspaceStore((state) => state.storageError);
  useEffect(() => {
    const warn = () => { if (!useWorkspaceStore.getState().storageError) useWorkspaceStore.setState({ storageError: true }); };
    window.addEventListener("idoljeodol-storage-error", warn);
    void useWorkspaceStore.persist.rehydrate();
    return () => window.removeEventListener("idoljeodol-storage-error", warn);
  }, []);
  return <>{storageError && <div className="storage-warning" role="alert">브라우저 저장소를 사용할 수 없거나 저장 자료를 읽지 못했어요. 현재 탭의 변경 내용은 새로고침 후 유지되지 않을 수 있습니다.</div>}{children}</>;
}
