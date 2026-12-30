"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApiWorkspace } from "@/stores/api-workspace";
import { ApiFrame } from "./ApiCommon";
export function ApiMyPcView() {
  const { saved, busy, load, forget, newPc, hasLegacy } = useApiWorkspace(),
    router = useRouter();
  const [token, setToken] = useState("");
  async function open(id: string) {
    if (await load(id)) router.push("/build");
  }
  function backup() {
    const value = localStorage.getItem("idoljeodol-workspace-v1");
    if (!value) return;
    const url = URL.createObjectURL(
      new Blob([value], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "idoljeodol-previous-local-workspace.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <ApiFrame title="내 컴퓨터 보관함" kind="my-pc">
      <p className="page-description">
        서버에 저장한 구성을 공유 ID로 불러옵니다.
      </p>
      <form
        className="api-load-form"
        onSubmit={(e) => {
          e.preventDefault();
          void open(token.trim());
        }}
      >
        <label htmlFor="api-load-token">공유 ID로 불러오기</label>
        <input
          id="api-load-token"
          required
          maxLength={100}
          pattern="[A-Za-z0-9_-]+"
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
        <button className="compact-primary" disabled={busy}>
          서버에서 불러오기
        </button>
      </form>
      <p className="fine-print">
        서버에는 목록 조회·삭제 API가 없습니다. 아래 목록과 이름은 이
        브라우저에서 저장한 기록이며, ‘목록에서 제거’는 서버 데이터를 삭제하지
        않습니다.
      </p>
      {!saved.length && (
        <p className="collection-empty">
          이 브라우저에서 서버에 저장한 구성이 아직 없어요.
        </p>
      )}
      <div className="saved-pc-grid">
        {saved.map((pc) => (
          <article key={pc.id} className="saved-pc-card">
            <div className="api-saved-mark" aria-hidden="true">
              PC
            </div>
            <h2>{pc.name}</h2>
            <time dateTime={pc.savedAt}>
              {new Date(pc.savedAt).toLocaleDateString("ko-KR")} 저장
            </time>
            <p className="api-token">공유 ID {pc.id}</p>
            <button
              className="compact-primary load-pc"
              disabled={busy}
              aria-label={`${pc.name} 서버에서 불러오기`}
              onClick={() => void open(pc.id)}
            >
              서버에서 불러오기
            </button>
            <button
              className="text-link"
              disabled={busy}
              onClick={() => forget(pc.id)}
            >
              목록에서 제거
            </button>
          </article>
        ))}
        <button
          className="new-pc-card"
          disabled={busy}
          onClick={() => {
            newPc();
            router.push("/build");
          }}
        >
          <span aria-hidden="true">+</span>새 컴퓨터 만들기
        </button>
      </div>
      {hasLegacy && (
        <details className="panel api-legacy">
          <summary>이전 로컬 예시 구성 보관 안내</summary>
          <p>
            이전 자료는 원래 브라우저 저장소에 그대로 남아 있습니다. 서버
            카탈로그와 ID·가격·규격이 달라 자동으로 같은 제품으로 바꾸지
            않습니다. 백업 후 서버 카탈로그에서 다시 선택해 주세요.
          </p>
          <button className="soft-button" onClick={backup}>
            이전 로컬 자료 JSON 백업
          </button>
        </details>
      )}
    </ApiFrame>
  );
}
