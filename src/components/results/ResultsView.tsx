"use client";

import Link from "next/link";
import { useState } from "react";
import { reportOf, type ReportRow } from "@/lib/demo-workshop";
import { downloadReport } from "@/lib/export-report";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { Modal } from "@/components/ui/Modal";
import { StepNavigation } from "@/components/layout/StepNavigation";
import { summarizeResults } from "@/lib/result-summary";
import { ConfigurationIdentity } from "@/components/ui/ConfigurationIdentity";

export function ResultsView() {
  const { current, hydrated, save } = useWorkspaceStore();
  const [evidence, setEvidence] = useState<ReportRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(false);
  const rows = reportOf(current);
  const summary = summarizeResults(rows);
  return <main id="main" className="workspace-page results-page"><StepNavigation current={3} /><h1 className="page-title">내 컴퓨터 종합 결과</h1><DemoNotice />
    <ConfigurationIdentity featured />
    <div className={`result-banner ${summary.errors.length ? "has-errors" : ""}`}><strong>{summary.next ? `다음 할 일: ${summary.nextLabel}` : "현재 예시 검사 조건을 충족했어요"}</strong>
      <ul className="result-followups">{summary.errors.map((row) => <li key={row.id}><Link href={row.href}>{row.id === "connections" ? "영상 연결 1개 미완료" : `${row.title}: ${row.label}`} →</Link></li>)}
        {summary.official.length > 0 && <li>공식 사양 확인: {summary.official.map((row, index) => <span key={row.id}>{index > 0 && " · "}<Link href={row.href}>{row.title}</Link></span>)}</li>}
        {summary.other.map((row) => <li key={row.id}><Link href={row.href}>{row.title}: {row.label}</Link></li>)}
      </ul>{summary.next && <Link className="compact-primary" href={summary.next.href}>{summary.next.action}하기 →</Link>}<span>예시 검사 결과입니다. 항목별 근거를 확인한 뒤 구매를 결정해 주세요.</span></div>
    <section className="report-rows" aria-label="종합 검사 결과">{summary.ordered.map((row) => <article key={row.id} className={`report-row report-${row.status}`}><h2><span className="status-dot" aria-hidden="true" />{row.title}</h2><p>{row.label}</p><button className="soft-button" onClick={() => setEvidence(row)}>근거 보기</button>{row.status !== "ok" && <Link href={row.href} className="row-action">{row.action}</Link>}</article>)}</section>
    <div className="result-actions"><button className="soft-button" disabled={!hydrated} onClick={() => { setName(current.name); setSaving(true); }}>내 구성 저장</button><button className="soft-button" disabled={exporting || !hydrated} onClick={async () => { setExporting(true); try { await downloadReport(current); setMessage("구성 기록 PNG를 다운로드했어요."); } catch { setMessage("이미지를 저장하지 못했어요. 다시 시도해 주세요."); } finally { setExporting(false); } }}>{exporting ? "이미지 만드는 중…" : "이미지로 저장"}</button><Link href="/build" className="button button-primary">구성 수정하기 →</Link></div><p className="inline-message" role="status">{message}</p><Link href="/my-pc" className="text-link">내 컴퓨터 보관함 열기 →</Link>
    {evidence && <Modal title={`${evidence.title} · 검사 근거`} onClose={() => setEvidence(null)}><span className="tag">로컬 예시 규칙 · 공식 출처 미연결</span><p className="evidence-reason">{evidence.reason}</p><Link className="compact-primary" href={evidence.href}>{evidence.action}</Link></Modal>}
    {saving && <Modal title="내 구성 저장" onClose={() => setSaving(false)}><form onSubmit={(e) => { e.preventDefault(); const ok = save(name); setMessage(ok ? "이 브라우저에 구성을 저장했어요. 내 컴퓨터에서 다시 불러올 수 있습니다." : "브라우저 저장에 실패했어요. 저장소 설정과 남은 용량을 확인해 주세요."); setSaving(false); }}><label className="field-label" htmlFor="configuration-name">컴퓨터 이름</label><input id="configuration-name" maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} /><p className="fine-print">부품, 연결 상태, 프로그램 설치 계획을 함께 저장합니다. 계정이나 다른 기기로 동기화되지는 않습니다.</p><button type="submit" className="compact-primary">저장하기</button></form></Modal>}
  </main>;
}
