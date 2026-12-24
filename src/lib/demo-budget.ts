import { PART_KINDS, type DemoPart } from "./demo-data";
import type { Workshop } from "./demo-workshop";

// UI 동작 확인용 임의 금액입니다. 판매 가격이나 실제 시세가 아닙니다.
export const DEMO_PRICES_WON: Readonly<Record<string, number>> = {
  "cpu-a": 180000, "cpu-b": 310000,
  "board-a": 140000, "board-b": 110000,
  "gpu-a": 320000, "gpu-b": 600000,
  "ram-a": 90000, "ram-b": 50000,
  "ssd-a": 60000, "ssd-b": 30000,
  "psu-a": 70000, "psu-b": 40000,
  "case-a": 60000,
};
export const MAX_BUDGET_WON = 100000000;
export function isBudget(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 10000 && value <= MAX_BUDGET_WON && value % 10000 === 0;
}
export function budgetFromManwon(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const won = Number(value.trim()) * 10000;
  return isBudget(won) ? won : null;
}
export const formatWon = (value: number) => `${value.toLocaleString("ko-KR")}원`;
export function demoPrice(id: string, prices: Readonly<Record<string, number>> = DEMO_PRICES_WON): number | null {
  const price = Object.hasOwn(prices, id) ? prices[id] : undefined;
  return typeof price === "number" && Number.isSafeInteger(price) && price > 0 ? price : null;
}
export function budgetOf(workshop: Workshop, prices: Readonly<Record<string, number>> = DEMO_PRICES_WON) {
  let total = 0;
  let unknown = 0;
  let selected = 0;
  for (const kind of PART_KINDS) {
    const id = workshop.parts[kind];
    if (!id) continue;
    selected++;
    const price = demoPrice(id, prices);
    if (price === null) unknown++; else total += price;
  }
  const remaining = workshop.budgetWon !== null && unknown === 0 ? workshop.budgetWon - total : null;
  return { total, unknown, selected, missing: PART_KINDS.length - selected, remaining, overBudget: remaining !== null && remaining < 0 };
}
export function projectedBudget(workshop: Workshop, candidate: DemoPart, prices: Readonly<Record<string, number>> = DEMO_PRICES_WON) {
  return budgetOf({ ...workshop, parts: { ...workshop.parts, [candidate.kind]: candidate.id } }, prices);
}
export function fitsBudget(workshop: Workshop, candidate: DemoPart, prices: Readonly<Record<string, number>> = DEMO_PRICES_WON) {
  if (workshop.budgetWon === null) return true;
  const projected = projectedBudget(workshop, candidate, prices);
  return projected.unknown === 0 && projected.remaining !== null && projected.remaining >= 0;
}
