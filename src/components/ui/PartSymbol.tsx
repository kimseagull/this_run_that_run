import type { PartKind } from "@/lib/demo-data";
export function PartSymbol({ kind }: { kind: PartKind }) {
  return <span className={`part-symbol part-symbol-${kind}`} aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><rect x="12" y={kind === "ram" || kind === "ssd" ? 23 : 14} width="40" height={kind === "ram" || kind === "ssd" ? 18 : 36} rx="4" fill="currentColor" />{kind === "gpu" ? <><circle cx="26" cy="32" r="8" stroke="#eae6db" strokeWidth="2" /><circle cx="44" cy="32" r="5" stroke="#eae6db" strokeWidth="2" /></> : kind === "cpu" ? <rect x="23" y="24" width="18" height="16" stroke="#eae6db" strokeWidth="2" /> : null}</svg></span>;
}
