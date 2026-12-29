"use client";
import Link from "next/link";
import { useApiWorkspace } from "@/stores/api-workspace";
import { API_KINDS, API_LABELS, money, type ApiKind } from "@/lib/workshop-api";
import { StepNavigation } from "@/components/layout/StepNavigation";

export function ApiFrame({
  title,
  step,
  kind,
  children,
}: {
  title: string;
  step?: number;
  kind: string;
  children: React.ReactNode;
}) {
  const { status, error, checkError, checking, init, checkNow, storageError } =
    useApiWorkspace();
  return (
    <main id="main" className={`workspace-page ${kind}-page api-page`}>
      {step !== undefined && <StepNavigation current={step} />}
      <h1 className="page-title">{title}</h1>
      {status === "ready" ? (
        <>
          <details className="demo-notice compact-notice">
            <summary>
              <span className="api-connected">백엔드 연결됨</span> · 서버 예시
              자료 안내
            </summary>
            <p>
              서버의 시연용 부품·가격·프로그램 자료로 검사합니다. 실제 제품
              사양·부팅·실행 성능을 보증하지 않습니다. 쿨러 포함 8종을 선택하며
              내부 전원은 직접 ‘기본 배선 완료로 가정’을 확인한 뒤 반영합니다.
            </p>
          </details>
          {storageError && (
            <p role="alert">
              브라우저 보관에 실패했어요. 서버 저장 ID를 따로 기록해 주세요.
            </p>
          )}
          {checking && (
            <p className="api-check-state" role="status">
              서버에서 구성 검사 중…
            </p>
          )}
          {checkError && (
            <p className="api-error" role="alert">
              {checkError}{" "}
              <button className="text-link" onClick={() => void checkNow()}>
                검사 다시 시도
              </button>
            </p>
          )}
          {error && (
            <p className="api-error" role="alert">
              {error}
            </p>
          )}
          {children}
        </>
      ) : status === "loading" ? (
        <p role="status" className="empty-state">
          백엔드에서 부품과 포트 목록을 불러오는 중…
        </p>
      ) : (
        <div className="empty-state" role="alert">
          <p>{error}</p>
          <button className="compact-primary" onClick={() => void init()}>
            서버 연결 다시 시도
          </button>
        </div>
      )}
    </main>
  );
}
export function ApiBudget() {
  const { current, catalog, patch, busy } = useApiWorkspace();
  const selected =
    catalog?.parts.filter((p) => current.parts[p.kind] === p.id) ?? [];
  const total = selected.reduce((sum, p) => sum + p.price, 0);
  const remain = current.budget === null ? null : current.budget - total;
  return (
    <section
      className="budget-summary api-budget"
      aria-label="서버 카탈로그 예산"
    >
      <dl>
        <div>
          <dt>예산</dt>
          <dd>{current.budget === null ? "미설정" : money(current.budget)}</dd>
        </div>
        <div>
          <dt>선택 구성</dt>
          <dd>{money(total)}</dd>
        </div>
        {remain !== null && (
          <div>
            <dt>{remain < 0 ? "초과" : "남음"}</dt>
            <dd className={remain < 0 ? "status-error" : ""}>
              {money(Math.abs(remain))}
            </dd>
          </div>
        )}
      </dl>
      <details className="budget-assumptions">
        <summary>예산 변경 · 계산 범위</summary>
        <label>
          예산 (만원)
          <input
            aria-label="내 예산"
            type="number"
            min="1"
            max="10000"
            step="1"
            disabled={busy}
            value={current.budget === null ? "" : current.budget / 10000}
            onChange={(e) => {
              const v = e.target.valueAsNumber;
              if (Number.isInteger(v) && v >= 1 && v <= 10000)
                patch({ budget: v * 10000 });
            }}
          />
        </label>
        <div className="budget-presets">
          {[50, 100, 150, 200].map((v) => (
            <button
              key={v}
              disabled={busy}
              onClick={() => patch({ budget: v * 10000 })}
            >
              {v}만원
            </button>
          ))}
          <button disabled={busy} onClick={() => patch({ budget: null })}>
            제한 해제
          </button>
        </div>
        <p>
          서버 예시 가격 기준, 쿨러 포함 본체 8종입니다. 미선택
          부품·주변기기·배송비는 제외합니다.
        </p>
      </details>
    </section>
  );
}
export function ApiIdentity({ small = false }: { small?: boolean }) {
  const { current } = useApiWorkspace();
  const count = API_KINDS.filter((k) => current.parts[k]).length;
  return (
    <div
      className={
        small ? "configuration-strip" : "configuration-identity api-identity"
      }
    >
      <div className="identity-mark" aria-hidden="true">
        PC
      </div>
      <div>
        <span className="configuration-caption">
          {count}/8 장착 · 서버 카탈로그
        </span>
        <h2>{current.name}</h2>
      </div>
      {small && (
        <Link href="/build" className="text-link">
          구성 보기
        </Link>
      )}
    </div>
  );
}
export function ApiPartIcon({ kind }: { kind: ApiKind }) {
  return (
    <span className="part-symbol" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <rect x="10" y="14" width="44" height="36" rx="5" fill="currentColor" />
        {["gpu", "cooler"].includes(kind) ? (
          <circle
            cx="32"
            cy="32"
            r="12"
            fill="none"
            stroke="#eae6db"
            strokeWidth="3"
          />
        ) : (
          <path
            d="M20 24H44V40H20Z"
            fill="none"
            stroke="#eae6db"
            strokeWidth="3"
          />
        )}
      </svg>
      <span className="sr-only">{API_LABELS[kind]}</span>
    </span>
  );
}
