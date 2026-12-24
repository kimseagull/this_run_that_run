"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { PART_KINDS } from "@/lib/demo-data";
import { budgetOf, formatWon } from "@/lib/demo-budget";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { Modal } from "@/components/ui/Modal";

function PcPreview() { return <svg viewBox="0 0 380 235" role="img" aria-label="저장한 컴퓨터 구성 미리보기"><rect width="380" height="235" rx="8" fill="#eae6db" /><rect x="129" y="19" width="123" height="202" rx="9" fill="#354038" />{[62, 120, 178].map((cy) => <circle key={cy} cx="190" cy={cy} r="22" fill="#748b74" stroke="#b6c2ac" strokeWidth="2" />)}</svg>; }
export function MyPcView() {
  const { saved, hydrated, load, newPc, rename, duplicate, remove } = useWorkspaceStore();
  const router = useRouter();
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  return <main id="main" className="workspace-page my-pc-page"><h1 className="page-title">내 컴퓨터 보관함</h1><p className="page-description">내가 만든 컴퓨터와 설치 계획을 다시 확인하세요.</p><DemoNotice />{!hydrated ? <p role="status">저장한 구성을 불러오는 중…</p> : <>{!saved.length && <div className="collection-empty"><h2>아직 저장한 컴퓨터가 없어요.</h2><p>작업실에서 컴퓨터를 만들고 종합 결과에서 ‘내 구성 저장’을 눌러 주세요.</p></div>}<div className="saved-pc-grid">{saved.map((pc) => <article key={pc.id} className="saved-pc-card"><PcPreview /><h2>{pc.workshop.name}</h2><p>저장된 부품 {PART_KINDS.filter((kind) => pc.workshop.parts[kind]).length}개 · 설치 계획 {pc.workshop.installed.length}개</p><p className="saved-budget">예산 {pc.workshop.budgetWon === null ? "미설정" : formatWon(pc.workshop.budgetWon)} · 예시 합계 {formatWon(budgetOf(pc.workshop).total)}{budgetOf(pc.workshop).unknown > 0 && " + 미확인 금액"}</p><time dateTime={pc.savedAt}>{new Date(pc.savedAt).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })} 저장</time><button className="compact-primary load-pc" onClick={() => { load(pc.id); router.push("/build"); }} aria-label={`${pc.workshop.name} 불러오기`}>불러오기</button><div className="saved-card-tools"><button onClick={() => { setEditId(pc.id); setName(pc.workshop.name); }} aria-label={`${pc.workshop.name} 이름 변경`}>이름 변경</button><button onClick={() => { duplicate(pc.id); setMessage("구성을 복제했어요."); }} aria-label={`${pc.workshop.name} 복제`}>복제</button><button onClick={() => setDeleteId(pc.id)} aria-label={`${pc.workshop.name} 삭제`}>삭제</button></div></article>)}<button className="new-pc-card" onClick={() => { newPc(); router.push("/build"); }}><span aria-hidden="true">+</span>새 컴퓨터 만들기</button></div></>}<p className="inline-message" role="status">{message}</p><p className="fine-print">이 브라우저에 저장된 구성만 표시합니다. 브라우저 데이터를 삭제하면 기록도 지워집니다. 불러온 구성은 현재 예시 규칙으로 다시 표시됩니다.</p>
    {editId && <Modal title="컴퓨터 이름 변경" onClose={() => setEditId(null)}><form onSubmit={(e) => { e.preventDefault(); rename(editId, name); setEditId(null); setMessage("컴퓨터 이름을 변경했어요."); }}><label className="field-label" htmlFor="rename-pc">새 이름</label><input id="rename-pc" value={name} maxLength={60} required onChange={(e) => setName(e.target.value)} /><button className="compact-primary" type="submit">변경하기</button></form></Modal>}
    {deleteId && <Modal title="저장한 구성을 삭제할까요?" onClose={() => setDeleteId(null)}><p>{saved.find((pc) => pc.id === deleteId)?.workshop.name}을 보관함에서 삭제합니다. 현재 작업 중인 구성은 유지합니다.</p><div className="modal-actions"><button className="soft-button" onClick={() => setDeleteId(null)}>취소</button><button className="danger-button" onClick={() => { remove(deleteId); setDeleteId(null); setMessage("저장한 구성을 삭제했어요."); }}>삭제하기</button></div></Modal>}
  </main>;
}
