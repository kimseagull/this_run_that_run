import { WorkshopIllustration } from "@/components/home/WorkshopIllustration";
import { WorkshopSteps } from "@/components/home/WorkshopSteps";
import { ButtonLink } from "@/components/ui/ButtonLink";

export default function HomePage() {
  return (
    <main id="main" className="home-main">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">나만의 컴퓨터 작업실</p>
          <h1 id="hero-title">이거 돌아감?<br /><span>저거 돌아감!</span></h1>
          <p className="hero-description">사기 전에 조립하고, 연결하고,<br className="desktop-break" /> 쓸 프로그램까지 넣어 보세요.</p>
          <div className="hero-actions">
            <ButtonLink href="/build" arrow>내 컴퓨터 만들어 보기</ButtonLink>
            <ButtonLink href="/recommendations" variant="secondary">AI 추천부터 보기</ButtonLink>
          </div>
        </div>
        <WorkshopIllustration />
      </section>
      <WorkshopSteps />
    </main>
  );
}
