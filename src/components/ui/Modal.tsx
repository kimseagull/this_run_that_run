"use client";

import { useEffect, useId, useRef } from "react";

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close(); }, []);
  return <dialog ref={ref} className="workshop-modal" aria-labelledby={id} onCancel={onClose} onClick={(event) => { if (event.target === ref.current) onClose(); }}><div className="modal-content"><header><h2 id={id}>{title}</h2><button className="icon-button" onClick={onClose} aria-label="창 닫기">×</button></header>{children}</div></dialog>;
}
