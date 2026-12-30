// Existing backend/app/schemas.py and routers are the contract. These types adapt
// that response for the browser; they do not define new server endpoints.
export const API_KINDS = [
  "cpu",
  "board",
  "gpu",
  "ram",
  "ssd",
  "psu",
  "case",
  "cooler",
] as const;
export type ApiKind = (typeof API_KINDS)[number];
export const API_LABELS: Record<ApiKind, string> = {
  cpu: "CPU",
  board: "메인보드",
  gpu: "GPU",
  ram: "RAM",
  ssd: "SSD",
  psu: "파워",
  case: "케이스",
  cooler: "CPU 쿨러",
};
export type ApiPart = {
  id: string;
  name: string;
  price: number;
  kind: ApiKind;
  specs: Record<string, unknown>;
};
export type ApiProgram = {
  id: string;
  name: string;
  disk: number;
  ram: number;
  vram: number;
  cpu: number;
  gpu: number;
};
export type ApiCatalog = { parts: ApiPart[]; programs: ApiProgram[] };
type Port = { connector: string; direction: string; protocol: string };
export type ApiPorts = {
  parts: Record<string, Record<string, Port>>;
  peripherals: Record<string, Record<string, Port>>;
};
export type ApiConnection = {
  source: string;
  source_port: string;
  target: string;
  target_port: string;
  cable: string;
};
export type ApiBuild = {
  parts: Partial<Record<ApiKind, string>>;
  cables: string[];
  connections: ApiConnection[];
  peripherals: Record<string, string>;
  programs: string[];
  existing_used_gb: number;
  budget?: number;
};
export type LiveCurrent = {
  name: string;
  parts: Partial<Record<ApiKind, string>>;
  budget: number | null;
  wired: boolean;
  video: "HDMI" | "DP" | "USB-C" | null;
  output: string;
  input: string;
  programs: string[];
  existingGb: number;
  booted: boolean;
};
export type ApiIssue = {
  code: string;
  target: string;
  message: string;
  level: string;
};
export type ApiReport = {
  status: string;
  boot: boolean;
  hardware_compatible: boolean;
  hardware_issues: ApiIssue[];
  errors: string[];
  missing_cables: string[];
  watts: number;
  required_watts: number;
  price: number;
  ram: number;
  vram: number;
  disk: number;
  used: number;
  remaining: number;
  data_notice: string;
  programs: {
    id: string;
    name: string;
    installed: boolean;
    minimum_met: boolean;
    recommended_met: boolean | null;
    runnable: boolean;
    shortages: string[];
    reason_codes: string[];
    minimum_checks: Record<
      string,
      { actual: number; required: number; passed: boolean }
    >;
  }[];
  storage: { os_gb: number; existing_used_gb: number; fits_all: boolean };
  power: { status: string; psu_watts: number | null };
  budget: { within_budget: boolean | null; remaining: number | null };
  cable_validation: { issues: ApiIssue[]; note: string };
};
export const emptyLive = (): LiveCurrent => ({
  name: "나의 컴퓨터",
  parts: {},
  budget: null,
  wired: false,
  video: null,
  output: "hdmi",
  input: "hdmi",
  programs: [],
  existingGb: 40,
  booted: false,
});
export const API_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");
export const money = (value: number) => `${value.toLocaleString("ko-KR")}원`;
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("서버 응답 형식이 올바르지 않아요.");
  return value as Record<string, unknown>;
}
const str = (v: unknown) => {
  if (typeof v !== "string") throw Error("서버 문자열 형식 오류");
  return v;
};
const num = (v: unknown) => {
  if (typeof v !== "number" || !Number.isFinite(v))
    throw Error("서버 숫자 형식 오류");
  return v;
};
const bool = (v: unknown) => {
  if (typeof v !== "boolean") throw Error("서버 상태 형식 오류");
  return v;
};
const list = (v: unknown) => {
  if (!Array.isArray(v)) throw Error("서버 목록 형식 오류");
  return v as unknown[];
};
const strings = (v: unknown) => list(v).map(str);
function issues(v: unknown): ApiIssue[] {
  return list(v).map((item) => {
    const x = object(item);
    return {
      code: str(x.code),
      target: str(x.target),
      message: str(x.message),
      level: typeof x.level === "string" ? x.level : "error",
    };
  });
}
export class ApiError extends Error {
  constructor(
    message: string,
    public status = 0,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
export async function apiRequest(
  path: string,
  options: RequestInit = {},
): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const abort = () => controller.abort();
  options.signal?.addEventListener("abort", abort, { once: true });
  if (options.signal?.aborted) controller.abort();
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
      signal: controller.signal,
    });
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new ApiError(
        "서버가 JSON 응답을 반환하지 않았어요.",
        response.status,
      );
    }
    if (!response.ok) {
      const detail = object(body).detail;
      const message =
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
            ? detail
                .map((x) => String(object(x).msg ?? "입력 오류"))
                .join(" · ")
            : "요청을 처리하지 못했어요.";
      throw new ApiError(message, response.status);
    }
    return body;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted)
      throw new ApiError("요청을 취소했거나 서버 응답 시간이 초과됐어요.");
    throw new ApiError(
      "백엔드에 연결하지 못했어요. 8000번 서버와 API 주소·CORS 설정을 확인해 주세요.",
    );
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener("abort", abort);
  }
}
export function parseCatalog(value: unknown): ApiCatalog {
  const data = object(value),
    parts = object(data.parts),
    programs = object(data.programs);
  return {
    parts: API_KINDS.flatMap((kind) =>
      list(parts[kind]).map((item) => {
        const p = object(item);
        const price = num(p.price);
        if (price < 0) throw Error("서버 가격이 올바르지 않아요.");
        return { id: str(p.id), name: str(p.name), price, kind, specs: p };
      }),
    ),
    programs: Object.entries(programs).map(([id, v]) => {
      const p = object(v);
      return {
        id,
        name: str(p.name),
        disk: num(p.disk),
        ram: num(p.ram),
        vram: num(p.vram),
        cpu: num(p.cpu),
        gpu: num(p.gpu),
      };
    }),
  };
}
export function parsePorts(value: unknown): ApiPorts {
  const data = object(value);
  const group = (input: unknown) =>
    Object.fromEntries(
      Object.entries(object(input)).map(([id, ports]) => [
        id,
        Object.fromEntries(
          Object.entries(object(ports)).map(([key, p]) => {
            const x = object(p);
            return [
              key,
              {
                connector: str(x.connector),
                direction: str(x.direction),
                protocol: str(x.protocol),
              },
            ];
          }),
        ),
      ]),
    );
  return { parts: group(data.parts), peripherals: group(data.peripherals) };
}
export function parseReport(value: unknown): ApiReport {
  const r = object(value),
    s = object(r.storage),
    p = object(r.power),
    b = object(r.budget),
    c = object(r.cable_validation);
  return {
    status: str(r.status),
    boot: bool(r.boot),
    hardware_compatible: bool(r.hardware_compatible),
    hardware_issues: issues(r.hardware_issues),
    errors: strings(r.errors),
    missing_cables: strings(r.missing_cables),
    watts: num(r.watts),
    required_watts: num(r.required_watts),
    price: num(r.price),
    ram: num(r.ram),
    vram: num(r.vram),
    disk: num(r.disk),
    used: num(r.used),
    remaining: num(r.remaining),
    data_notice: str(r.data_notice),
    storage: {
      os_gb: num(s.os_gb),
      existing_used_gb: num(s.existing_used_gb),
      fits_all: bool(s.fits_all),
    },
    power: {
      status: str(p.status),
      psu_watts: p.psu_watts === null ? null : num(p.psu_watts),
    },
    budget: {
      within_budget: b.within_budget === null ? null : bool(b.within_budget),
      remaining: b.remaining === null ? null : num(b.remaining),
    },
    cable_validation: { issues: issues(c.issues), note: str(c.note) },
    programs: list(r.programs).map((v) => {
      const x = object(v);
      return {
        id: str(x.id),
        name: str(x.name),
        installed: bool(x.installed),
        minimum_met: bool(x.minimum_met),
        recommended_met:
          x.recommended_met === null ? null : bool(x.recommended_met),
        runnable: bool(x.runnable),
        shortages: strings(x.shortages),
        reason_codes: strings(x.reason_codes),
        minimum_checks: Object.fromEntries(
          Object.entries(object(x.minimum_checks)).map(([k, v]) => {
            const m = object(v);
            return [
              k,
              {
                actual: num(m.actual),
                required: num(m.required),
                passed: bool(m.passed),
              },
            ];
          }),
        ),
      };
    }),
  };
}
export function toApiBuild(current: LiveCurrent, ports: ApiPorts): ApiBuild {
  const connections: ApiConnection[] = [];
  const add = (
    source: string,
    source_port: string,
    target: string,
    target_port: string,
    cable: string,
  ) => connections.push({ source, source_port, target, target_port, cable });
  if (current.wired) {
    if (current.parts.psu) add("outlet", "ac", "psu", "ac", "ac");
    if (current.parts.psu && current.parts.board) {
      add("psu", "atx", "board", "atx", "atx24");
      const cpuPower = Object.entries(ports.parts[current.parts.board] ?? {}).filter(
        ([, p]) => p.connector === "EPS8" && p.direction === "in",
      );
      const psuCpuPower = Object.entries(ports.parts[current.parts.psu] ?? {}).filter(
        ([, p]) => p.connector === "EPS8" && p.direction === "out",
      );
      cpuPower.forEach(([target], i) => {
        if (psuCpuPower[i]) add("psu", psuCpuPower[i][0], "board", target, "eps8");
      });
    }
    const gpu = ports.parts[current.parts.gpu ?? ""] ?? {},
      psu = ports.parts[current.parts.psu ?? ""] ?? {};
    const gpuPower = Object.entries(gpu).filter(
      ([, p]) => p.connector === "PCIE8" && p.direction === "in",
    );
    const psuPower = Object.entries(psu).filter(
      ([, p]) => p.connector === "PCIE8" && p.direction === "out",
    );
    gpuPower.forEach(([target], i) => {
      if (psuPower[i]) add("psu", psuPower[i][0], "gpu", target, "pcie8");
    });
  }
  if (current.video)
    add(
      "gpu",
      current.output,
      "screen",
      current.input,
      current.video === "USB-C" ? "usb-c-data" : current.video.toLowerCase(),
    );
  return {
    parts: { ...current.parts },
    cables: [],
    connections,
    peripherals: { screen: "monitor" },
    programs: [...current.programs],
    existing_used_gb: current.existingGb,
    ...(current.budget === null ? {} : { budget: current.budget }),
  };
}
export async function checkApi(
  current: LiveCurrent,
  ports: ApiPorts,
  signal?: AbortSignal,
) {
  return parseReport(
    await apiRequest("/api/check", {
      method: "POST",
      body: JSON.stringify(toApiBuild(current, ports)),
      signal,
    }),
  );
}
export function isReferencePart(part: ApiPart): boolean {
  return part.specs.catalog_type === "reference";
}
// Keep legacy parts in the full catalog for saved builds, but do not offer them for new selection.
export function selectableParts(catalog: ApiCatalog | null | undefined, kind: ApiKind): ApiPart[] {
  return catalog?.parts.filter((p) => p.kind === kind && isReferencePart(p)) ?? [];
}
export function partSource(part: ApiPart): string | null {
  if (!isReferencePart(part) || typeof part.specs.source_url !== "string") return null;
  try {
    const url = new URL(part.specs.source_url);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}
export function matchReferenceParts(parts: ApiPart[], names: string[]): ApiPart[] {
  const normalize = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
  const entities = new Set(names.map(normalize));
  return parts.filter((p) => isReferencePart(p) && entities.has(normalize(p.name)));
}
export const priceLabel = (part: ApiPart) => isReferencePart(part) ? "계획용 가정 가격" : "이전 예시 가격";
export function partSummary(part: ApiPart) {
  const p = part.specs;
  return (
    [
      p.socket,
      p.memory,
      typeof p.gb === "number" ? `${p.gb}GB` : null,
      typeof p.vram === "number" ? `VRAM ${p.vram}GB` : null,
      part.kind === "cooler" && isReferencePart(part)
        ? typeof p.height_mm === "number" ? `높이 ${p.height_mm}mm` : null
        : typeof p.capacity === "number"
        ? `${p.capacity}W`
        : typeof p.watts === "number"
          ? `${p.watts}W${isReferencePart(part) && !(Array.isArray(p.verified_fields) && p.verified_fields.includes("watts")) ? " (추정)" : ""}`
          : null,
      p.form,
      typeof p.mm === "number" ? `${p.mm}mm` : null,
      Array.isArray(p.sockets) ? p.sockets.join(" / ") : null,
    ]
      .filter(Boolean)
      .join(" · ") || "서버 카탈로그 예시 사양"
  );
}
export function restoreLive(value: unknown, catalog: ApiCatalog): LiveCurrent {
  const x = object(value),
    parts = object(x.parts),
    result = emptyLive();
  result.name =
    typeof x.name === "string"
      ? x.name.trim().slice(0, 60) || result.name
      : result.name;
  for (const kind of API_KINDS) {
    const id = parts[kind];
    if (id === undefined) continue;
    if (
      typeof id !== "string" ||
      !catalog.parts.some((p) => p.kind === kind && p.id === id)
    )
      throw Error(
        `부품 ID ${String(id)}가 서버 카탈로그의 ${API_LABELS[kind]}와 맞지 않아 복원을 중단했어요. 자동 대체하지 않습니다.`,
      );
    result.parts[kind] = id;
  }
  if (Object.keys(parts).some((k) => !API_KINDS.includes(k as ApiKind)))
    throw Error(
      "저장 구성에 화면이 지원하지 않는 부품 종류가 있어 복원을 중단했어요.",
    );
  if (
    x.budget !== undefined &&
    x.budget !== null &&
    (typeof x.budget !== "number" ||
      !Number.isSafeInteger(x.budget) ||
      x.budget < 0 ||
      x.budget > 100000000)
  )
    throw Error(
      "저장 구성의 예산 값이 서버 범위와 맞지 않아 복원을 중단했어요.",
    );
  if (
    x.existingGb !== undefined &&
    (typeof x.existingGb !== "number" ||
      !Number.isSafeInteger(x.existingGb) ||
      x.existingGb < 0 ||
      x.existingGb > 1000000)
  )
    throw Error("저장 구성의 기존 파일 용량이 서버 범위와 맞지 않습니다.");
  if (x.wired === true && !API_KINDS.every((k) => result.parts[k]))
    throw Error(
      "기본 배선 완료 가정이 있지만 필수 부품이 빠진 저장 형식입니다. 임의로 보완하지 않습니다.",
    );
  result.budget =
    typeof x.budget === "number" &&
    Number.isSafeInteger(x.budget) &&
    x.budget >= 0 &&
    x.budget <= 100000000
      ? x.budget
      : null;
  result.wired = x.wired === true && API_KINDS.every((k) => result.parts[k]);
  if (
    x.video !== undefined &&
    x.video !== null &&
    !["HDMI", "DP", "USB-C"].includes(String(x.video))
  )
    throw Error("저장 구성의 영상 케이블 형식을 지원하지 않습니다.");
  if (
    (x.output !== undefined &&
      !["hdmi", "dp", "usbc"].includes(String(x.output))) ||
    (x.input !== undefined && !["hdmi", "dp", "usbc"].includes(String(x.input)))
  )
    throw Error(
      "저장 구성의 포트 ID가 화면과 맞지 않아 자동 변환하지 않습니다.",
    );
  if (
    Array.isArray(x.programs) &&
    x.programs.some(
      (id) =>
        typeof id !== "string" || !catalog.programs.some((p) => p.id === id),
    )
  )
    throw Error(
      "저장 구성의 프로그램 ID가 서버 카탈로그와 맞지 않아 복원을 중단했어요.",
    );
  result.video = ["HDMI", "DP", "USB-C"].includes(String(x.video))
    ? (x.video as LiveCurrent["video"])
    : null;
  result.output =
    typeof x.output === "string" && ["hdmi", "dp", "usbc"].includes(x.output)
      ? x.output
      : "hdmi";
  result.input =
    typeof x.input === "string" && ["hdmi", "dp", "usbc"].includes(x.input)
      ? x.input
      : "hdmi";
  result.programs = Array.isArray(x.programs)
    ? [
        ...new Set(
          x.programs.filter(
            (id): id is string =>
              typeof id === "string" &&
              catalog.programs.some((p) => p.id === id),
          ),
        ),
      ]
    : [];
  result.existingGb =
    typeof x.existingGb === "number" &&
    Number.isSafeInteger(x.existingGb) &&
    x.existingGb >= 0 &&
    x.existingGb <= 1000000
      ? x.existingGb
      : 40;
  // Boot is revalidated by the live backend before installations after reload.
  result.booted =
    x.booted === true &&
    API_KINDS.every((k) => result.parts[k]) &&
    result.wired &&
    result.video !== null;
  return result;
}
