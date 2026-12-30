"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { DEMO_PARTS, PART_KINDS, PART_LABELS, findPart, type PartKind } from "@/lib/demo-data";
import { assemblyIssues, exampleParts, powerOf } from "@/lib/demo-workshop";
import { budgetOf, demoPrice, formatWon } from "@/lib/demo-budget";
import { BudgetSummary } from "@/components/budget/BudgetSummary";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { StepNavigation } from "@/components/layout/StepNavigation";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { Modal } from "@/components/ui/Modal";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { PartSymbol } from "@/components/ui/PartSymbol";
import { BuildIllustration } from "./BuildIllustration";
import { ASSEMBLY_ORDER, SLOT_LAYOUT, type AssemblyActivity } from "./assembly-layout";

type Playback = { steps: { kind: PartKind; id: string }[]; index: number; mode: "example" | "replay" };

export function BuildView() {
  const { current, hydrated, choosePart } = useWorkspaceStore();
  const [partsOpen, setPartsOpen] = useState(false);
  const [picker, setPicker] = useState<PartKind | null>(null);
  const [showEvidence, setShowEvidence] = useState(false);
  const [message, setMessage] = useState("");
  const [activity, setActivity] = useState<AssemblyActivity | null>(null);
  const [playback, setPlayback] = useState<Playback | null>(null);
  const workbenchRef = useRef<HTMLElement>(null);
  const issues = assemblyIssues(current);
  const power = powerOf(current);
  const missing = PART_KINDS.filter((kind) => !current.parts[kind]).length;
  const playing = playback !== null;
  const complete = hydrated && missing === 0;
  const cost = budgetOf(current);
  const settled = complete && !playing && activity?.phase !== "moving";

  const showActivity = useCallback((kind: PartKind, id: string, action: "install" | "remove") => {
    const part = findPart(id);
    if (!part) return;
    setActivity((previous) => ({ sequence: (previous?.sequence ?? 0) + 1, kind, id, name: part.name, action, phase: "moving" }));
    setMessage(`${part.name} → ${SLOT_LAYOUT[kind].name} · ${action === "remove" ? "제거" : "장착"}`);
  }, []);

  const focusWorkbench = () => {
    requestAnimationFrame(() => workbenchRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" }));
  };

  useEffect(() => {
    if (!activity || activity.phase !== "moving") return;
    const sequence = activity.sequence;
    const timer = window.setTimeout(() => {
      setActivity((previous) => previous?.sequence === sequence ? { ...previous, phase: "done" } : previous);
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1250);
    return () => window.clearTimeout(timer);
  }, [activity]);

  useEffect(() => {
    if (!playback) return;
    const step = playback.steps[playback.index];
    if (!step) return;
    const timer = window.setTimeout(() => {
      if (playback.mode === "example") choosePart(step.kind, step.id);
      showActivity(step.kind, step.id, "install");
      setPlayback(playback.index + 1 < playback.steps.length ? { ...playback, index: playback.index + 1 } : null);
    }, playback.index === 0 ? 0 : window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 120 : 1550);
    return () => window.clearTimeout(timer);
  }, [playback, choosePart, showActivity]);

  const startPlayback = (mode: Playback["mode"]) => {
    const parts = mode === "example" ? exampleParts : current.parts;
    const steps = ASSEMBLY_ORDER.flatMap((kind) => { const id = parts[kind]; return id ? [{ kind, id }] : []; });
    if (!steps.length) return;
    setPartsOpen(false);
    setPlayback({ steps, index: 0, mode });
    focusWorkbench();
  };

  return (
    <main id="main" className="workspace-page build-page">
      <StepNavigation current={0} />
      <h1 className="page-title">내 컴퓨터 조립하기</h1>
      <DemoNotice />
      <BudgetSummary />
      <div className="build-grid">
        <section className={`panel parts-panel ${partsOpen ? "is-open" : ""}`}><button className="mobile-parts-toggle" aria-expanded={partsOpen} aria-controls="mobile-parts-list" onClick={() => setPartsOpen(!partsOpen)}>{partsOpen ? "부품 목록 접기" : "부품 선택 · 변경"} <span>{7 - missing}/7 장착</span></button>
          <h2>부품 선택</h2>
          <div id="mobile-parts-list" className="part-kind-list">{PART_KINDS.map((kind) => <button key={kind} className={(picker ?? activity?.kind) === kind ? "active" : ""} disabled={!hydrated || playing} onClick={() => setPicker(kind)}><span>{PART_LABELS[kind]}</span><span aria-hidden="true">{current.parts[kind] ? "변경" : "+"}</span></button>)}</div>
          <button className="text-link example-fill" disabled={!hydrated || playing} onClick={() => startPlayback("example")}>예시 구성 채우기</button>
          <p className="fine-print">케이스부터 파워까지 순서대로 장착하는 모습을 보여줘요.</p>
        </section>
        <section ref={workbenchRef} className="assembly-canvas" aria-labelledby="workbench-title">
          <div className={`workbench-heading ${settled ? "is-complete" : ""}`}><span className="workbench-progress">{settled ? "조립 완료" : "조립 작업대"} · {7 - missing}/7 장착</span><h2 id="workbench-title">{current.name}</h2>{complete && <p>구성 합계 {formatWon(cost.total)}{cost.unknown ? " + 미확인 금액" : ""} · 예시 가격</p>}</div>
          <p className="workbench-instruction">점선은 빈 슬롯, 주황색 테두리는 방금 작업한 위치예요.</p>
          <BuildIllustration parts={current.parts} selected={picker} activity={activity} descriptionId="assembly-placement-description" />
          <div className={`assembly-event ${activity?.phase === "moving" ? "is-moving" : ""}`} role="status" aria-live="polite" aria-atomic="true" id="assembly-placement-description">
            {activity ? <><span className="assembly-phase">{activity.phase === "moving" ? activity.action === "remove" ? "부품 제거 중" : "부품 장착 중" : activity.action === "remove" ? "제거 완료" : "장착 완료"}{playing ? " · 순서대로 재생 중" : ""}</span><strong>{activity.name}</strong><p>{PART_LABELS[activity.kind]} → {SLOT_LAYOUT[activity.kind].name}{activity.action === "remove" ? "에서 제거" : "에 장착"}</p></> : complete ? <><span className="assembly-phase">조립 완료 · 7/7 장착</span><strong>내 컴퓨터 조립 완료</strong><p>모니터를 연결하고 가상 부팅을 진행해 보세요.</p></> : <><span className="assembly-phase">{missing === PART_KINDS.length ? "조립 시작" : `${7 - missing}/7 장착`}</span><strong>{missing === PART_KINDS.length ? "첫 부품을 골라 장착해 보세요." : `남은 부품 ${missing}개를 장착해 주세요.`}</strong><p>부품을 선택하면 장착 위치와 완료 문구가 여기에 표시돼요.</p></>}
          </div>
          {settled && <Link className="compact-primary workbench-next" href="/desk">모니터 연결하기 →</Link>}
          <div className="assembly-controls"><button className="soft-button" disabled={!hydrated || missing === PART_KINDS.length || playing} onClick={() => startPlayback("replay")}>조립 과정 다시 보기</button>{playing && <button className="soft-button stop-playback" onClick={() => { setPlayback(null); setMessage("연출을 중지했어요. 지금까지 장착한 부품은 유지합니다."); }}>연출 중지</button>}</div>
        </section>
        <aside className="panel inspection-panel">
          <h2>현재 구성 및 검사</h2>
          <ul className="inspection-list">{PART_KINDS.map((kind) => {
            const part = findPart(current.parts[kind]);
            const moving = activity?.kind === kind && activity.phase === "moving" && activity.action === "install";
            return <li key={kind}><div><button className={part ? "status-ok" : "status-warning"} onClick={() => setPicker(kind)} disabled={!hydrated || playing}>{PART_LABELS[kind]} · {moving ? "장착 중" : part ? "장착 완료" : "선택 필요"}</button>{part && <><small>{part.name}</small><small className="part-price">예시 {demoPrice(part.id) === null ? "가격 미확인" : formatWon(demoPrice(part.id)!)}</small></>}</div>{part && <button className="remove-part" aria-label={`${PART_LABELS[kind]} 제거`} disabled={playing} onClick={() => { choosePart(kind); showActivity(kind, part.id, "remove"); focusWorkbench(); }}>×</button>}</li>;
          })}</ul>
          <div className="inspection-summary"><strong>{missing ? `선택이 필요한 부품 ${missing}개` : issues.length || !power.enough ? "예시 규칙 확인 필요" : "예시 구성 장착 완료"}</strong><button className="text-link" onClick={() => setShowEvidence(true)}>검사 근거 확인하기</button></div>
          <p className="fine-print">장착 상태와 실제 호환성 판정은 다릅니다. 공식 사양은 확인이 필요해요.</p>
        </aside>
      </div>
      <div className="page-actions"><p className="inline-message" role="status">{message}</p>{!settled && <ButtonLink href="/desk" arrow>모니터 연결하기</ButtonLink>}</div>
      {picker && <Modal title={`${PART_LABELS[picker]} 선택`} onClose={() => setPicker(null)}><p className="muted">장착을 누르면 작업대에서 해당 위치와 장착 연출을 보여줘요. 모두 체험용 예시 부품입니다.</p><div className="picker-options">{DEMO_PARTS.filter((part) => part.kind === picker).map((part) => <div className="picker-option" key={part.id}><PartSymbol kind={part.kind} /><div><h3>{part.name}</h3><p>{part.summary}</p><p className="part-price">예시 가격 {demoPrice(part.id) === null ? "미확인" : formatWon(demoPrice(part.id)!)}</p></div><button className="compact-primary" onClick={() => { choosePart(part.kind, part.id); showActivity(part.kind, part.id, "install"); setPicker(null); setPartsOpen(false); focusWorkbench(); }} aria-label={`${part.name} 장착`}>장착</button></div>)}</div></Modal>}
      {showEvidence && <Modal title="구성 검사 근거 · 예시" onClose={() => setShowEvidence(false)}>{issues.length ? <ul className="reason-list">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul> : <p>CPU 소켓과 DDR 규격의 예시 조건을 충족합니다.</p>}<p>예시 소비 전력 {power.needed}W / 파워 {power.supplied}W {power.enough ? "· 예시 조건 충족" : "· 전력 부족"}</p><p className="fine-print">장착 연출은 슬롯 위치를 설명하기 위한 도식입니다. 실제 조립 순서·설치 방법·호환성을 보장하지 않습니다.</p></Modal>}
    </main>
  );
}
