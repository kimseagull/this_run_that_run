"use client";

import { useState } from "react";
import { budgetFromManwon } from "@/lib/demo-budget";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { BudgetSummary } from "./BudgetSummary";

export function BudgetEditor() {
  const budget = useWorkspaceStore((state) => state.current.budgetWon);
  const setBudget = useWorkspaceStore((state) => state.setBudget);
  const hydrated = useWorkspaceStore((state) => state.hydrated);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);
  if (budget !== null && !editing) return <section className="budget-collapsed" aria-label="예산 요약"><BudgetSummary /><button className="text-link" onClick={() => setEditing(true)}>예산 변경</button></section>;
  return (
    <section className="budget-editor" aria-labelledby="budget-heading">
      <div className="budget-editor-heading"><h2 id="budget-heading">컴퓨터 예산을 알려주세요.</h2><p>본체 부품 7종 기준 · 만원 단위</p></div>
      <form onSubmit={(event) => {
        event.preventDefault();
        const amount = budgetFromManwon(String(new FormData(event.currentTarget).get("budget")));
        if (amount === null) { setMessage("1~10,000만원 사이의 정수를 입력해 주세요."); return; }
        setBudget(amount); setEditing(false); setMessage(`${amount / 10000}만원 예산을 적용했어요.`);
      }}>
        <label htmlFor="pc-budget">내 예산</label>
        <div className="budget-input-wrap"><input key={`${hydrated}:${budget}`} id="pc-budget" name="budget" type="number" inputMode="numeric" min="1" max="10000" step="1" required placeholder="예: 100" disabled={!hydrated} defaultValue={budget === null ? "" : budget / 10000} aria-describedby="budget-input-help" /><span>만원</span></div>
        <button className="compact-primary" type="submit" disabled={!hydrated}>예산 적용</button>
        <button className="text-link" type="button" disabled={!hydrated || budget === null} onClick={() => { setBudget(null); setMessage("예산 제한을 해제했어요."); }}>제한 해제</button>
      </form>
      <div className="budget-presets" aria-label="예산 빠른 선택">{[50, 100, 150, 200].map((amount) => <button type="button" key={amount} disabled={!hydrated} aria-pressed={budget === amount * 10000} onClick={() => { setBudget(amount * 10000); setEditing(false); setMessage(`${amount}만원 예산을 적용했어요.`); }}>{amount}만원</button>)}</div>
      <p id="budget-input-help" className="fine-print">상품 금액은 동작 확인용 예시입니다. 실제 판매 가격을 반영하지 않습니다.</p>
      <p className="budget-feedback" role="status">{message}</p>
      <BudgetSummary />
    </section>
  );
}
