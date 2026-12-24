import { ButtonLink } from "@/components/ui/ButtonLink";

export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <main id="main" className="coming-soon">
      <p className="eyebrow">작업실 준비 중</p>
      <h1>{title}</h1>
      <p>{description}</p>
      <p className="coming-soon-note">현재는 메인 화면을 먼저 제작하고 있어요. 이 화면의 기능은 아직 제공되지 않습니다.</p>
      <ButtonLink href="/">메인으로 돌아가기</ButtonLink>
    </main>
  );
}
