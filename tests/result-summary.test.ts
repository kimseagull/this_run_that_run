import { expect, it } from "vitest";
import { emptyWorkshop, exampleParts, reportOf } from "../src/lib/demo-workshop";
import { summarizeResults } from "../src/lib/result-summary";
it("현재 원인과 첫 수정 행동을 결과에서 계산한다", () => {
  const workshop = { ...emptyWorkshop(), parts: { ...exampleParts } };
  const summary = summarizeResults(reportOf(workshop));
  expect(summary.text).toContain("영상 연결 1개 미완료");
  expect(summary.text).toContain("공식 사양 1개 확인 필요");
  expect(summary.next?.href).toBe("/desk");
  expect(summary.nextLabel).toBe("모니터 영상 연결");
  expect(summary.text).toContain("프로그램 요구 사양: 설치 계획 없음");
  expect(summary.text).toContain("AI 추천 정보: 실제 데이터 미연결");
  expect(summary.text).not.toContain("추가 확인");
  expect(summary.ordered[0].id).toBe("connections");
  workshop.connections.video = "HDMI";
  const connected = summarizeResults(reportOf(workshop));
  expect(connected.text).not.toContain("영상 연결");
  expect(connected.next).toBeNull();
  expect(connected.nextLabel).toBe("");
  expect(connected.official).toHaveLength(1);
});

it("공식 사양 항목과 실제 수정 항목을 구분한다", () => {
  const workshop = { ...emptyWorkshop(), parts: { ...exampleParts }, installed: ["blender"] };
  const summary = summarizeResults(reportOf(workshop));
  expect(summary.official.map((row) => row.id)).toEqual(["parts", "programs"]);
  expect(summary.text).toContain("공식 사양 2개 확인 필요: 부품 호환성, 프로그램 요구 사양");
  workshop.connections.video = "DP";
  expect(summarizeResults(reportOf(workshop)).next).toBeNull();
  workshop.parts.ssd = "ssd-b";
  workshop.existingGb = 120;
  workshop.installed = ["gta-v"];
  const insufficient = summarizeResults(reportOf(workshop));
  expect(insufficient.errors.some((row) => row.id === "storage")).toBe(true);
  expect(insufficient.text).toContain("저장공간: 용량 부족");
  expect(insufficient.next?.id).toBe("storage");
  expect(new Set(insufficient.ordered.map((row) => row.id)).size).toBe(6);
});
