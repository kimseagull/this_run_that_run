"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { findPart, type PartKind } from "@/lib/demo-data";
import { isBudget } from "@/lib/demo-budget";
import { bootIssues, emptyWorkshop, exampleParts, installDecision, parseWorkshop, restoreData, type Connections, type SavedPc, type Workshop } from "@/lib/demo-workshop";

type WorkspaceStore = {
  current: Workshop; saved: SavedPc[]; activeId: string | null; hydrated: boolean; storageError: boolean;
  choosePart: (kind: PartKind, id?: string) => void;
  fillExample: () => void;
  connect: (patch: Partial<Connections>) => void;
  boot: () => string[];
  install: (id: string) => string | null;
  uninstall: (id: string) => void;
  setExisting: (value: number) => void;
  setBudget: (value: number | null) => void;
  save: (name: string) => boolean;
  load: (id: string) => void;
  newPc: () => void;
  rename: (id: string, name: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
};
function storageFailed() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("idoljeodol-storage-error"));
}
const browserStorage = {
  getItem: (name: string) => { try { return localStorage.getItem(name); } catch { storageFailed(); return null; } },
  setItem: (name: string, value: string) => { try { localStorage.setItem(name, value); } catch { storageFailed(); } },
  removeItem: (name: string) => { try { localStorage.removeItem(name); } catch { storageFailed(); } },
};
const snapshot = <T,>(value: T): T => structuredClone(value);
export const useWorkspaceStore = create<WorkspaceStore>()(persist((set, get) => ({
  current: emptyWorkshop(), saved: [], activeId: null, hydrated: false, storageError: false,
  choosePart: (kind, id) => {
    if (id && findPart(id)?.kind !== kind) return;
    set((state) => {
      const parts = { ...state.current.parts };
      if (id) parts[kind] = id; else delete parts[kind];
      return { current: { ...state.current, parts, booted: false, connections: { ...state.current.connections, ...(kind === "gpu" ? { video: null } : {}) } } };
    });
  },
  fillExample: () => set((state) => ({ current: { ...state.current, parts: { ...exampleParts }, booted: false } })),
  connect: (patch) => set((state) => ({ current: { ...state.current, connections: { ...state.current.connections, ...patch }, booted: false } })),
  boot: () => { const issues = bootIssues(get().current); if (!issues.length) set((state) => ({ current: { ...state.current, booted: true } })); return issues; },
  install: (id) => { const error = installDecision(get().current, id); if (error) return error; set((state) => ({ current: { ...state.current, installed: [...state.current.installed, id] } })); return null; },
  uninstall: (id) => set((state) => ({ current: { ...state.current, installed: state.current.installed.filter((item) => item !== id) } })),
  setExisting: (value) => { if (Number.isFinite(value) && value >= 0 && value <= 100000) set((state) => ({ current: { ...state.current, existingGb: value } })); },
  setBudget: (value) => { if (value === null || isBudget(value)) set((state) => ({ current: { ...state.current, budgetWon: value } })); },
  save: (name) => {
    const current = { ...snapshot(get().current), name: name.trim().slice(0, 60) || "나의 컴퓨터" };
    const id = get().activeId ?? crypto.randomUUID();
    const pc: SavedPc = { id, schemaVersion: 1, savedAt: new Date().toISOString(), workshop: current };
    set((state) => ({ current, activeId: id, saved: [pc, ...state.saved.filter((saved) => saved.id !== id)] }));
    return !get().storageError;
  },
  load: (id) => { const pc = get().saved.find((item) => item.id === id); if (pc) { const current = parseWorkshop(snapshot(pc.workshop)); if (current) set({ current, activeId: id }); } },
  newPc: () => set({ current: emptyWorkshop(), activeId: null }),
  rename: (id, name) => { const trimmed = name.trim().slice(0, 60); if (!trimmed) return; set((state) => ({ saved: state.saved.map((pc) => pc.id === id ? { ...pc, workshop: { ...pc.workshop, name: trimmed } } : pc), current: state.activeId === id ? { ...state.current, name: trimmed } : state.current })); },
  duplicate: (id) => { const pc = get().saved.find((item) => item.id === id); if (pc) set((state) => ({ saved: [{ ...snapshot(pc), id: crypto.randomUUID(), savedAt: new Date().toISOString(), workshop: { ...snapshot(pc.workshop), name: `${pc.workshop.name.slice(0, 55)} 복사본` } }, ...state.saved] })); },
  remove: (id) => set((state) => ({ saved: state.saved.filter((pc) => pc.id !== id), activeId: state.activeId === id ? null : state.activeId })),
}), {
  name: "idoljeodol-workspace-v1", version: 1,
  storage: createJSONStorage(() => browserStorage), skipHydration: true,
  partialize: (state) => ({ current: state.current, saved: state.saved, activeId: state.activeId }),
  merge: (persisted, state) => ({ ...state, ...restoreData(persisted) }),
  onRehydrateStorage: () => (_state, error) => { useWorkspaceStore.setState({ hydrated: true, ...(error ? { storageError: true } : {}) }); },
}));
