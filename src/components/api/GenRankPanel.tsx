"use client";
import { useRef, useState } from "react";
import { apiRequest, object, matchReferenceParts } from "@/lib/workshop-api";
import { useApiWorkspace } from "@/stores/api-workspace";

type Category = { key: string; name: string };
type Question = { slug: string; text: string; status: string };
type Answer = {
  model_id: string;
  response_text: string;
  status: string;
  entities: { name: string; rank: number | null }[];
  citations: { url: string; title: string }[];
};
type Evidence = {
  question: Question;
  week: string | null;
  models: Record<string, string>;
  responses: Answer[];
  stale: string | null;
};
function text(v: unknown) {
  if (typeof v !== "string")
    throw Error("GenRank 응답 필드가 공식 형식과 맞지 않아 표시를 중단했어요.");
  return v;
}
function array(v: unknown) {
  if (!Array.isArray(v))
    throw Error("GenRank 목록 형식이 달라 자동 변환하지 않았어요.");
  return v as unknown[];
}
function safeUrl(raw: string) {
  try {
    const u = new URL(raw);
    return ["https:", "http:"].includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}
export function GenRankPanel() {
  const { catalog, choose, busy } = useApiWorkspace();
  const [query, setQuery] = useState("컴퓨터"),
    [categories, setCategories] = useState<Category[]>([]),
    [questions, setQuestions] = useState<Question[]>([]),
    [evidence, setEvidence] = useState<Evidence | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [searched, setSearched] = useState(false),
    [category, setCategory] = useState("");
  const generation = useRef(0);
  async function run(job: (ticket: number) => Promise<void>) {
    const ticket = ++generation.current;
    setError("");
    setLoading(true);
    try {
      await job(ticket);
    } catch (e) {
      if (ticket === generation.current)
        setError(e instanceof Error ? e.message : "GenRank 조회 실패");
    } finally {
      if (ticket === generation.current) setLoading(false);
    }
  }
  async function search() {
    setCategories([]);
    setQuestions([]);
    setEvidence(null);
    setSearched(false);
    await run(async (ticket) => {
      const envelope = object(
          await apiRequest(
            `/api/genrank?q=${encodeURIComponent(query.trim())}`,
          ),
        ),
        data = object(envelope.data);
      const rows = array(data.categories).map((v) => {
        const c = object(v);
        return {
          key: text(c.key),
          name:
            typeof c.name_ko === "string" && c.name_ko
              ? c.name_ko
              : text(c.name_en),
        };
      });
      if (ticket === generation.current) {
        setCategories(rows);
        setSearched(true);
      }
    });
  }
  async function selectCategory(value: Category) {
    setQuestions([]);
    setEvidence(null);
    setCategory(value.name);
    await run(async (ticket) => {
      const data = object(
        object(
          await apiRequest(
            `/api/genrank/categories/${encodeURIComponent(value.key)}/questions`,
          ),
        ).data,
      );
      const rows = array(data.questions).map((v) => {
        const q = object(v);
        return {
          slug: text(q.slug),
          text: text(q.text),
          status: text(q.status),
        };
      });
      if (ticket === generation.current) setQuestions(rows);
    });
  }
  async function selectQuestion(value: Question) {
    setEvidence(null);
    await run(async (ticket) => {
      const envelope = object(
          await apiRequest(
            `/api/genrank/questions/${encodeURIComponent(value.slug)}/results`,
          ),
        ),
        data = object(envelope.data),
        q = object(data.question);
      if (text(q.slug) !== value.slug)
        throw Error("요청한 질문 ID와 응답 ID가 달라 표시를 중단했어요.");
      const models = Object.fromEntries(
        array(data.models).map((v) => {
          const m = object(v);
          return [text(m.model_id), text(m.name)];
        }),
      );
      const responses = array(data.responses).map((v) => {
        const r = object(v);
        return {
          model_id: text(r.model_id),
          response_text: text(r.response_text),
          status: text(r.status),
          entities: array(r.entities).map((v) => {
            const e = object(v);
            return {
              name: text(e.name),
              rank: typeof e.rank === "number" ? e.rank : null,
            };
          }),
          citations: array(r.citations).map((v) => {
            const c = object(v);
            return {
              url: text(c.url),
              title: typeof c.title === "string" ? c.title : text(c.domain),
            };
          }),
        };
      });
      const parsed: Evidence = {
        question: { ...value, text: text(q.text) },
        week: data.week_start === null ? null : text(data.week_start),
        models,
        responses,
        stale: typeof envelope.stale === "string" ? envelope.stale : null,
      };
      if (ticket === generation.current) setEvidence(parsed);
    });
  }
  return (
    <section
      className="panel api-genrank genrank-primary"
      aria-label="GenRank AI 추천 근거"
    >
      <h2>AI는 무엇을 추천했을까?</h2>
      <p>
        GenRank에 수집된 질문과 AI별 실제 답변을 확인하세요. 예산 추천과 별개이며, 카탈로그의 전체 모델명과 정확히 일치하는 항목만 선택할 수 있습니다. 브랜드·제품군·노트북을 임의로 부품에 연결하지 않습니다.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
      >
        <label htmlFor="genrank-query">컴퓨터·부품 검색</label>
        <input
          id="genrank-query"
          minLength={2}
          maxLength={100}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="compact-primary" disabled={loading}>
          {loading ? "GenRank 조회 중…" : "GenRank 조회"}
        </button>
      </form>
      {error && (
        <p className="api-error" role="alert">
          {error}
          {error.includes("키 미설정") &&
            " · 백엔드 서버의 GENRANK_API_KEY 설정이 필요합니다. 키를 브라우저나 채팅에 입력하지 마세요."}
        </p>
      )}
      {searched && !categories.length && (
        <p>검색에 맞는 GenRank 카테고리가 없어요. 검색어를 바꿔 주세요.</p>
      )}
      {categories.length > 0 && (
        <div className="genrank-categories" aria-label="GenRank 카테고리">
          {categories.map((c) => (
            <button
              key={c.key}
              className="soft-button"
              disabled={loading}
              onClick={() => void selectCategory(c)}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}
      {category && <p className="fine-print">선택 카테고리: {category}</p>}
      {questions.length > 0 && (
        <div className="genrank-questions">
          <h3>확인할 질문</h3>
          {questions.map((q) => (
            <button
              className="text-link"
              key={q.slug}
              disabled={loading}
              onClick={() => void selectQuestion(q)}
            >
              {q.text}
              {q.status === "retired" ? " (종료된 질문)" : ""} →
            </button>
          ))}
        </div>
      )}
      {evidence && (
        <section className="genrank-evidence">
          <h3>{evidence.question.text}</h3>
          <p>
            측정 주: {evidence.week ?? "미제공"}
            {evidence.stale ? ` · 이전 응답 캐시: ${evidence.stale}` : ""}
          </p>
          <p>
            출처:{" "}
            <a
              className="text-link"
              href={`https://www.genrank.com/ko-kr/q/${encodeURIComponent(evidence.question.slug)}`}
              target="_blank"
              rel="noreferrer"
            >
              GenRank.com 질문·AI 답변 원문
            </a>
          </p>
          {!evidence.responses.length && (
            <p>해당 질문의 AI 답변이 아직 없어요.</p>
          )}
          {evidence.responses.map((r, index) => (
            <article
              className="genrank-answer-card"
              key={`${r.model_id}-${index}`}
            >
              <h3>{evidence.models[r.model_id] ?? r.model_id}</h3>
              {r.status !== "ok" ? (
                <p>
                  이 AI의 답변 상태: {r.status}. 사용할 수 있는 답변으로
                  간주하지 않습니다.
                </p>
              ) : (
                <>
                  {r.entities.length > 0 && (
                    <p>
                      답변에 언급된 이름:{" "}
                      {r.entities.map((e) => e.name).join(" · ")}
                    </p>
                  )}
                  {matchReferenceParts(catalog?.parts ?? [], r.entities.map((e) => e.name)).map((p) => (
                    <div className="fine-print" key={p.id}>
                      <p>카탈로그 모델명 일치: {p.name} (호환성 별도 검사)</p>
                      <button className="soft-button" disabled={busy} onClick={() => choose(p.kind, p.id)}>
                        이 모델 조립 구성에 추가
                      </button>
                    </div>
                  ))}
                  <details>
                    <summary>AI 답변 전문 보기</summary>
                    <p className="genrank-answer">{r.response_text}</p>
                  </details>
                  {r.citations.length > 0 && (
                    <ul className="genrank-citations">
                      {r.citations.map((c, i) => {
                        const url = safeUrl(c.url);
                        return url ? (
                          <li key={i}>
                            <a
                              className="text-link"
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {c.title}
                            </a>
                          </li>
                        ) : null;
                      })}
                    </ul>
                  )}
                </>
              )}
            </article>
          ))}
        </section>
      )}
    </section>
  );
}
