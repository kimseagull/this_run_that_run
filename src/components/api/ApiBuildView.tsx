"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useApiWorkspace } from "@/stores/api-workspace";
import {
  API_KINDS,
  API_LABELS,
  money,
  partSummary,
  partSource,
  priceLabel,
  selectableParts,
  isReferencePart,
  type ApiKind,
} from "@/lib/workshop-api";
import { ApiBudget, ApiFrame, ApiPartIcon } from "./ApiCommon";
import { ApiComputer, LIVE_ORDER, LIVE_SLOTS } from "./ApiComputer";
import { Modal } from "@/components/ui/Modal";

export function ApiBuildView() {
  const {
    current,
    catalog,
    choose,
    patch,
    report,
    busy,
    recommend,
    checkNow,
    checking,
  } = useApiWorkspace();
  const [open, setOpen] = useState(false),
    [picker, setPicker] = useState<ApiKind | null>(null),
    [evidence, setEvidence] = useState(false);
  const [activity, setActivity] = useState<{
    kind: ApiKind;
    name: string;
    sequence: number;
    done: boolean;
  } | null>(null);
  const [play, setPlay] = useState<{
    steps: { kind: ApiKind; id: string }[];
    index: number;
    apply: boolean;
  } | null>(null);
  const bench = useRef<HTMLElement>(null);
  const count = API_KINDS.filter((k) => current.parts[k]).length;
  const focus = () =>
    requestAnimationFrame(() =>
      bench.current?.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      }),
    );
  function show(kind: ApiKind, id: string) {
    const p = catalog?.parts.find((p) => p.id === id);
    if (p)
      setActivity((a) => ({
        kind,
        name: p.name,
        sequence: (a?.sequence ?? 0) + 1,
        done: false,
      }));
  }
  useEffect(() => {
    if (!activity || activity.done) return;
    const timer = setTimeout(
      () => setActivity((a) => (a ? { ...a, done: true } : a)),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1150,
    );
    return () => clearTimeout(timer);
  }, [activity]);
  useEffect(() => {
    if (!play) return;
    const step = play.steps[play.index];
    if (!step) return;
    const timer = setTimeout(
      () => {
        if (play.apply) choose(step.kind, step.id);
        const p = catalog?.parts.find((p) => p.id === step.id);
        if (p)
          setActivity((a) => ({
            kind: step.kind,
            name: p.name,
            sequence: (a?.sequence ?? 0) + 1,
            done: false,
          }));
        setPlay(
          play.index + 1 < play.steps.length
            ? { ...play, index: play.index + 1 }
            : null,
        );
      },
      play.index === 0
        ? 0
        : matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 120
          : 1450,
    );
    return () => clearTimeout(timer);
  }, [play, choose, catalog]);
  const start = async (apply: boolean) => {
    const parts = apply
      ? await recommend(current.budget ?? 2000000)
      : current.parts;
    if (!parts) return;
    const steps = LIVE_ORDER.flatMap((kind) =>
      parts[kind] ? [{ kind, id: parts[kind]! }] : [],
    );
    setOpen(false);
    setPlay({ steps, index: 0, apply });
    focus();
  };
  const disabled = busy || !!play;
  const options = picker ? selectableParts(catalog, picker) : [];
  const hasLegacyParts = catalog?.parts.some(
    (p) => current.parts[p.kind] === p.id && !isReferencePart(p),
  );
  const total =
    catalog?.parts
      .filter((p) => current.parts[p.kind] === p.id)
      .reduce((s, p) => s + p.price, 0) ?? 0;
  return (
    <ApiFrame title="내 컴퓨터 조립하기" step={0} kind="build">
      <ApiBudget />
      <div className="build-grid">
        <section className={`panel parts-panel ${open ? "is-open" : ""}`}>
          <button
            className="mobile-parts-toggle"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="api-part-list"
          >
            {open ? "부품 목록 접기" : "부품 선택 · 변경"}
            <span>{count}/8 장착</span>
          </button>
          <h2>부품 선택</h2>
          <div className="part-kind-list" id="api-part-list">
            {API_KINDS.map((k) => (
              <button
                key={k}
                disabled={disabled}
                className={picker === k || activity?.kind === k ? "active" : ""}
                onClick={() => setPicker(k)}
              >
                <span>{API_LABELS[k]}</span>
                <span>{current.parts[k] ? "변경" : "+"}</span>
              </button>
            ))}
          </div>
          <button
            className="text-link example-fill"
            disabled={disabled}
            onClick={() => void start(true)}
          >
            서버 추천 구성 조립
          </button>
          <p className="fine-print">
            설정한 예산 기준으로 서버 추천을 받아 순서대로 장착해요. 예산 미설정
            시 200만원 기준입니다.
          </p>
        </section>
        <section ref={bench} className="assembly-canvas">
          <div
            className={`workbench-heading ${count === 8 ? "is-complete" : ""}`}
          >
            <span className="workbench-progress">
              {count === 8 ? "부품 장착 완료" : "조립 작업대"} · {count}/8 장착
            </span>
            <h2>{current.name}</h2>
            <p>서버 카탈로그 합계 {money(total)}</p>
          </div>
          <ApiComputer
            active={activity?.kind}
            sequence={activity?.sequence}
            descriptionId="api-placement"
          />
          <div className="assembly-event" id="api-placement" role="status">
            <span className="assembly-phase">
              {activity
                ? activity.done
                  ? "장착 완료"
                  : "부품 장착 중"
                : count === 8
                  ? "내 컴퓨터 부품 장착 완료"
                  : "조립 시작"}
            </span>
            <strong>
              {activity?.name ??
                (count === 8
                  ? "기본 배선을 확인하고 모니터를 연결하세요."
                  : "부품을 골라 장착해 보세요.")}
            </strong>
            {activity && (
              <p>
                {API_LABELS[activity.kind]} → {LIVE_SLOTS[activity.kind].name}에
                장착
              </p>
            )}
          </div>
          {count === 8 && (
            <Link className="compact-primary workbench-next" href="/desk">
              모니터 연결하기 →
            </Link>
          )}
          <div className="assembly-controls">
            <button
              className="soft-button"
              disabled={disabled || !count}
              onClick={() => void start(false)}
            >
              조립 과정 다시 보기
            </button>
            {play && (
              <button
                className="soft-button stop-playback"
                onClick={() => setPlay(null)}
              >
                연출 중지
              </button>
            )}
          </div>
        </section>
        <aside className="panel inspection-panel">
          <h2>현재 구성 및 서버 검사</h2>
          <ul className="inspection-list">
            {API_KINDS.map((k) => {
              const p = catalog?.parts.find((p) => p.id === current.parts[k]);
              return (
                <li key={k}>
                  <div>
                    <button
                      disabled={disabled}
                      className={p ? "status-ok" : "status-warning"}
                      onClick={() => setPicker(k)}
                    >
                      {API_LABELS[k]} · {p ? "장착 완료" : "선택 필요"}
                    </button>
                    {p && (
                      <>
                        <small>{p.name}</small>
                        <small>{money(p.price)} · {priceLabel(p)}</small>
                      </>
                    )}
                  </div>
                  {p && (
                    <button
                      className="remove-part"
                      disabled={disabled}
                      aria-label={`${API_LABELS[k]} 제거`}
                      onClick={() => {
                        choose(k);
                        setActivity(null);
                      }}
                    >
                      ×
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <label className="api-wiring">
            <input
              type="checkbox"
              disabled={disabled || count !== 8}
              checked={current.wired}
              onChange={(e) => patch({ wired: e.target.checked })}
            />
            가상 조립에서 기본 배선 완료로 가정
          </label>
          <p className="fine-print">
            본체 내부 전원과 전원 공급을 연결한 시뮬레이션입니다. 부품을 바꾸면
            다시 확인해야 해요.
          </p>
          <div className="inspection-summary">
            <strong>
              {checking
                ? "서버 검사 중"
                : report?.hardware_compatible
                  ? "서버 시뮬레이션 조건 충족"
                  : "구성 확인 필요"}
            </strong>
            <button
              className="text-link"
              onClick={() => {
                setEvidence(true);
                void checkNow();
              }}
            >
              검사 근거 확인하기
            </button>
          </div>
        </aside>
      </div>
      {picker && (
        <Modal
          title={`${API_LABELS[picker]} 선택`}
          onClose={() => setPicker(null)}
        >
          {hasLegacyParts && (
            <p className="fine-print">
              기존 예시 구성은 유지됩니다. 실제 모델로 바꿀 때는 전체 부품을
              변경하거나 서버 추천 구성 조립을 이용하세요.
            </p>
          )}
          <div className="picker-options">
            {!options.length && (
              <p role="status">선택할 수 있는 실제 모델이 없어요. 백엔드 카탈로그를 확인해 주세요.</p>
            )}
            {options.map((p) => (
                <div className="picker-option" key={p.id}>
                  <ApiPartIcon kind={p.kind} />
                  <div>
                    <h3>{p.name}</h3>
                    <p>{partSummary(p)}</p>
                    <p>{money(p.price)} · {priceLabel(p)}</p>
                    {partSource(p) && <a className="text-link" href={partSource(p)!} target="_blank" rel="noreferrer">제조사 사양</a>}
                  </div>
                  <button
                    className="compact-primary"
                    disabled={disabled}
                    aria-label={`${p.name} 장착`}
                    onClick={() => {
                      choose(p.kind, p.id);
                      show(p.kind, p.id);
                      setPicker(null);
                      setOpen(false);
                      focus();
                    }}
                  >
                    장착
                  </button>
                </div>
              ))}
          </div>
        </Modal>
      )}
      {evidence && (
        <Modal title="서버 구성 검사 근거" onClose={() => setEvidence(false)}>
          {report ? (
            <>
              <ul className="reason-list">
                {report.hardware_issues.map((i, n) => (
                  <li key={n}>{i.message}</li>
                ))}
              </ul>
              {!report.hardware_issues.length && (
                <p>서버 시뮬레이션 조건을 충족했어요.</p>
              )}
              <p>
                소비전력 {report.watts}W · 25% 여유를 둔 필요 용량{" "}
                {report.required_watts}W
              </p>
              <p>{report.data_notice}</p>
            </>
          ) : (
            <p>서버 검사 결과를 기다리는 중…</p>
          )}
        </Modal>
      )}
    </ApiFrame>
  );
}
