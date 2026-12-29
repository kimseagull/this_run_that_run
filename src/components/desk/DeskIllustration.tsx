export function DeskIllustration({ connected, booting = false, name = "나의 컴퓨터" }: { connected: boolean; booting?: boolean; name?: string }) {
  const displayName = Array.from(name).length > 20 ? `${Array.from(name).slice(0, 20).join("")}…` : name;
  return <svg className={`desk-illustration ${connected ? "is-connected" : ""} ${booting ? "is-booting" : ""}`} viewBox="0 0 900 510" role="img" aria-label={booting ? `${name} 가상 부팅 중` : connected ? `${name} 모니터 영상 연결 완료` : "NO SIGNAL이 표시된 연결 전 컴퓨터"}>
    <rect x="80" y="70" width="480" height="285" rx="13" fill="#363f37" />
    <g key={connected ? "screen-on" : "screen-off"} className={connected ? "monitor-screen screen-on" : "monitor-screen"}>
      <rect x="99" y="88" width="442" height="249" fill={connected ? "#b1c2af" : "#242922"} />
      <text x="320" y="204" textAnchor="middle" fontSize="30" fill={connected ? "#35563f" : "#bfc3b9"}>{booting ? "가상 부팅 중" : connected ? "영상 연결 완료" : "NO SIGNAL"}</text>
      {connected && <text x="320" y="244" textAnchor="middle" fontSize="18" fill="#35563f">{displayName}</text>}
      {booting && <><rect x="200" y="273" width="240" height="8" rx="4" fill="#91a68b" /><rect className="boot-progress" x="200" y="273" width="240" height="8" rx="4" fill="#35563f" /></>}
    </g>
    <path d="M314 355H330V409H314Z" fill="#363f37" /><path d="M233 405H413V420H233Z" fill="#363f37" />
    <rect x="640" y="46" width="185" height="374" rx="11" fill="#535f53" />{[104, 149, 194, 239].map((y) => <rect key={y} x="662" y={y} width="45" height="16" rx="4" fill={y === 239 && connected ? "#b64e2c" : "#242922"} />)}
    <path key={connected ? "joined" : "loose"} className={connected ? "video-cable-connected" : "video-cable-loose"} d="M322 356V460H606V247H662" stroke={connected ? "#477457" : "#b64e2c"} strokeWidth="6" strokeDasharray={connected ? undefined : "14 8"} fill="none" />
    <rect x="90" y="450" width="758" height="24" rx="6" fill="#b1a891" />
  </svg>;
}
