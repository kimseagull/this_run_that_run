export function WorkshopIllustration() {
  return (
    <figure className="workshop-figure" aria-label="READY가 표시된 모니터와 본체, 키보드, 마우스가 있는 컴퓨터 작업대">
      <svg viewBox="0 0 660 530" fill="none" role="img" aria-labelledby="workshop-title workshop-description">
        <title id="workshop-title">나만의 컴퓨터 작업실</title>
        <desc id="workshop-description">차분한 초록색 모니터와 세 개의 팬이 달린 컴퓨터 본체. 모니터에는 준비 완료를 뜻하는 READY가 표시되어 있습니다.</desc>
        <rect width="660" height="530" rx="32" fill="#EAE7DE" />
        <ellipse cx="329" cy="452" rx="278" ry="33" fill="#D6D3C9" />
        <g className="monitor">
          <path d="M238 287H253V360H238V287Z" fill="#343C35" />
          <path d="M180 353H313V368H180V353Z" fill="#343C35" />
          <rect x="57" y="51" width="364" height="246" rx="13" fill="#343C35" />
          <rect x="74" y="68" width="330" height="210" rx="5" fill="#B1C2AF" />
          <text className="ready-text" x="239" y="190" textAnchor="middle" fill="#456B51" fontSize="39" fontWeight="700" fontFamily="Arial, sans-serif">READY!</text>
        </g>
        <g className="computer-case">
          <rect x="464" y="40" width="154" height="365" rx="12" fill="#444C44" />
          <rect x="479" y="57" width="122" height="323" rx="7" fill="#6D7B6D" />
          {[110, 202, 294].map((cy) => (
            <g key={cy}>
              <circle cx="541" cy={cy} r="41" fill="#303C32" stroke="#A8B7A7" strokeWidth="4" />
              <circle cx="541" cy={cy} r="13" fill="#A8B7A7" />
            </g>
          ))}
        </g>
        <path d="M91 410H356L391 447H60L91 410Z" fill="#FAF9F5" stroke="#91988D" strokeWidth="2" />
        <rect x="405" y="401" width="41" height="61" rx="20.5" fill="#FAF9F5" stroke="#91988D" strokeWidth="2" />
      </svg>
    </figure>
  );
}
