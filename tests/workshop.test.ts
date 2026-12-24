import { describe, expect, it } from "vitest";
import { assemblyIssues, bootIssues, emptyWorkshop, exampleParts, installDecision, parseWorkshop, reportOf, restoreData, storageOf, type Workshop } from "../src/lib/demo-workshop";

function ready(): Workshop { return { ...emptyWorkshop(), parts: { ...exampleParts }, connections: { video: "HDMI" }, booted: true }; }

describe("프론트엔드 예시 구성과 설치 계획", () => {
  it("모니터 영상만 연결해 부팅하고 연결 결과를 표시한다", () => {
    const w = ready();
    expect(bootIssues(w)).toEqual([]);
    expect(reportOf(w).find((row) => row.id === "connections")?.status).toBe("ok");
    w.connections.video = null;
    expect(bootIssues(w)).toEqual(["모니터 영상 케이블을 연결해 주세요."]);
    expect(reportOf(w).find((row) => row.id === "connections")?.status).toBe("error");
  });
  it("CPU 소켓과 DDR 불일치를 구별한다", () => {
    const w = ready(); w.parts.board = "board-b";
    expect(assemblyIssues(w)).toEqual(expect.arrayContaining([expect.stringContaining("소켓"), expect.stringContaining("DDR")]));
  });
  it("연결 누락과 부족한 전력으로 부팅할 수 없다", () => {
    const w = ready(); w.parts.psu = "psu-b"; w.parts.gpu = "gpu-b"; w.connections.video = null;
    expect(bootIssues(w)).toEqual(expect.arrayContaining([expect.stringContaining("전력"), expect.stringContaining("모니터")]));
  });
  it("공간이 부족한 프로그램과 부팅 전 설치를 차단한다", () => {
    const w = ready(); w.parts.ssd = "ssd-b";
    expect(installDecision(w, "gta-v")).toContain("부족");
    w.booted = false; expect(installDecision(w, "blender")).toContain("부팅");
  });
  it("중복 설치는 두 번 차감하지 않고 제거 시 해당 용량만 복원한다", () => {
    const w = ready(); const before = storageOf(w).available;
    w.installed = ["android-studio", "android-studio", "blender"];
    expect(storageOf(w).available).toBe(before - 24);
    expect(installDecision(w, "android-studio")).toContain("이미");
    w.installed = ["blender"]; expect(storageOf(w).available).toBe(before - 8);
  });
  it("드라이브를 줄인 뒤 음수 공간을 숨기거나 통과 처리하지 않는다", () => {
    const w = ready(); w.installed = ["gta-v"]; w.parts.ssd = "ssd-b";
    expect(storageOf(w).available).toBe(-72);
    expect(reportOf(w).find((row) => row.id === "storage")?.status).toBe("error");
  });
  it("예시 조건을 충족해도 공식 부품 및 실행 사양을 확정 통과시키지 않는다", () => {
    const w = ready(); w.installed = ["android-studio"];
    expect(reportOf(w).find((row) => row.id === "parts")?.status).toBe("warning");
    expect(reportOf(w).find((row) => row.id === "programs")?.status).toBe("warning");
  });
});

describe("브라우저 저장 자료 복원", () => {
  it("이전 주변기기 연결 필드는 무시하고 기존 구성과 설치 계획은 보존한다", () => {
    const w = ready(); w.installed = ["blender"];
    const legacy = { ...w, connections: { video: "HDMI", keyboard: false, mouse: false, power: false } };
    expect(parseWorkshop(legacy)).toMatchObject({ parts: exampleParts, installed: ["blender"], booted: true });
    expect(parseWorkshop(legacy)?.connections).toEqual({ video: "HDMI" });
  });
  it("정상 구성과 설치 계획을 복원하고 프로그램 중복을 제거한다", () => {
    const w = ready(); w.installed = ["blender", "blender"];
    expect(parseWorkshop(w)?.installed).toEqual(["blender"]);
    expect(parseWorkshop(w)?.booted).toBe(true);
  });
  it("음수·비정상 용량과 종류가 맞지 않는 제품을 거부한다", () => {
    expect(parseWorkshop({ ...ready(), existingGb: -5 })).toBeNull();
    expect(parseWorkshop({ ...ready(), existingGb: Infinity })).toBeNull();
    expect(parseWorkshop({ ...ready(), parts: { cpu: "gpu-a" } })).toBeNull();
  });
  it("구성이 달라진 이전 부팅 결과는 무효화한다", () => {
    const w = ready(); delete w.parts.cpu;
    expect(parseWorkshop(w)?.booted).toBe(false);
    w.connections.video = "USB-C"; expect(parseWorkshop(w)?.booted).toBe(false);
  });
  it("잘못된 저장 자료와 알 수 없는 스키마 버전을 무시한다", () => {
    expect(restoreData(null).saved).toEqual([]);
    const saved = [{ id: "old", schemaVersion: 2, savedAt: new Date().toISOString(), workshop: ready() }];
    expect(restoreData({ current: {}, saved, activeId: "old" })).toEqual({ current: emptyWorkshop(), saved: [], activeId: null });
  });
});
