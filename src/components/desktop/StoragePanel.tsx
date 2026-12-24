"use client";

import { useWorkspaceStore } from "@/stores/workspace-store";
import { storageOf } from "@/lib/demo-workshop";

export function StoragePanel() {
  const { current, setExisting } = useWorkspaceStore();
  const storage = storageOf(current);
  const total = Math.max(storage.total, storage.existing + storage.installed, 1);
  return <section className="storage-panel" aria-labelledby="storage-title"><h2 id="storage-title">저장공간</h2><p className={`storage-value ${storage.available < 0 ? "status-error" : ""}`}>{storage.total ? `${storage.available} GB` : "SSD 미선택"}</p><p className="muted">남은 공간 · 예시 계획</p><div className="storage-meter" role="img" aria-label={`전체 ${storage.total}GB, 기존 파일 ${storage.existing}GB, 설치 계획 ${storage.installed}GB, 남은 공간 ${storage.available}GB`}><span className="existing" style={{ width: `${storage.existing / total * 100}%` }} /><span className="installed" style={{ width: `${storage.installed / total * 100}%` }} /></div><ul className="storage-legend"><li><i className="existing" />시스템 및 기존 파일 <strong>{storage.existing}GB</strong></li><li><i className="installed" />설치한 프로그램 <strong>{storage.installed}GB</strong></li><li><i className="free" />전체 계획 용량 <strong>{storage.total}GB</strong></li></ul><label className="existing-input">시스템·기존 파일 가정 (GB)<input type="number" min="0" max="100000" step="1" value={current.existingGb} onChange={(e) => setExisting(e.target.valueAsNumber)} /></label>{storage.available < 0 && <p className="status-error" role="alert">저장공간이 {Math.abs(storage.available)}GB 부족합니다.</p>}<p className="storage-footnote">설치 전 요구 사양 확인</p><p className="fine-print">십진 GB로 계산합니다. 실제 설치 크기·설치 중 임시 공간은 미확인입니다.</p></section>;
}
