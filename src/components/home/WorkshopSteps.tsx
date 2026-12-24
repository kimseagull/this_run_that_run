const steps = ["조립하기", "연결하기", "설치하기", "검증하기"];

export function WorkshopSteps() {
  return (
    <section className="workshop-steps" aria-label="컴퓨터 작업실 이용 순서">
      <ol>{steps.map((label, index) => <li key={label}><span className="step-number">{String(index + 1).padStart(2, "0")}</span><span>{label}</span></li>)}</ol>
    </section>
  );
}
