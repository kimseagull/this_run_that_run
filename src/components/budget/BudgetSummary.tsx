"use client";

import { budgetOf } from "@/lib/demo-budget";
import { useWorkspaceStore } from "@/stores/workspace-store";

const compactWon = (value: number) => `${(value / 10000).toLocaleString("ko-KR", { maximumFractionDigits: 2 })}만`;
export function BudgetSummary() {
  const current = useWorkspaceStore((state) => state.current);
  const cost = budgetOf(current);
  return (
    <section className={`budget-summary ${cost.overBudget ? "budget-exceeded" : ""}`} aria-label="현재 구성 예산" aria-live="polite">
      <dl>
        <div><dt>예산</dt><dd>{current.budgetWon === null ? "미설정" : compactWon(current.budgetWon)}</dd></div>
        <div><dt>구성 · 예시</dt><dd>{compactWon(cost.total)}{cost.unknown > 0 && " + 미확인 금액"}</dd></div>
        <div><dt>{cost.overBudget ? "예산 초과" : "남음"}</dt><dd className={cost.overBudget ? "status-error" : ""}>{cost.remaining === null ? current.budgetWon === null ? "예산을 입력해 주세요" : "가격 확인 필요" : compactWon(Math.abs(cost.remaining))}</dd></div>
      </dl>
      <details className="budget-assumptions"><summary>예시 가격 · 계산 범위</summary><p>예시 가격 기준입니다. {cost.missing > 0 ? `미선택 부품 ${cost.missing}개의 비용은 포함하지 않았어요. ` : ""}주변기기·프로그램·배송비는 제외합니다.</p></details>
    </section>
  );
}
