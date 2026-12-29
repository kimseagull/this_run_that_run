"use client";
import { create } from "zustand";
import {
  API_KINDS,
  apiRequest,
  checkApi,
  emptyLive,
  object,
  parseCatalog,
  parsePorts,
  restoreLive,
  toApiBuild,
  type ApiCatalog,
  type ApiKind,
  type ApiPorts,
  type ApiReport,
  type LiveCurrent,
} from "@/lib/workshop-api";

export type ServerSaved = { id: string; name: string; savedAt: string };
const STORAGE = "idoljeodol-api-workspace-v1";
type Store = {
  catalog: ApiCatalog | null;
  ports: ApiPorts | null;
  status: "loading" | "ready" | "error";
  error: string;
  current: LiveCurrent;
  report: ApiReport | null;
  checking: boolean;
  checkError: string;
  revision: number;
  busy: boolean;
  saved: ServerSaved[];
  storageError: boolean;
  hasLegacy: boolean;
  init: () => Promise<void>;
  patch: (patch: Partial<LiveCurrent>) => void;
  choose: (kind: ApiKind, id?: string) => void;
  checkNow: () => Promise<ApiReport | null>;
  recommend: (
    budget: number,
  ) => Promise<Partial<Record<ApiKind, string>> | null>;
  boot: () => Promise<boolean>;
  install: (id: string) => Promise<boolean>;
  save: (name: string) => Promise<string | null>;
  load: (id: string) => Promise<boolean>;
  forget: (id: string) => void;
  newPc: () => void;
};
let initPromise: Promise<void> | null = null;
let reportController: AbortController | null = null;
let checkSequence = 0;
const message = (error: unknown) =>
  error instanceof Error ? error.message : "서버 요청에 실패했어요.";
function persist() {
  const s = useApiWorkspace.getState();
  try {
    localStorage.setItem(
      STORAGE,
      JSON.stringify({ current: s.current, saved: s.saved }),
    );
  } catch {
    useApiWorkspace.setState({ storageError: true });
  }
}
function update(patch: Partial<LiveCurrent>) {
  useApiWorkspace.setState((s) => ({
    current: { ...s.current, ...patch },
    revision: s.revision + 1,
    report: null,
    checking: true,
    checkError: "",
    error: "",
  }));
  persist();
}
export const useApiWorkspace = create<Store>((set, get) => ({
  catalog: null,
  ports: null,
  status: "loading",
  error: "",
  current: emptyLive(),
  report: null,
  checking: false,
  checkError: "",
  revision: 0,
  busy: false,
  saved: [],
  storageError: false,
  hasLegacy: false,
  init: async () => {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      set({ status: "loading", error: "" });
      try {
        const [rawCatalog, rawPorts] = await Promise.all([
          apiRequest("/api/catalog"),
          apiRequest("/api/ports"),
        ]);
        const catalog = parseCatalog(rawCatalog),
          ports = parsePorts(rawPorts);
        let current = get().current,
          saved = get().saved,
          hasLegacy = false;
        try {
          hasLegacy = !!localStorage.getItem("idoljeodol-workspace-v1");
          const stored = localStorage.getItem(STORAGE);
          if (stored) {
            const data = object(JSON.parse(stored));
            current = restoreLive(data.current, catalog);
            saved = Array.isArray(data.saved)
              ? data.saved
                  .slice(0, 100)
                  .filter(
                    (v): v is ServerSaved =>
                      !!v &&
                      typeof v === "object" &&
                      typeof v.id === "string" &&
                      /^[\w-]{1,100}$/.test(v.id) &&
                      typeof v.name === "string" &&
                      v.name.length <= 60 &&
                      typeof v.savedAt === "string" &&
                      Number.isFinite(Date.parse(v.savedAt)),
                  )
              : [];
          }
        } catch (error) {
          set({
            storageError: true,
            error: `저장된 API 구성을 자동 복원하지 않았어요: ${message(error)}`,
          });
        }
        set({
          catalog,
          ports,
          current,
          saved,
          hasLegacy,
          status: "ready",
          report: null,
          checking: true,
          revision: get().revision + 1,
        });
      } catch (error) {
        set({ status: "error", error: message(error), report: null });
      } finally {
        initPromise = null;
      }
    })();
    return initPromise;
  },
  patch: (patch) => {
    const current = get().current;
    update({
      ...patch,
      ...(patch.parts ||
      patch.video !== undefined ||
      patch.wired !== undefined ||
      patch.existingGb !== undefined
        ? { booted: false }
        : { booted: current.booted }),
    });
  },
  choose: (kind, id) => {
    if (id && !get().catalog?.parts.some((p) => p.id === id && p.kind === kind))
      return;
    const parts = { ...get().current.parts };
    if (id) parts[kind] = id;
    else delete parts[kind];
    update({
      parts,
      wired: false,
      booted: false,
      ...(kind === "gpu" ? { video: null } : {}),
    });
  },
  checkNow: async () => {
    const { ports, current, revision } = get();
    if (!ports) return null;
    reportController?.abort();
    const controller = new AbortController();
    reportController = controller;
    const sequence = ++checkSequence;
    set({ checking: true, checkError: "" });
    try {
      const report = await checkApi(current, ports, controller.signal);
      if (sequence !== checkSequence || revision !== get().revision)
        return null;
      set({
        report,
        checking: false,
        ...(!report.boot && get().current.booted
          ? { current: { ...get().current, booted: false } }
          : {}),
      });
      return report;
    } catch (error) {
      if (sequence === checkSequence && revision === get().revision)
        set({ report: null, checking: false, checkError: message(error) });
      return null;
    }
  },
  recommend: async (budget) => {
    if (get().busy) return null;
    set({ busy: true, error: "" });
    try {
      const data = object(await apiRequest(`/api/recommend?budget=${budget}`)),
        parts = object(data.parts);
      const result: Partial<Record<ApiKind, string>> = {};
      for (const kind of API_KINDS) {
        const id = parts[kind];
        if (
          typeof id !== "string" ||
          !get().catalog?.parts.some((p) => p.kind === kind && p.id === id)
        )
          throw Error("서버 추천에 알 수 없는 부품이 포함됐어요.");
        result[kind] = id;
      }
      return result;
    } catch (error) {
      set({ error: message(error) });
      return null;
    } finally {
      set({ busy: false });
    }
  },
  boot: async () => {
    if (get().busy) return false;
    set({ busy: true, error: "" });
    try {
      const report = await get().checkNow();
      if (!report)
        throw Error(get().checkError || "구성을 다시 검사해 주세요.");
      if (!report.boot)
        throw Error(
          [
            ...report.errors,
            ...report.missing_cables.map((c) => `연결 누락: ${c}`),
            ...(!report.storage.fits_all &&
            report.disk < report.storage.os_gb + report.storage.existing_used_gb
              ? ["OS와 기존 파일 공간이 부족해요."]
              : []),
          ].join(" · ") || "서버 부팅 조건을 확인해 주세요.",
        );
      set({ current: { ...get().current, booted: true } });
      persist();
      return true;
    } catch (error) {
      set({ error: message(error) });
      return false;
    } finally {
      set({ busy: false });
    }
  },
  install: async (id) => {
    const { catalog, current, ports, revision } = get();
    if (get().busy || !ports) return false;
    if (!catalog?.programs.some((p) => p.id === id)) return false;
    const removing = current.programs.includes(id);
    if (!removing && !current.booted) {
      set({ error: "연결 화면에서 서버 검사를 통과한 뒤 가상 부팅해 주세요." });
      return false;
    }
    const programs = removing
      ? current.programs.filter((p) => p !== id)
      : [...current.programs, id];
    const next = { ...current, programs };
    set({ busy: true, error: "" });
    try {
      const report = await checkApi(next, ports);
      if (revision !== get().revision)
        throw Error("구성이 변경됐어요. 다시 설치해 주세요.");
      if (
        !removing &&
        (!report.boot || report.programs.some((p) => !p.installed))
      )
        throw Error(
          !report.boot
            ? "서버 부팅 조건이 변경됐어요. 연결 상태를 다시 확인해 주세요."
            : "서버 검사 결과 저장공간이 부족해요.",
        );
      update({ programs });
      set({ report, checking: false });
      return true;
    } catch (error) {
      set({ error: message(error) });
      return false;
    } finally {
      set({ busy: false });
    }
  },
  save: async (name) => {
    const { current, ports, revision } = get();
    if (!ports || get().busy) return null;
    set({ busy: true, error: "" });
    try {
      const data = object(
        await apiRequest("/api/builds", {
          method: "POST",
          body: JSON.stringify(toApiBuild(current, ports)),
        }),
      );
      if (typeof data.id !== "string" || !/^[\w-]{1,100}$/.test(data.id))
        throw Error("서버 저장 ID를 확인할 수 없어요.");
      const saved = {
        id: data.id,
        name: name.trim().slice(0, 60) || current.name,
        savedAt: new Date().toISOString(),
      };
      set((s) => ({
        saved: [saved, ...s.saved].slice(0, 100),
        ...(revision === s.revision
          ? { current: { ...s.current, name: saved.name } }
          : {}),
      }));
      persist();
      return data.id;
    } catch (error) {
      set({ error: message(error) });
      return null;
    } finally {
      set({ busy: false });
    }
  },
  load: async (id) => {
    const { catalog } = get();
    if (!catalog || get().busy) return false;
    if (!/^[\w-]{1,100}$/.test(id)) {
      set({ error: "올바른 공유 ID를 입력해 주세요." });
      return false;
    }
    set({ busy: true, error: "" });
    try {
      const raw = object(
          await apiRequest(`/api/builds/${encodeURIComponent(id)}`),
        ),
        base = emptyLive(),
        connections = Array.isArray(raw.connections)
          ? raw.connections.map(object)
          : [];
      if (
        !Array.isArray(raw.connections) &&
        Array.isArray(raw.cables) &&
        raw.cables.length
      )
        throw Error(
          "이 공유 구성은 포트별 연결 정보가 없는 이전 형식입니다. 임의 변환하지 않았습니다.",
        );
      const supported = new Set([
        "outlet:ac:psu:ac:ac",
        "psu:atx:board:atx:atx24",
        "psu:eps:board:eps:eps8",
        "psu:pcie1:gpu:pcie1:pcie8",
        "psu:pcie2:gpu:pcie2:pcie8",
        "gpu:hdmi:screen:hdmi:hdmi",
        "gpu:dp:screen:dp:dp",
      ]);
      if (
        connections.some(
          (c) =>
            !supported.has(
              `${c.source}:${c.source_port}:${c.target}:${c.target_port}:${c.cable}`,
            ),
        )
      )
        throw Error(
          "공유 구성에 이 화면에서 지원하지 않는 포트/기기 연결이 있어 불러오기를 중단했어요. 연결을 임의로 삭제하거나 교체하지 않습니다.",
        );
      const video = connections.find(
        (c) =>
          c.source === "gpu" &&
          c.target === "screen" &&
          (c.cable === "hdmi" || c.cable === "dp"),
      );
      const saved = get().saved.find((p) => p.id === id);
      const restored = restoreLive(
        {
          ...base,
          name: saved?.name ?? "서버에서 불러온 컴퓨터",
          parts: raw.parts,
          programs: raw.programs,
          budget: raw.budget ?? null,
          existingGb: raw.existing_used_gb ?? 0,
          wired: ["ac", "atx24", "eps8", "pcie8"].every((c) =>
            connections.some((v) => v.cable === c),
          ),
          video:
            video?.cable === "hdmi"
              ? "HDMI"
              : video?.cable === "dp"
                ? "DP"
                : null,
          output: video?.source_port ?? "hdmi",
          input: video?.target_port ?? "hdmi",
          booted: false,
        },
        catalog,
      );
      update(restored);
      return true;
    } catch (error) {
      set({ error: message(error) });
      return false;
    } finally {
      set({ busy: false });
    }
  },
  forget: (id) => {
    set((s) => ({ saved: s.saved.filter((p) => p.id !== id) }));
    persist();
  },
  newPc: () => update(emptyLive()),
}));
