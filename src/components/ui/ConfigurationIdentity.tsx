"use client";
import { PART_KINDS, PART_LABELS, findPart } from "@/lib/demo-data";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { BuildIllustration } from "@/components/build/BuildIllustration";
import { BudgetSummary } from "@/components/budget/BudgetSummary";

export function ConfigurationIdentity({ featured = false }: { featured?: boolean }) {
  const current = useWorkspaceStore((state) => state.current);
  const kinds = PART_KINDS.filter((kind) => current.parts[kind]);
  const description = kinds.map((kind) => `${PART_LABELS[kind]} ${findPart(current.parts[kind])?.name ?? "미확인"}`).join(" · ");
  return <section className={`configuration-identity ${featured ? "configuration-featured" : ""}`} aria-label="현재 컴퓨터 구성">
    {featured ? <div className="configuration-preview"><BuildIllustration parts={current.parts} activity={null} /></div> : <span className="identity-mark" aria-hidden="true">PC</span>}
    <div className="identity-content"><span className="configuration-caption">{kinds.length === 7 ? "내가 만든 컴퓨터" : "조립 중인 컴퓨터"} · {kinds.length}/7 장착</span><h2>{current.name}</h2>
      {featured ? <><BudgetSummary /><details className="configuration-parts"><summary>선택한 부품 {kinds.length}개 보기</summary>{kinds.length ? <dl>{kinds.map((kind) => <div key={kind}><dt>{PART_LABELS[kind]}</dt><dd>{findPart(current.parts[kind])?.name}</dd></div>)}</dl> : <p>조립 화면에서 첫 부품을 선택해 주세요.</p>}</details></> : <p>{description || "조립 화면에서 첫 부품을 선택해 주세요."}</p>}
    </div>
  </section>;
}
