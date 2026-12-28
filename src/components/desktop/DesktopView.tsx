"use client";

import Link from "next/link";
import { useState } from "react";
import { DEMO_PROGRAMS, PART_KINDS, PART_LABELS, findPart } from "@/lib/demo-data";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { Modal } from "@/components/ui/Modal";
import { StepNavigation } from "@/components/layout/StepNavigation";
import { WorkshopIcon } from "@/components/ui/WorkshopIcon";
import { ConfigurationIdentity } from "@/components/ui/ConfigurationIdentity";
import { StoragePanel } from "./StoragePanel";

export function DesktopView() {
  const { current, hydrated, install, uninstall } = useWorkspaceStore();
  const [query, setQuery] = useState("");
  const [windowMode, setWindowMode] = useState<"open" | "hidden" | "maximized">("open");
  const [view, setView] = useState<"programs" | "storage" | "specs">("programs");
  const [message, setMessage] = useState("");
  const [programId, setProgramId] = useState<string | null>(null);
  const selected = DEMO_PROGRAMS.find((p) => p.id === programId);
  const programs = DEMO_PROGRAMS.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));
  const open = (nextView: typeof view) => { setView(nextView); setWindowMode("open"); };
  return <main id="main" className="workspace-page desktop-page"><StepNavigation current={2} /><div className="desktop-intro"><h1 className="page-title">내 컴퓨터 데스크톱</h1><DemoNotice /></div>{hydrated && !current.booted && <p className="preboot-banner">아직 가상 부팅하지 않았어요. 설치를 시작하려면 <Link href="/desk">기기 연결 및 가상 부팅</Link>을 완료해 주세요.</p>}
    <ConfigurationIdentity onInspect={() => open("specs")} /><section className="virtual-desktop" aria-label="이돌저돌 가상 PC"><div className="desktop-wallpaper" aria-hidden="true" /><div className="desktop-shortcuts"><button onClick={() => open("programs")}><span className="desktop-icon" aria-hidden="true"><WorkshopIcon name="programs" /></span>프로그램</button><button onClick={() => open("storage")}><span className="desktop-icon" aria-hidden="true"><WorkshopIcon name="storage" /></span>저장공간</button><button onClick={() => open("specs")}><span className="desktop-icon" aria-hidden="true"><WorkshopIcon name="specs" /></span>내 사양</button><Link href="/results"><span className="desktop-icon" aria-hidden="true"><WorkshopIcon name="results" /></span>검증 결과</Link>{DEMO_PROGRAMS.filter((p) => current.installed.includes(p.id)).map((p) => <button key={p.id} onClick={() => setProgramId(p.id)}><span className="desktop-icon installed-icon" style={{ color: p.color }} aria-hidden="true"><WorkshopIcon name={p.id === "android-studio" ? "code" : p.id === "gta-v" ? "game" : "creative"} /></span>{p.name}</button>)}</div>
      {windowMode !== "hidden" && <div className={`desktop-window ${windowMode === "maximized" ? "maximized" : ""}`}><header className="window-header"><h2>{view === "programs" ? "프로그램 설치 센터" : view === "storage" ? "저장공간 관리" : "내 컴퓨터 사양"}</h2><div className="window-controls"><button onClick={() => setWindowMode("hidden")} aria-label="창 최소화">−</button><button onClick={() => setWindowMode(windowMode === "maximized" ? "open" : "maximized")} aria-label={windowMode === "maximized" ? "창 크기 복원" : "창 최대화"}>□</button><button onClick={() => setWindowMode("hidden")} aria-label="설치 창 닫기">×</button></div></header><div className={`window-body ${view !== "programs" ? "single-view" : ""}`}>
        {view === "programs" ? <><section className="program-browser" aria-label="프로그램 목록"><label className="sr-only" htmlFor="program-search">게임 또는 프로그램 검색</label><input id="program-search" type="search" placeholder="게임 또는 프로그램 검색" value={query} onChange={(e) => setQuery(e.target.value)} /><div className="program-list">{programs.map((p) => { const installed = current.installed.includes(p.id); return <article key={p.id} className="program-card"><button className="program-icon" aria-label={`${p.name} 예시 요구 사양 보기`} style={{ backgroundColor: p.color }} onClick={() => setProgramId(p.id)}><WorkshopIcon name={p.id === "android-studio" ? "code" : p.id === "gta-v" ? "game" : "creative"} /></button><div><h3><button className="program-title-button" onClick={() => setProgramId(p.id)}>{p.name}</button></h3><p>계획 {p.spaceGb}GB · RAM {p.ramGb}GB · 예시</p></div><button disabled={!hydrated || (!installed && !current.booted)} className={installed ? "soft-button" : "compact-primary"} aria-label={`${p.name} ${installed ? "가상 제거" : "가상 설치"}`} onClick={() => { if (installed) { uninstall(p.id); setMessage(`${p.name} 가상 제거 완료. ${p.spaceGb}GB를 반환했어요.`); } else { const error = install(p.id); setMessage(error ?? `${p.name} 가상 설치 완료. 실제 다운로드는 하지 않습니다.`); } }}>{installed ? "제거" : "설치"}</button></article>; })}{!programs.length && <p className="empty-state">검색 결과가 없어요.</p>}</div><p className="inline-message" role="status">{message}</p><p className="fine-print">표시된 프로그램명만 참고했으며, 모든 용량·요구 조건은 체험용 가정입니다. 실제 프로그램을 다운로드하거나 실행하지 않습니다.</p></section><StoragePanel /></> : view === "storage" ? <StoragePanel /> : <section className="specs-view"><h2>{current.name}</h2><dl>{PART_KINDS.map((kind) => <div key={kind}><dt>{PART_LABELS[kind]}</dt><dd>{findPart(current.parts[kind])?.name ?? "선택 안 함"}</dd></div>)}</dl><p className="fine-print">실제 내 PC를 읽은 결과가 아닌, 이 작업실에서 선택한 예시 구성입니다.</p><Link href="/build" className="text-link">구성 수정하기 →</Link></section>}
      </div></div>}
      <footer className="desktop-taskbar"><strong>이돌저돌</strong><span>{current.name} · 가상 PC</span></footer>
    </section><div className="page-actions"><p className="fine-print">창을 닫아도 프로그램 바로가기를 눌러 다시 열 수 있어요.</p><Link href="/results" className="button button-primary">종합 결과 확인하기 →</Link></div>
    {selected && <Modal title={`${selected.name} · 예시 요구 사양`} onClose={() => setProgramId(null)}><span className="tag">버전·플랫폼·공식 근거 미연결</span><p>계획 용량 {selected.spaceGb}GB / RAM {selected.ramGb}GB / VRAM {selected.vramGb}GB</p><p className={(findPart(current.parts.ram)?.ramGb ?? 0) >= selected.ramGb ? "status-ok" : "status-error"}>선택한 RAM: {findPart(current.parts.ram)?.ramGb ?? 0}GB · {(findPart(current.parts.ram)?.ramGb ?? 0) >= selected.ramGb ? "예시 조건 충족" : "예시 조건 미달"}</p><p className={(findPart(current.parts.gpu)?.vramGb ?? 0) >= selected.vramGb ? "status-ok" : "status-error"}>선택한 VRAM: {findPart(current.parts.gpu)?.vramGb ?? 0}GB · {(findPart(current.parts.gpu)?.vramGb ?? 0) >= selected.vramGb ? "예시 조건 충족" : "예시 조건 미달"}</p><p className="fine-print">CPU·GPU·OS·버전별 공식 요구 사양은 미확인입니다. 실제 실행 가능 여부를 보장하지 않습니다. RAM·VRAM은 프로그램별로 비교하며 설치한 프로그램 전체를 합산하지 않습니다.</p></Modal>}
  </main>;
}
