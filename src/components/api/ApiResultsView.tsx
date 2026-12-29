"use client";
import Link from "next/link";
import { useState } from "react";
import { useApiWorkspace } from "@/stores/api-workspace";
import { API_KINDS, API_LABELS, API_URL } from "@/lib/workshop-api";
import { apiReportRows } from "@/lib/api-report-rows";
import type { ReportRow } from "@/lib/demo-workshop";
import { ApiBudget, ApiFrame } from "./ApiCommon";
import { ApiComputer } from "./ApiComputer";
import { Modal } from "@/components/ui/Modal";
export function ApiResultsView() {
  const { current, catalog, report, checking, busy, save } = useApiWorkspace();
  const [evidence, setEvidence] = useState<ReportRow | null>(null),
    [saving, setSaving] = useState(false),
    [name, setName] = useState(""),
    [message, setMessage] = useState(""),
    [exporting, setExporting] = useState(false);
  const rows = report ? apiReportRows(report) : [],
    errors = rows.filter((r) => r.status === "error"),
    warnings = rows.filter((r) => r.status === "warning"),
    ordered = [
      ...errors,
      ...warnings,
      ...rows.filter((r) => r.status === "ok"),
    ],
    next = errors[0],
    count = API_KINDS.filter((k) => current.parts[k]).length;
  async function image() {
    setExporting(true);
    setMessage("");
    try {
      const id = await save(current.name);
      if (!id) throw Error(useApiWorkspace.getState().error);
      const response = await fetch(
        `${API_URL}/api/builds/${encodeURIComponent(id)}/image`,
        { signal: AbortSignal.timeout(15000) },
      );
      if (!response.ok) throw Error("서버 이미지를 가져오지 못했어요.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = "idoljeodol-server-build.svg";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("서버 검사 이미지(SVG)를 저장했어요.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "이미지 저장 실패");
    } finally {
      setExporting(false);
    }
  }
  return (
    <ApiFrame title="내 컴퓨터 종합 결과" step={3} kind="results">
      <section className="configuration-identity configuration-featured">
        <div className="configuration-preview">
          <ApiComputer />
        </div>
        <div className="identity-content">
          <span className="configuration-caption">
            내가 만든 컴퓨터 · {count}/8 장착
          </span>
          <h2>{current.name}</h2>
          <ApiBudget />
          <details className="configuration-parts">
            <summary>선택한 부품 {count}개 보기</summary>
            <dl>
              {API_KINDS.filter((k) => current.parts[k]).map((k) => (
                <div key={k}>
                  <dt>{API_LABELS[k]}</dt>
                  <dd>
                    {
                      catalog?.parts.find((p) => p.id === current.parts[k])
                        ?.name
                    }
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
      </section>
      {report ? (
        <>
          {next ? (
            <div className="result-banner has-errors">
              <span className="next-action-label">다음 할 일</span>
              <strong>{next.action}</strong>
              <p className="result-priority">
                {next.title} · {next.label}
              </p>
              <Link className="compact-primary" href={next.href}>
                {next.action} →
              </Link>
            </div>
          ) : (
            <p className="fine-print">
              서버 예시 검사에서 수정할 문제는 발견되지 않았어요. 실제 공식
              사양은 검사 상세에서 확인해 주세요.
            </p>
          )}
          <details className="result-inspections">
            <summary>
              서버 검사 상세 보기{" "}
              <span>
                수정 {errors.length} · 확인 {warnings.length} · 충족{" "}
                {rows.length - errors.length - warnings.length}
              </span>
            </summary>
            <section className="report-rows" aria-label="서버 종합 검사 결과">
              {ordered.map((row) => (
                <article
                  key={row.id}
                  className={`report-row report-${row.status}`}
                >
                  <h2>
                    <span className="status-dot" />
                    {row.title}
                  </h2>
                  <p>{row.label}</p>
                  <button
                    className="soft-button"
                    onClick={() => setEvidence(row)}
                  >
                    {row.id === "official" ? "확인할 사양 보기" : "근거 보기"}
                  </button>
                  {row.status === "error" && (
                    <Link className="row-action" href={row.href}>
                      {row.action}
                    </Link>
                  )}
                </article>
              ))}
            </section>
          </details>
        </>
      ) : (
        <p role="status">
          {checking
            ? "서버 검사 결과를 기다리는 중…"
            : "서버 검사 결과를 불러오는 중…"}
        </p>
      )}
      <div className="result-actions">
        <button
          className="soft-button"
          disabled={busy || !report}
          onClick={() => {
            setName(current.name);
            setSaving(true);
          }}
        >
          서버에 구성 저장
        </button>
        <button
          className="soft-button"
          disabled={busy || exporting || !report}
          onClick={() => void image()}
        >
          {exporting ? "서버 이미지 만드는 중…" : "이미지로 저장(SVG)"}
        </button>
        <Link className="button button-primary" href="/build">
          구성 수정하기 →
        </Link>
      </div>
      <p className="inline-message" role="status">
        {message}
      </p>
      <Link className="text-link" href="/my-pc">
        내 컴퓨터 보관함 →
      </Link>
      {evidence && (
        <Modal
          title={`${evidence.title} · 서버 검사 근거`}
          onClose={() => setEvidence(null)}
        >
          <p className="evidence-reason">{evidence.reason}</p>
          {evidence.status === "error" && (
            <Link className="compact-primary" href={evidence.href}>
              {evidence.action}
            </Link>
          )}
        </Modal>
      )}
      {saving && (
        <Modal title="서버에 구성 저장" onClose={() => setSaving(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const id = await save(name);
              if (id) {
                setMessage(`서버 저장 완료 · 공유 ID ${id}`);
                setSaving(false);
              }
            }}
          >
            <label className="field-label" htmlFor="api-save-name">
              컴퓨터 이름
            </label>
            <input
              id="api-save-name"
              value={name}
              required
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
            />
            <p className="fine-print">
              부품·연결·설치 계획은 서버에 저장합니다. 서버 API에는 이름 필드가
              없어 구성 이름과 보관함 목록은 이 브라우저에 보관합니다. 로그인
              기반 개인 보관함은 아닙니다.
            </p>
            <button className="compact-primary" disabled={busy}>
              {busy ? "서버에 저장 중…" : "저장하기"}
            </button>
          </form>
        </Modal>
      )}
    </ApiFrame>
  );
}
