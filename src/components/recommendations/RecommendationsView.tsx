"use client";

import Link from "next/link";
import { useState } from "react";
import { DEMO_PARTS, PART_LABELS, PURPOSES, RECOMMENDATION_IDS, findPart, type DemoPart } from "@/lib/demo-data";
import { demoPrice, fitsBudget, formatWon, projectedBudget } from "@/lib/demo-budget";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { BudgetEditor } from "@/components/budget/BudgetEditor";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { PartSymbol } from "@/components/ui/PartSymbol";

export function RecommendationsView() {
  const [purpose, setPurpose] = useState<string>("게임");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [withinBudget, setWithinBudget] = useState(true);
  const [selectedId, setSelectedId] = useState("gpu-a");
  const [message, setMessage] = useState("");
  const current = useWorkspaceStore((state) => state.current);
  const choosePart = useWorkspaceStore((state) => state.choosePart);
  const hydrated = useWorkspaceStore((state) => state.hydrated);
  const recommended = RECOMMENDATION_IDS[purpose];
  const recommendedKinds = new Set(recommended.map((id) => findPart(id)?.kind));
  const candidateIds = current.budgetWon === null
    ? recommended
    : [...new Set([...recommended, ...DEMO_PARTS.filter((part) => recommendedKinds.has(part.kind)).map((part) => part.id)])];
  const products = candidateIds.map(findPart).filter((part): part is DemoPart => Boolean(part)).filter((part) =>
    (kind === "all" || part.kind === kind)
    && `${part.name} ${part.summary}`.toLowerCase().includes(query.toLowerCase().trim())
    && (!withinBudget || fitsBudget(current, part))
  );
  const selected = products.find((part) => part.id === selectedId) ?? products[0];
  const projected = selected ? projectedBudget(current, selected) : null;

  return (
    <main id="main" className="workspace-page recommendations-page">
      <h1 className="page-title">AI는 어떤 컴퓨터를 추천했을까?</h1>
      <div className="purpose-tabs" aria-label="사용 용도">
        {PURPOSES.map((item) => <button key={item} className={purpose === item ? "active" : ""} aria-pressed={purpose === item} onClick={() => { setPurpose(item); setSelectedId(RECOMMENDATION_IDS[item][0]); setMessage(""); }}>{item}</button>)}
      </div>
      <BudgetEditor />
      <DemoNotice />
      <div className="recommendation-grid">
        <section className="panel recommendation-list" aria-labelledby="product-list-title">
          <h2 id="product-list-title">추천 제품 목록 <small>예시</small></h2>
          <div className="search-controls">
            <label className="sr-only" htmlFor="product-search">제품 검색</label>
            <input id="product-search" type="search" placeholder="제품명 또는 사양 검색" value={query} onChange={(event) => { setQuery(event.target.value); setMessage(""); }} />
            <label className="sr-only" htmlFor="product-kind">제품 종류</label>
            <select id="product-kind" value={kind} onChange={(event) => { setKind(event.target.value); setMessage(""); }}>
              <option value="all">모든 부품</option><option value="cpu">CPU</option><option value="gpu">GPU</option><option value="ram">RAM</option><option value="ssd">SSD</option>
            </select>
          </div>
          <label className="budget-filter"><input type="checkbox" checked={withinBudget} disabled={current.budgetWon === null || !hydrated} onChange={(event) => { setWithinBudget(event.target.checked); setMessage(""); }} />현재 구성과 합산해 예산 안에서 보기</label>
          <ul className="product-list">
            {products.map((part) => <li key={part.id} className={selected?.id === part.id ? "selected" : ""}>
              <PartSymbol kind={part.kind} />
              <div><h3>{part.name}</h3><p>{part.summary}</p><p className="demo-price">예시 가격 {demoPrice(part.id) === null ? "미확인" : formatWon(demoPrice(part.id)!)}</p></div>
              <button className="soft-button" aria-label={`${part.name} 상세 보기`} aria-pressed={selected?.id === part.id} onClick={() => { setSelectedId(part.id); setMessage(""); }}>상세 보기</button>
            </li>)}
          </ul>
          {!products.length && <div className="empty-state"><p>현재 조건에 맞는 예시 제품이 없어요.</p><p>예산을 높이거나 검색 조건·예산 필터를 바꿔 주세요. 이미 선택한 다른 부품 비용도 합산합니다.</p><Link className="text-link" href="/build">현재 부품 구성 확인하기</Link></div>}
        </section>
        <aside className="panel evidence-panel" aria-labelledby="evidence-title">
          <h2 id="evidence-title">추천 근거</h2>
          {selected ? <>
            <p className="evidence-kicker">GenRank 질문 및 AI 답변</p>
            <div className="evidence-copy"><span className="tag">로컬 예시 · 실제 AI 답변 아님</span><h3>“{purpose}용 컴퓨터의 {PART_LABELS[selected.kind]} 선택 기준은?”</h3><p>{selected.name}의 사양을 살펴보고, 내 구성에 추가하는 흐름을 체험해 보세요.</p><p>{selected.summary}</p></div>
            {projected && <div className="projected-cost"><p>선택한 부품 기준 교체 후 합계</p><strong>{projected.unknown ? "가격 확인 필요" : `${formatWon(projected.total)} · 예시`}</strong>{current.budgetWon !== null && <p className={projected.overBudget ? "status-error" : "status-ok"}>{projected.remaining === null ? "가격이 없는 부품은 예산 충족을 확인할 수 없어요." : `${projected.overBudget ? "예산 초과" : "남은 예산"} ${formatWon(Math.abs(projected.remaining))}`}</p>}<p className="fine-print">같은 종류의 기존 부품은 교체하며 미선택 부품 비용은 제외합니다.</p></div>}
            <div className="source-note"><strong>공식 제품 사양 확인</strong><p>상세 SKU · 공식 사양 링크 미연결</p><p>측정 주 · GenRank 원문 미연결</p></div>
            <div className="evidence-actions"><p className="inline-message" role="status">{message}</p><button className="button button-primary" disabled={!hydrated} onClick={() => { choosePart(selected.kind, selected.id); setMessage(`${selected.name} 추가 완료. 현재 구성에서 확인해 주세요.`); }}>내 컴퓨터에 추가하기</button><Link className="text-link" href="/build">조립 작업실 열기 →</Link></div>
          </> : <p className="empty-state">조건에 맞는 제품을 선택하면 상세 설명이 표시됩니다.</p>}
        </aside>
      </div>
    </main>
  );
}
