import type { VideoCable } from "@/lib/demo-workshop";
export function CableIcon({ type }: { type: VideoCable }) {
  return <svg className="cable-icon" viewBox="0 0 80 44" aria-hidden="true" fill="none"><path d="M40 33v9" stroke="currentColor" strokeWidth="7" />{type === "HDMI" ? <><path d="M12 7h56l-7 26H19L12 7Z" fill="currentColor" /><path d="M23 14h34l-3 11H26l-3-11Z" stroke="#f7f5ef" strokeWidth="2" /></> : type === "DP" ? <><path d="M13 7h45l9 9v17H13V7Z" fill="currentColor" /><path d="M23 15h29l6 5v5H23V15Z" stroke="#f7f5ef" strokeWidth="2" /></> : <><rect x="11" y="8" width="58" height="25" rx="12.5" fill="currentColor" /><rect x="22" y="15" width="36" height="10" rx="5" stroke="#f7f5ef" strokeWidth="2" /></>}</svg>;
}
