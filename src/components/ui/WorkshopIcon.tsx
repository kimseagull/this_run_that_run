export type WorkshopIconName = "programs" | "storage" | "specs" | "results" | "code" | "game" | "creative";
export function WorkshopIcon({ name }: { name: WorkshopIconName }) {
  const paths: Record<WorkshopIconName, React.ReactNode> = {
    programs: <><rect x="5" y="5" width="22" height="22" rx="3" /><path d="M5 12h22M11 5v7M16 16v7m-3-3 3 3 3-3" /></>,
    storage: <><rect x="4" y="8" width="24" height="18" rx="4" /><path d="M4 19h24M9 23h1m4 0h1M8 8l3-4h10l3 4" /></>,
    specs: <><rect x="9" y="9" width="14" height="14" rx="2" /><rect x="12" y="12" width="8" height="8" rx="1" /><path d="M12 4v5m8-5v5m-8 14v5m8-5v5M4 12h5m-5 8h5m14-8h5m-5 8h5" /></>,
    results: <><path d="M9 5h14v23H6V5h3m2 0V3h8v4h-8zM11 17l3 3 7-8" /></>,
    code: <><path d="m11 9-7 7 7 7m10-14 7 7-7 7m-3-19-4 24" /></>,
    game: <><path d="M10 10h12c4 0 7 14 4 16-2 1-5-5-7-5h-6c-2 0-5 6-7 5-3-2 0-16 4-16Z M8 16h6m-3-3v6m11-4h.1m2 3h.1" /></>,
    creative: <><path d="m16 3 12 8v13l-12 6-12-6V11L16 3Zm0 0v13m12-5-12 5-12-5m12 5v14" /></>,
  };
  return <svg className="workshop-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
