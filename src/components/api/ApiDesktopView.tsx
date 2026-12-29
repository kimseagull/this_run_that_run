"use client";
import Link from "next/link";
import { useState } from "react";
import { useApiWorkspace } from "@/stores/api-workspace";
import { API_KINDS, API_LABELS, partSummary } from "@/lib/workshop-api";
import { ApiFrame } from "./ApiCommon";
import { WorkshopIcon } from "@/components/ui/WorkshopIcon";
import { Modal } from "@/components/ui/Modal";

function ApiStorage() {
  const { report, current, patch, busy } = useApiWorkspace();
  const total = report ? Math.max(report.disk, report.used, 1) : 1;
  return (
    <section className="storage-panel">
      <h2>서버 저장공간 계산</h2>
      {report ? (
        <>
          <p
            className={`storage-value ${report.remaining < 0 ? "status-error" : ""}`}
          >
            {report.remaining} GB
          </p>
          <p className="muted">설치 계획 적용 후 잔여 공간</p>
          <div
            className="storage-meter"
            role="img"
            aria-label={`전체 ${report.disk}GB, 요청 용량 ${report.used}GB, 잔여 ${report.remaining}GB`}
          >
            <span
              className="existing"
              style={{
                width: `${((report.storage.os_gb + report.storage.existing_used_gb) / total) * 100}%`,
              }}
            />
            <span
              className="installed"
              style={{
                width: `${(Math.max(0, report.used - report.storage.os_gb - report.storage.existing_used_gb) / total) * 100}%`,
              }}
            />
          </div>
          <ul className="storage-legend">
            <li>
              OS 예약 <strong>{report.storage.os_gb}GB</strong>
            </li>
            <li>
              기존 파일 <strong>{report.storage.existing_used_gb}GB</strong>
            </li>
            <li>
              프로그램 요청 포함 전체 <strong>{report.used}GB</strong>
            </li>
            <li>
              SSD 전체 <strong>{report.disk}GB</strong>
            </li>
          </ul>
          {report.remaining < 0 && (
            <p className="status-error">
              저장공간 {Math.abs(report.remaining)}GB 부족
            </p>
          )}
        </>
      ) : (
        <p role="status">서버 계산 결과를 기다리는 중…</p>
      )}
      <label className="existing-input">
        기존 파일 (GB, OS 공간 별도)
        <input
          type="number"
          min="0"
          max="1000000"
          step="1"
          disabled={busy}
          value={current.existingGb}
          onChange={(e) => {
            const n = e.target.valueAsNumber;
            if (Number.isInteger(n) && n >= 0 && n <= 1000000)
              patch({ existingGb: n });
          }}
        />
      </label>
      <p className="fine-print">
        서버 예시 용량과 십진 GB 기준입니다. 실제 설치 중 임시 공간은
        미확인입니다.
      </p>
    </section>
  );
}
export function ApiDesktopView() {
  const { current, catalog, report, busy, install } = useApiWorkspace();
  const [view, setView] = useState<"programs" | "storage" | "specs">(
      "programs",
    ),
    [mode, setMode] = useState<"open" | "hidden" | "maximized">("open"),
    [query, setQuery] = useState(""),
    [message, setMessage] = useState(""),
    [selected, setSelected] = useState<string | null>(null);
  const open = (next: typeof view) => {
    setView(next);
    setMode("open");
  };
  const p = catalog?.programs.find((p) => p.id === selected),
    result = report?.programs.find((p) => p.id === selected);
  return (
    <ApiFrame title="내 컴퓨터 데스크톱" step={2} kind="desktop">
      <div className="configuration-strip">
        <button
          onClick={() => open("specs")}
          aria-label={`${current.name} · 내 사양 보기`}
        >
          <strong>{current.name}</strong>
          <span className="configuration-caption">
            {API_KINDS.filter((k) => current.parts[k]).length}/8 장착
          </span>
          <span className="text-link">내 사양 보기</span>
        </button>
      </div>
      {!current.booted && (
        <p className="preboot-banner">
          서버 부팅 검사와 가상 부팅을 먼저 진행해 주세요.{" "}
          <Link href="/desk">연결 화면 열기</Link>
        </p>
      )}
      <section className="virtual-desktop" aria-label="백엔드와 연결된 가상 PC">
        <div className="desktop-wallpaper" aria-hidden="true" />
        <div className="desktop-shortcuts">
          {(["programs", "storage", "specs"] as const).map((v) => (
            <button key={v} onClick={() => open(v)}>
              <span className="desktop-icon">
                <WorkshopIcon name={v} />
              </span>
              {v === "programs"
                ? "프로그램"
                : v === "storage"
                  ? "저장공간"
                  : "내 사양"}
            </button>
          ))}
          <Link href="/results">
            <span className="desktop-icon">
              <WorkshopIcon name="results" />
            </span>
            검증 결과
          </Link>
        </div>
        {mode !== "hidden" && (
          <div
            className={`desktop-window ${mode === "maximized" ? "maximized" : ""}`}
          >
            <header className="window-header">
              <h2>
                {view === "programs"
                  ? "프로그램 설치 센터"
                  : view === "storage"
                    ? "저장공간 관리"
                    : "내 컴퓨터 사양"}
              </h2>
              <div className="window-controls">
                <button
                  aria-label="창 최소화"
                  onClick={() => setMode("hidden")}
                >
                  −
                </button>
                <button
                  aria-label={
                    mode === "maximized" ? "창 크기 복원" : "창 최대화"
                  }
                  onClick={() =>
                    setMode(mode === "maximized" ? "open" : "maximized")
                  }
                >
                  □
                </button>
                <button
                  aria-label="설치 창 닫기"
                  onClick={() => setMode("hidden")}
                >
                  ×
                </button>
              </div>
            </header>
            <div
              className={`window-body ${view !== "programs" ? "single-view" : ""}`}
            >
              {view === "programs" ? (
                <>
                  <section className="program-browser">
                    <label className="sr-only" htmlFor="program-search">
                      게임 또는 프로그램 검색
                    </label>
                    <input
                      id="program-search"
                      type="search"
                      placeholder="게임 또는 프로그램 검색"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                    <div className="program-list">
                      {catalog?.programs
                        .filter((p) =>
                          p.name.toLowerCase().includes(query.toLowerCase()),
                        )
                        .map((p) => {
                          const installed = current.programs.includes(p.id);
                          return (
                            <article className="program-card" key={p.id}>
                              <button
                                className="program-icon"
                                style={{
                                  background:
                                    p.id === "game" ? "#505b4d" : "#849e7f",
                                }}
                                aria-label={`${p.name} 요구 사양 보기`}
                                onClick={() => setSelected(p.id)}
                              >
                                <WorkshopIcon
                                  name={p.id === "game" ? "game" : "creative"}
                                />
                              </button>
                              <div>
                                <h3>{p.name}</h3>
                                <p>
                                  서버 예시 · {p.disk}GB · RAM {p.ram}GB
                                </p>
                              </div>
                              <button
                                disabled={
                                  busy || (!installed && !current.booted)
                                }
                                className={
                                  installed ? "soft-button" : "compact-primary"
                                }
                                aria-label={`${p.name} ${installed ? "가상 제거" : "가상 설치"}`}
                                onClick={async () => {
                                  setMessage("");
                                  if (await install(p.id))
                                    setMessage(
                                      `${p.name} ${installed ? "제거" : "서버 설치 계획 반영"} 완료`,
                                    );
                                }}
                              >
                                {installed ? "제거" : "설치"}
                              </button>
                            </article>
                          );
                        })}
                    </div>
                    <p className="inline-message" role="status">
                      {message}
                    </p>
                    <p className="fine-print">
                      서버의 가상 프로그램입니다. 설치 계획을 API로 검사하며
                      실제 다운로드·실행은 하지 않습니다.
                    </p>
                  </section>
                  <ApiStorage />
                </>
              ) : view === "storage" ? (
                <ApiStorage />
              ) : (
                <section className="specs-view">
                  <h2>{current.name}</h2>
                  <dl>
                    {API_KINDS.map((k) => {
                      const part = catalog?.parts.find(
                        (p) => p.kind === k && p.id === current.parts[k],
                      );
                      return (
                        <div key={k}>
                          <dt>{API_LABELS[k]}</dt>
                          <dd>
                            {part
                              ? `${part.name} · ${partSummary(part)}`
                              : "미선택"}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                  <Link className="text-link" href="/build">
                    구성 수정하기 →
                  </Link>
                </section>
              )}
            </div>
          </div>
        )}
        <footer className="desktop-taskbar">
          <strong>이돌저돌</strong>
          <span>{current.name} · 서버 연결 가상 PC</span>
        </footer>
      </section>
      <div className="page-actions">
        <p className="fine-print">
          창을 닫아도 프로그램 바로가기로 다시 열 수 있어요.
        </p>
        <Link className="button button-primary" href="/results">
          종합 결과 확인하기 →
        </Link>
      </div>
      {p && (
        <Modal
          title={`${p.name} · 서버 예시 사양`}
          onClose={() => setSelected(null)}
        >
          <p>
            설치 공간 {p.disk}GB · RAM {p.ram}GB · VRAM {p.vram}GB
          </p>
          <p>
            예시 CPU/GPU 점수 기준 {p.cpu} / {p.gpu}. 실제 제조사 성능 점수가
            아닙니다.
          </p>
          {result && (
            <>
              <p>
                최소 사양: {result.minimum_met ? "서버 조건 충족" : "미달"} ·
                권장 사양:{" "}
                {result.recommended_met === null
                  ? "미확인"
                  : result.recommended_met
                    ? "서버 조건 충족"
                    : "미달"}
              </p>
              <ul>
                {Object.entries(result.minimum_checks).map(([k, v]) => (
                  <li key={k}>
                    {k}: 현재 {v.actual} / 필요 {v.required} ·{" "}
                    {v.passed ? "충족" : "미달"}
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="fine-print">
            실제 버전별 공식 요구 사양은 연결되지 않았습니다.
          </p>
        </Modal>
      )}
    </ApiFrame>
  );
}
