import { beforeEach, expect, it, vi } from "vitest";
import catalogJson from "./fixtures/api-catalog.json";
import portsJson from "./fixtures/api-ports.json";
import reportJson from "./fixtures/api-report.json";
import {
  emptyLive,
  parseCatalog,
  parsePorts,
  parseReport,
} from "../src/lib/workshop-api";
vi.mock("../src/lib/workshop-api", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../src/lib/workshop-api")>();
  return { ...actual, checkApi: vi.fn(), apiRequest: vi.fn() };
});
import { apiRequest, checkApi } from "../src/lib/workshop-api";
import { useApiWorkspace } from "../src/stores/api-workspace";
const checkMock = vi.mocked(checkApi);
beforeEach(() => {
  vi.stubGlobal("localStorage", {
    getItem: () => null,
    setItem: () => undefined,
  });
  checkMock.mockReset();
  useApiWorkspace.setState({
    catalog: parseCatalog(catalogJson),
    ports: parsePorts(portsJson),
    current: emptyLive(),
    revision: 0,
    report: null,
    checkError: "",
    checking: false,
    busy: false,
  });
});
it("늦게 온 과거 검사 결과가 새 부품 선택을 덮지 않는다", async () => {
  let resolveOld!: (value: ReturnType<typeof parseReport>) => void;
  checkMock.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveOld = resolve;
      }),
  );
  const pending = useApiWorkspace.getState().checkNow();
  useApiWorkspace.getState().choose("cpu", "c2");
  checkMock.mockResolvedValueOnce(
    parseReport({ ...reportJson, price: 1230000 }),
  );
  await useApiWorkspace.getState().checkNow();
  resolveOld(parseReport(reportJson));
  await pending;
  expect(useApiWorkspace.getState().current.parts.cpu).toBe("c2");
  expect(useApiWorkspace.getState().report?.price).toBe(1230000);
});
it("검사 요청 실패 시 성공 결과를 유지하거나 로컬 결과로 대신하지 않는다", async () => {
  useApiWorkspace.setState({ report: parseReport(reportJson) });
  useApiWorkspace.getState().patch({ existingGb: 900 });
  checkMock.mockRejectedValueOnce(new Error("서버 연결 실패"));
  await useApiWorkspace.getState().checkNow();
  expect(useApiWorkspace.getState().report).toBeNull();
  expect(useApiWorkspace.getState().checkError).toContain("서버 연결 실패");
});

it("서버 공유 구성의 ID가 맞지 않으면 현재 구성을 보존하고 불러오기를 중단한다", async () => {
  useApiWorkspace.getState().choose("cpu", "c1");
  vi.mocked(apiRequest).mockResolvedValueOnce({
    parts: { cpu: "old-cpu" },
    programs: [],
    connections: [],
    existing_used_gb: 0,
  });
  expect(await useApiWorkspace.getState().load("shared-token")).toBe(false);
  expect(useApiWorkspace.getState().current.parts.cpu).toBe("c1");
  expect(useApiWorkspace.getState().error).toContain("부품 ID");
});
it("표현할 수 없는 연결과 이전 케이블 형식을 조용히 삭제하지 않는다", async () => {
  vi.mocked(apiRequest).mockResolvedValueOnce({
    parts: {},
    programs: [],
    cables: ["power", "display"],
  });
  expect(await useApiWorkspace.getState().load("legacy-token")).toBe(false);
  expect(useApiWorkspace.getState().error).toContain("이전 형식");
  vi.mocked(apiRequest).mockResolvedValueOnce({
    parts: {},
    programs: [],
    connections: [
      {
        source: "board",
        source_port: "usb1",
        target: "keys",
        target_port: "usb",
        cable: "usb-a",
      },
    ],
  });
  expect(await useApiWorkspace.getState().load("unsupported-token")).toBe(
    false,
  );
  expect(useApiWorkspace.getState().error).toContain("지원하지 않는");
});
