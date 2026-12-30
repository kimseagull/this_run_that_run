"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApiWorkspace } from "@/stores/api-workspace";
import {
  API_KINDS,
  API_LABELS,
  apiRequest,
  money,
  object,
  partSummary,
  partSource,
  isReferencePart,
  priceLabel,
  type ApiKind,
} from "@/lib/workshop-api";
import { ApiFrame, ApiPartIcon } from "./ApiCommon";
import { ApiBudgetEditor } from "./ApiBudgetEditor";
import { GenRankPanel } from "./GenRankPanel";

export function ApiRecommendationsView() {
  const { current, catalog, patch, choose, status, busy } = useApiWorkspace();
  const [recommended, setRecommended] = useState<Partial<
      Record<ApiKind, string>
    > | null>(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const [selected, setSelected] = useState(""),
    [query, setQuery] = useState(""),
    [message, setMessage] = useState("");
  useEffect(() => {
    if (status !== "ready" || !catalog) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setRecommended(null);
      setError("");
      void apiRequest(`/api/recommend?budget=${current.budget ?? 2000000}`, {
        signal: controller.signal,
      })
        .then((value) => {
          const parts = object(object(value).parts),
            next: Partial<Record<ApiKind, string>> = {};
          for (const k of API_KINDS) {
            const id = parts[k];
            if (
              typeof id !== "string" ||
              !catalog.parts.some((p) => p.kind === k && p.id === id)
            )
              throw Error("추천 부품이 현재 카탈로그와 일치하지 않아요.");
            next[k] = id;
          }
          if (!controller.signal.aborted) {
            setRecommended(next);
            setSelected(next.gpu ?? "");
            setLoading(false);
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted) {
            setError(
              e instanceof Error ? e.message : "추천을 불러오지 못했어요.",
            );
            setLoading(false);
          }
        });
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [status, catalog, current.budget]);
  const products =
    catalog?.parts.filter(
      (p) =>
        recommended?.[p.kind] === p.id &&
        `${p.name} ${partSummary(p)}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    ) ?? [];
  const product = products.find((p) => p.id === selected) ?? products[0];
  return (
    <ApiFrame title="AI는 어떤 컴퓨터를 추천했을까?" kind="recommendations">
      <ApiBudgetEditor />
      <p className="fine-print">
        실제 모델의 공개 규격 일부로 예산 내 구성을 찾습니다. 가격과 성능 점수는 계획용 가정이며 GenRank AI 답변과 구분합니다. 예산 미설정 시 200만원 기준입니다.
      </p>
      <div className="recommendation-grid">
        <section className="panel recommendation-list">
          <h2>실제 모델 참고 부품</h2>
          <input
            type="search"
            aria-label="제품 검색"
            placeholder="제품명 또는 사양 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {loading && (
            <p role="status">서버에서 예산 내 호환 구성을 찾는 중…</p>
          )}
          {error && (
            <div role="alert" className="api-error">
              <p>{error}</p>
              <p>예산을 조정해 다시 조회해 주세요.</p>
            </div>
          )}
          <ul className="product-list">
            {products.map((p) => (
              <li key={p.id} className={product?.id === p.id ? "selected" : ""}>
                <ApiPartIcon kind={p.kind} />
                <div>
                  <h3>{p.name}</h3>
                  <p>
                    {API_LABELS[p.kind]} · {partSummary(p)}
                  </p>
                  <p className="demo-price">{money(p.price)} · {priceLabel(p)}</p>
                </div>
                <button
                  className="soft-button"
                  aria-label={`${p.name} 상세 보기`}
                  onClick={() => setSelected(p.id)}
                >
                  상세 보기
                </button>
              </li>
            ))}
          </ul>
          {!loading && !error && !products.length && (
            <p className="empty-state">조건에 맞는 부품이 없어요.</p>
          )}
        </section>
        <aside className="panel evidence-panel">
          <h2>서버 추천 근거</h2>
          {product ? (
            <>
              <span className="tag">{isReferencePart(product) ? "제조사 공개 규격 참고" : "이전 예시 모델"}</span>
              <h3>{product.name}</h3>
              <p>{partSummary(product)}</p>
              <p>
                서버가 계획용 CPU/GPU 점수와 RAM/VRAM을 이용해 예산 내 구성을 계산합니다. 실제 판매가·성능 측정·AI 추천 순위가 아닙니다.
              </p>
              {partSource(product) && (
                <p><a className="text-link" href={partSource(product)!} target="_blank" rel="noreferrer">제조사 사양 원문 보기</a></p>
              )}
              <div className="evidence-actions">
                <button
                  className="compact-primary"
                  disabled={busy}
                  onClick={() => {
                    choose(product.kind, product.id);
                    setMessage(`${product.name} 추가 완료`);
                  }}
                >
                  이 부품만 추가
                </button>
                <button
                  className="button button-primary"
                  disabled={busy || !recommended}
                  onClick={() => {
                    if (recommended)
                      patch({ parts: recommended, wired: false, video: null });
                    setMessage(
                      "서버 추천 8종을 구성에 반영했어요. 조립 화면에서 기본 배선을 확인하세요.",
                    );
                  }}
                >
                  전체 구성 적용
                </button>
                <Link className="text-link" href="/build">
                  조립 작업실 열기 →
                </Link>
              </div>
            </>
          ) : (
            <p>추천 결과에서 부품을 선택해 주세요.</p>
          )}
          <p className="inline-message" role="status">
            {message}
          </p>
        </aside>
      </div>
      <GenRankPanel />
    </ApiFrame>
  );
}
