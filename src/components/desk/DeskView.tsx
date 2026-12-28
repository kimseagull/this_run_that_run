"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { type VideoCable } from "@/lib/demo-workshop";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { StepNavigation } from "@/components/layout/StepNavigation";
import { CableIcon } from "./CableIcon";
import { DeskIllustration } from "./DeskIllustration";

export function DeskView() {
  const { current, hydrated, connect, boot } = useWorkspaceStore();
  const router = useRouter();
  const [cable, setCable] = useState<VideoCable>("HDMI");
  const [output, setOutput] = useState<VideoCable>("HDMI");
  const [input, setInput] = useState<VideoCable>("HDMI");
  const [message, setMessage] = useState("");
  const [bootErrors, setBootErrors] = useState<string[]>([]);
  const [booting, setBooting] = useState(false);
  const monitorRef = useRef<HTMLDivElement>(null);
  const showMonitor = () => requestAnimationFrame(() => monitorRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" }));
  useEffect(() => {
    if (!booting) return;
    const timer = window.setTimeout(() => router.push("/desktop"), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1500);
    return () => window.clearTimeout(timer);
  }, [booting, router]);
  const connectMonitor = () => {
    setBootErrors([]);
    if (!current.parts.gpu) { setMessage("조립 화면에서 GPU를 먼저 장착해 주세요."); return; }
    if (output === "USB-C") { setMessage("이 예시 GPU에는 USB-C 영상 출력이 없습니다. HDMI 또는 DP를 선택해 주세요."); return; }
    if (cable !== output || input !== output) { setMessage("출력 포트, 케이블, 입력 포트의 규격을 같게 선택해 주세요."); return; }
    connect({ video: output }); setMessage(`${output}로 모니터를 연결했어요.`); showMonitor();
  };
  const connected = current.connections.video === "HDMI" || current.connections.video === "DP";

  return (
    <main id="main" className="workspace-page desk-page">
      <StepNavigation current={1} />
      <h1 className="page-title">모니터 연결하고 부팅하기</h1>
      <DemoNotice />
      <div className="desk-grid">
        <div className="desk-left">
          <div className="desk-canvas" ref={monitorRef}>
            <p className="desk-configuration-name">{current.name} <span>· {connected ? "영상 연결 완료" : "영상 연결 전"}</span></p>
            <DeskIllustration connected={connected} booting={booting} name={current.name} />
            <p className={`connection-feedback ${connected ? "status-ok" : "status-warning"}`} role="status">{booting ? `${current.name} 가상 부팅 중…` : connected ? `${current.connections.video} 영상 연결 완료 · 모니터가 켜졌어요.` : "케이블과 양쪽 포트를 선택한 뒤 모니터를 연결하세요."}</p>
            <div className="port-controls">
              <label>1. 본체 출력<select disabled={booting} value={output} onChange={(event) => setOutput(event.target.value as VideoCable)}><option>HDMI</option><option>DP</option><option>USB-C</option></select></label>
              <span className="selected-cable">2. 케이블 <strong>{cable}</strong></span>
              <label>3. 모니터 입력<select disabled={booting} value={input} onChange={(event) => setInput(event.target.value as VideoCable)}><option>HDMI</option><option>DP</option><option>USB-C</option></select></label>
              <button className="compact-primary" disabled={!hydrated || booting} onClick={connectMonitor}>모니터 연결</button>
            </div>
          </div>
          <div className="cable-tray" aria-label="연결할 영상 케이블">
            {(["HDMI", "DP", "USB-C"] as VideoCable[]).map((item) => <button key={item} disabled={booting} className={cable === item ? "selected" : ""} aria-pressed={cable === item} onClick={() => { setCable(item); setMessage(""); }}><CableIcon type={item} />{item}</button>)}
          </div>
        </div>
        <aside className="panel connection-panel">
          <h2>연결 상태</h2>
          <ul className="connection-list"><li><span className={connected ? "status-ok" : "status-error"}>모니터 · {connected ? `${current.connections.video} 연결됨` : "미연결"}</span>{connected && <button disabled={booting} className="text-link" onClick={() => { connect({ video: null }); setMessage(""); setBootErrors([]); }}>연결 해제</button>}</li></ul>
          <div className={connected ? "connection-tip good" : "connection-tip"}><strong>{connected ? "영상 연결 완료" : "영상 연결 확인 필요"}</strong><p>{connected ? "다음은 가상 부팅이에요. 선택한 부품의 예시 소켓·메모리·전력 조건을 확인합니다." : "본체 출력과 모니터 입력에 맞는 영상 케이블을 선택하세요."}</p></div>
          <p className="inline-message" role="status">{message}</p>
          {bootErrors.length > 0 && <div role="alert" className="boot-errors"><strong>부팅 전에 확인해 주세요.</strong><ul>{bootErrors.map((error) => <li key={error}>{error}</li>)}</ul><Link href="/build" className="text-link">부품 구성 수정하기</Link></div>}
          <button className="button button-primary" disabled={!hydrated || booting} onClick={() => { const errors = boot(); setBootErrors(errors); if (!errors.length) { setBooting(true); showMonitor(); } }}><span aria-hidden="true">⏻</span> {booting ? "가상 부팅 중…" : "가상 부팅"}</button>
          <p className="fine-print">예시 규칙에 따른 화면 전환이며 실제 OS 부팅이 아닙니다.</p>
        </aside>
      </div>
    </main>
  );
}
