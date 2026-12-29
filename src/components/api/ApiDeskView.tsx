"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useApiWorkspace } from "@/stores/api-workspace";
import { checkApi, type LiveCurrent } from "@/lib/workshop-api";
import { ApiFrame } from "./ApiCommon";
import { DeskIllustration } from "@/components/desk/DeskIllustration";
import { CableIcon } from "@/components/desk/CableIcon";
export function ApiDeskView() {
  const { current, ports, patch, report, busy, boot } = useApiWorkspace();
  const router = useRouter();
  const [cable, setCable] = useState<NonNullable<LiveCurrent["video"]>>("HDMI"),
    [output, setOutput] = useState("hdmi"),
    [input, setInput] = useState("hdmi"),
    [working, setWorking] = useState(false),
    [booting, setBooting] = useState(false),
    [message, setMessage] = useState("");
  const monitor = useRef<HTMLDivElement>(null),
    revision = useApiWorkspace((s) => s.revision);
  useEffect(() => {
    if (!booting) return;
    const timer = setTimeout(
      () => router.push("/desktop"),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1500,
    );
    return () => clearTimeout(timer);
  }, [booting, router]);
  const show = () =>
    requestAnimationFrame(() =>
      monitor.current?.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      }),
    );
  const connected =
    !!current.video &&
    !!report &&
    !report.missing_cables.includes("display") &&
    !report.cable_validation.issues.length;
  async function connect() {
    if (!ports) return;
    setWorking(true);
    setMessage("");
    try {
      const next = { ...current, video: cable, output, input };
      const r = await checkApi(next, ports);
      if (revision !== useApiWorkspace.getState().revision)
        throw Error("구성이 바뀌었어요. 다시 연결해 주세요.");
      if (
        r.missing_cables.includes("display") ||
        r.cable_validation.issues.length
      )
        throw Error(
          r.cable_validation.issues.map((i) => i.message).join(" · ") ||
            "서버 검사에서 영상 연결을 확인하지 못했어요.",
        );
      patch({ video: cable, output, input });
      setMessage(`${cable} 영상 연결을 서버에서 확인했어요.`);
      show();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "연결 검사 실패");
    } finally {
      setWorking(false);
    }
  }
  const disabled = busy || working || booting;
  return (
    <ApiFrame title="모니터 연결하고 부팅하기" step={1} kind="desk">
      <div className="desk-grid">
        <div className="desk-left">
          <div className="desk-canvas" ref={monitor}>
            <p className="desk-configuration-name">{current.name}</p>
            <DeskIllustration
              connected={connected}
              booting={booting}
              name={current.name}
            />
            <p className="connection-feedback" role="status">
              {booting
                ? `${current.name} 가상 부팅 중…`
                : connected
                  ? "서버 검사: 영상 연결 완료"
                  : "포트와 케이블을 선택해 서버에 연결을 확인하세요."}
            </p>
            <div className="port-controls">
              <label>
                1. 본체 출력
                <select
                  disabled={disabled}
                  value={output}
                  onChange={(e) => setOutput(e.target.value)}
                >
                  <option value="hdmi">HDMI</option>
                  <option value="dp">DP</option>
                  <option value="usbc">USB-C</option>
                </select>
              </label>
              <span className="selected-cable">
                2. 케이블<strong>{cable}</strong>
              </span>
              <label>
                3. 모니터 입력
                <select
                  disabled={disabled}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                >
                  <option value="hdmi">HDMI</option>
                  <option value="dp">DP</option>
                  <option value="usbc">USB-C</option>
                </select>
              </label>
              <button
                className="compact-primary"
                disabled={disabled}
                onClick={() => void connect()}
              >
                {working ? "서버 확인 중…" : "모니터 연결"}
              </button>
            </div>
          </div>
          <div className="cable-tray">
            {(["HDMI", "DP", "USB-C"] as const).map((c) => (
              <button
                key={c}
                disabled={disabled}
                className={cable === c ? "selected" : ""}
                aria-pressed={cable === c}
                onClick={() => setCable(c)}
              >
                <CableIcon type={c} />
                {c}
              </button>
            ))}
          </div>
        </div>
        <aside className="panel connection-panel">
          <h2>서버 연결 검사</h2>
          <ul className="connection-list">
            <li>
              <span className={connected ? "status-ok" : "status-warning"}>
                모니터 · {connected ? `${current.video} 연결됨` : "미연결"}
              </span>
              {current.video && (
                <button
                  disabled={disabled}
                  className="text-link"
                  onClick={() => patch({ video: null })}
                >
                  연결 해제
                </button>
              )}
            </li>
          </ul>
          {!current.wired && (
            <div className="connection-tip">
              <strong>기본 배선 확인 필요</strong>
              <p>
                조립 화면에서 ‘가상 조립의 기본 배선 완료’ 가정을 확인해 주세요.
              </p>
              <Link className="text-link" href="/build">
                조립 화면으로
              </Link>
            </div>
          )}
          <p role="status" className="api-error">
            {message}
          </p>
          {report && report.missing_cables.length > 0 && (
            <details className="fine-print">
              <summary>누락된 연결 {report.missing_cables.length}개</summary>
              <ul>
                {report.missing_cables.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </details>
          )}
          <button
            className="button button-primary"
            disabled={disabled}
            onClick={async () => {
              if (await boot()) {
                setBooting(true);
                show();
              }
            }}
          >
            {booting ? "가상 부팅 중…" : "가상 부팅"}
          </button>
          <p className="fine-print">
            서버가 부품·포트·전력·OS 공간 조건을 검사합니다. 실제 OS 부팅은 하지
            않습니다.
          </p>
        </aside>
      </div>
    </ApiFrame>
  );
}
