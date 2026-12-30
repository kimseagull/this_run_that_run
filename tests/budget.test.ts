import { describe, expect, it } from "vitest";
import { budgetFromManwon, budgetOf, fitsBudget, projectedBudget, DEMO_PRICES_WON } from "../src/lib/demo-budget";
import { findPart } from "../src/lib/demo-data";
import { emptyWorkshop, exampleParts, parseWorkshop } from "../src/lib/demo-workshop";

describe("예산 입력과 부품 합산", () => {
  it("만원을 원으로 바꾸고 빈 값·음수·소수·범위 초과를 거부한다", () => {
    expect(budgetFromManwon("100")).toBe(1000000);
    expect(budgetFromManwon("1")).toBe(10000);
    expect(budgetFromManwon("10000")).toBe(100000000);
    for (const value of ["", "0", "-10", "1.5", "10001", "Infinity", "abc", "1e2"]) expect(budgetFromManwon(value)).toBeNull();
  });
  it("선택한 7종 합계와 남은 예산을 계산하고 미선택 비용을 포함하지 않는다", () => {
    const workshop = { ...emptyWorkshop(), budgetWon: 1000000, parts: { ...exampleParts } };
    expect(budgetOf(workshop)).toMatchObject({ total: 920000, remaining: 80000, missing: 0, overBudget: false });
    delete workshop.parts.gpu;
    expect(budgetOf(workshop)).toMatchObject({ total: 600000, remaining: 400000, missing: 1 });
  });
  it("교체 시 기존 부품을 중복 합산하지 않고 경계 예산을 허용한다", () => {
    const workshop = { ...emptyWorkshop(), budgetWon: 920000, parts: { ...exampleParts } };
    expect(projectedBudget(workshop, findPart("gpu-a")!).total).toBe(920000);
    expect(fitsBudget(workshop, findPart("gpu-a")!)).toBe(true);
    expect(projectedBudget(workshop, findPart("gpu-b")!).total).toBe(1200000);
    expect(fitsBudget(workshop, findPart("gpu-b")!)).toBe(false);
  });
  it("예산을 낮춘 경우 선택한 부품을 지우지 않고 초과액을 표시한다", () => {
    const workshop = { ...emptyWorkshop(), budgetWon: 500000, parts: { ...exampleParts } };
    expect(budgetOf(workshop)).toMatchObject({ total: 920000, remaining: -420000, overBudget: true });
    expect(workshop.parts.gpu).toBe("gpu-a");
  });
  it("가격 없는 부품을 무료 또는 예산 충족으로 처리하지 않는다", () => {
    const workshop = { ...emptyWorkshop(), budgetWon: 1000000, parts: { ...exampleParts } };
    const missingPrice = { ...DEMO_PRICES_WON }; delete missingPrice["gpu-a"];
    expect(budgetOf(workshop, missingPrice)).toMatchObject({ unknown: 1, remaining: null });
    expect(fitsBudget(workshop, findPart("cpu-a")!, missingPrice)).toBe(false);
  });
  it("예산이 없으면 제한을 적용하지 않는다", () => {
    expect(fitsBudget(emptyWorkshop(), findPart("gpu-b")!)).toBe(true);
  });
  it("예산 필드 없는 이전 저장 자료와 잘못된 예산도 구성을 보존한다", () => {
    const legacy: Record<string, unknown> = { ...emptyWorkshop(), parts: { ...exampleParts } }; delete legacy.budgetWon;
    expect(parseWorkshop(legacy)).toMatchObject({ budgetWon: null, parts: exampleParts });
    expect(parseWorkshop({ ...legacy, budgetWon: -100 })).toMatchObject({ budgetWon: null, parts: exampleParts });
    expect(parseWorkshop({ ...legacy, budgetWon: 1500000 })).toMatchObject({ budgetWon: 1500000 });
  });
});
