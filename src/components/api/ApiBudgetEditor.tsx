"use client";

import { useState } from "react";
import { useApiWorkspace } from "@/stores/api-workspace";
import { ApiBudget } from "./ApiCommon";

export function ApiBudgetEditor() {
  const budget = useApiWorkspace((state) => state.current.budget);
  const patch = useApiWorkspace((state) => state.patch);
  const busy = useApiWorkspace((state) => state.busy);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  function apply(amount: number) {
    patch({ budget: amount * 10000 });
    setDraft(null);
    setEditing(false);
    setMessage(`${amount.toLocaleString("ko-KR")}만원 예산을 적용했어요.`);
  }

  if (budget !== null && !editing) {
    return (
      <section className="budget-collapsed" aria-label="예산 요약">
        <ApiBudget />
        <button
          className="text-link"
          onClick={() => {
            setDraft(null);
            setEditing(true);
            setMessage("");
          }}
        >
          예산 변경
        </button>
      </section>
    );
  }

  return (
    <section className="budget-editor" aria-labelledby="api-budget-heading">
      <div className="budget-editor-heading">
        <h2 id="api-budget-heading">컴퓨터 예산을 알려주세요.</h2>
        <p>쿨러 포함 본체 8종 기준 · 만원 단위</p>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const value =
            draft ?? (budget === null ? "" : String(budget / 10000));
          if (
            !/^\d+$/.test(value.trim()) ||
            Number(value) < 1 ||
            Number(value) > 10000
          ) {
            setMessage("1~10,000만원 사이의 정수를 입력해 주세요.");
            return;
          }
          apply(Number(value));
        }}
      >
        <label htmlFor="api-pc-budget">내 예산</label>
        <div className="budget-input-wrap">
          <input
            id="api-pc-budget"
            name="budget"
            type="number"
            inputMode="numeric"
            min="1"
            max="10000"
            step="1"
            required
            placeholder="예: 100"
            disabled={busy}
            value={draft ?? (budget === null ? "" : budget / 10000)}
            onChange={(event) => setDraft(event.target.value)}
            aria-describedby="api-budget-input-help"
          />
          <span>만원</span>
        </div>
        <button className="compact-primary" type="submit" disabled={busy}>
          예산 적용
        </button>
        <button
          className="text-link"
          type="button"
          disabled={busy || budget === null}
          onClick={() => {
            patch({ budget: null });
            setDraft("");
            setMessage("예산 제한을 해제했어요.");
          }}
        >
          제한 해제
        </button>
      </form>
      <div className="budget-presets" aria-label="예산 빠른 선택">
        {[50, 100, 150, 200].map((amount) => (
          <button
            type="button"
            key={amount}
            disabled={busy}
            aria-pressed={budget === amount * 10000}
            onClick={() => apply(amount)}
          >
            {amount}만원
          </button>
        ))}
      </div>
      <p id="api-budget-input-help" className="fine-print">
        서버 계획용 가정 가격 기준입니다. 실제 판매 가격을 반영하지 않습니다.
      </p>
      <p className="budget-feedback" role="status">
        {message}
      </p>
      <ApiBudget />
    </section>
  );
}
