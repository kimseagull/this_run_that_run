import { afterEach, expect, it, vi } from "vitest";
import catalogJson from "./fixtures/api-catalog.json";
import portsJson from "./fixtures/api-ports.json";
import reportJson from "./fixtures/api-report.json";
import {
  apiRequest,
  emptyLive,
  parseCatalog,
  parsePorts,
  parseReport,
  restoreLive,
  toApiBuild,
} from "../src/lib/workshop-api";
import { apiReportRows } from "../src/lib/api-report-rows";

afterEach(() => vi.unstubAllGlobals());
it("백엔드 카탈로그와 검사 응답의 실제 필드를 사용한다", () => {
  const catalog = parseCatalog(catalogJson),
    report = parseReport(reportJson);
  expect(catalog.parts.filter((p) => p.kind === "cooler")).toHaveLength(1);
  expect(catalog.parts.find((p) => p.id === "c1")?.price).toBe(200000);
  expect(report.watts).toBe(275);
  expect(report.required_watts).toBe(344);
  expect(report.remaining).toBe(332);
  expect(report.storage.os_gb).toBe(40);
  const corrupt = structuredClone(catalogJson);
  corrupt.parts.cpu[0].price = -1;
  expect(() => parseCatalog(corrupt)).toThrow();
  expect(() => parseReport({ ...reportJson, boot: "true" })).toThrow();
});
it("사용자가 기본 배선을 확인하기 전에는 연결을 만들어 보내지 않는다", () => {
  const current = {
    ...emptyLive(),
    parts: { cpu: "c1", board: "b1", gpu: "g2", psu: "p2" },
  };
  const ports = parsePorts(portsJson);
  expect(toApiBuild(current, ports).connections).toEqual([]);
  const body = toApiBuild({ ...current, wired: true }, ports);
  expect(
    body.connections
      .filter((c) => c.target === "gpu")
      .map((c) => c.source_port),
  ).toEqual(["pcie1", "pcie2"]);
  expect(
    body.connections.every(
      (c) => c.source !== "keyboard" && c.source !== "mouse",
    ),
  ).toBe(true);
  expect(
    toApiBuild(
      { ...current, parts: { ...current.parts, psu: "p1" }, wired: true },
      ports,
    ).connections.filter((c) => c.target === "gpu"),
  ).toHaveLength(1);
});
it("포트 불일치를 서버 검사 전에 성공한 연결로 바꾸지 않는다", () => {
  const request = toApiBuild(
    {
      ...emptyLive(),
      parts: { gpu: "g1" },
      video: "HDMI",
      output: "dp",
      input: "hdmi",
    },
    parsePorts(portsJson),
  );
  expect(request.connections).toEqual([
    {
      source: "gpu",
      source_port: "dp",
      target: "screen",
      target_port: "hdmi",
      cable: "hdmi",
    },
  ]);
});
it("이전 ID·포트·프로그램을 임의 변환하지 않고 불일치를 거부한다", () => {
  const catalog = parseCatalog(catalogJson);
  expect(() =>
    restoreLive({ ...emptyLive(), parts: { cpu: "cpu-a" } }, catalog),
  ).toThrow("부품 ID");
  expect(() =>
    restoreLive({ ...emptyLive(), output: "unknown" }, catalog),
  ).toThrow("포트 ID");
  expect(() =>
    restoreLive({ ...emptyLive(), programs: ["android-studio"] }, catalog),
  ).toThrow("프로그램 ID");
  expect(() =>
    restoreLive({ ...emptyLive(), existingGb: -1 }, catalog),
  ).toThrow("용량");
  expect(() =>
    restoreLive({ ...emptyLive(), budget: 100000001 }, catalog),
  ).toThrow("예산");
  expect(
    restoreLive(
      { ...emptyLive(), parts: { cpu: "c1" }, budget: 0, existingGb: 0 },
      catalog,
    ).parts,
  ).toEqual({ cpu: "c1" });
});
it("서버의 공식 자료 미확인은 실제 구성 오류와 구분한다", () => {
  const rows = apiReportRows(parseReport(reportJson));
  expect(rows.filter((r) => r.status === "error")).toEqual([]);
  expect(rows.find((r) => r.id === "official")?.status).toBe("warning");
  const invalid = parseReport({ ...reportJson, missing_cables: ["display"] });
  expect(apiReportRows(invalid).find((r) => r.id === "connections")?.href).toBe(
    "/desk",
  );
});
it("서버 오류와 비JSON 응답에서 예시 결과를 반환하지 않는다", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "서버 API 키 미설정" }), {
          status: 503,
        }),
      )
      .mockResolvedValueOnce(
        new Response("<html>error</html>", { status: 502 }),
      ),
  );
  await expect(apiRequest("/api/genrank?q=computer")).rejects.toThrow(
    "서버 API 키 미설정",
  );
  await expect(apiRequest("/api/catalog")).rejects.toThrow("JSON");
});
