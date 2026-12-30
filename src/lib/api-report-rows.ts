import type { ApiReport } from "./workshop-api";
import type { ReportRow } from "./demo-workshop";
export function apiReportRows(r: ApiReport): ReportRow[] {
  const hardware = r.hardware_issues.filter((i) => i.level === "error"),
    unknown = r.hardware_issues.filter((i) => i.level !== "error"),
    video = r.missing_cables.includes("display"),
    connections =
      r.missing_cables.length > 0 || r.cable_validation.issues.length > 0;
  return [
    {
      id: "parts",
      title: "부품 호환성",
      status: hardware.length ? "error" : unknown.length ? "warning" : "ok",
      label: hardware.length
        ? "구성 불일치"
        : unknown.length
          ? "사양 미확인"
          : "서버 시뮬레이션 조건 충족",
      reason: [...r.hardware_issues.map((i) => i.message), r.data_notice].join(
        "\n",
      ),
      href: "/build",
      action: "부품 구성 수정",
    },
    {
      id: "connections",
      title: "기기 연결",
      status: connections ? "error" : "ok",
      label: video
        ? "영상 연결 미완료"
        : connections
          ? "기본 배선/포트 확인 필요"
          : "서버 연결 조건 충족",
      reason: [
        ...r.missing_cables.map((c) => `누락: ${c}`),
        ...r.cable_validation.issues.map((i) => i.message),
        r.cable_validation.note,
      ].join("\n"),
      href: video ? "/desk" : "/build",
      action: video ? "모니터 영상 연결" : "기본 배선 확인",
    },
    {
      id: "power",
      title: "전력 조건",
      status:
        r.power.status === "fail"
          ? "error"
          : r.power.status === "unknown"
            ? "warning"
            : "ok",
      label:
        r.power.status === "fail"
          ? "파워 용량 부족"
          : r.power.status === "unknown"
            ? "부품 사양 미확인"
            : "서버 시뮬레이션 조건 충족",
      reason: `서버 소비전력 ${r.watts}W · 25% 여유 및 GPU 최소 파워 반영 ${r.required_watts}W · 선택 파워 ${r.power.psu_watts ?? "미선택"}W`,
      href: "/build",
      action: "파워 구성 수정",
    },
    {
      id: "storage",
      title: "저장공간",
      status: r.storage.fits_all ? "ok" : "error",
      label: r.storage.fits_all
        ? `${r.remaining}GB 사용 가능`
        : `${Math.abs(r.remaining)}GB 부족`,
      reason: `서버 SSD ${r.disk}GB − OS ${r.storage.os_gb}GB − 기존 파일 ${r.storage.existing_used_gb}GB − 프로그램 계획 = ${r.remaining}GB`,
      href: "/desktop",
      action: "저장공간 수정",
    },
    {
      id: "programs",
      title: "프로그램 요구 사양",
      status: r.programs.some((p) => !p.minimum_met)
        ? "error"
        : r.programs.length
          ? "ok"
          : "warning",
      label: r.programs.some((p) => !p.minimum_met)
        ? "최소 사양 미달"
        : r.programs.length
          ? "서버 최소 조건 충족"
          : "설치 계획 없음",
      reason:
        r.programs
          .map(
            (p) =>
              `${p.name}: 최소 ${p.minimum_met ? "충족" : "미달"}, 권장 ${p.recommended_met === null ? "미확인" : p.recommended_met ? "충족" : "미달"}, 미달 항목 ${p.shortages.join(", ") || "없음"}`,
          )
          .join("\n") ||
        "데스크톱에서 설치할 서버 예시 프로그램을 선택해 주세요.",
      href: "/desktop",
      action: "프로그램 계획 수정",
    },
    {
      id: "budget",
      title: "예산",
      status:
        r.budget.within_budget === false
          ? "error"
          : r.budget.within_budget === null
            ? "warning"
            : "ok",
      label:
        r.budget.within_budget === false
          ? `${Math.abs(r.budget.remaining ?? 0).toLocaleString("ko-KR")}원 초과`
          : r.budget.within_budget === null
            ? "미설정"
            : "예산 이내",
      reason: `서버 계산 구성 가격 ${r.price.toLocaleString("ko-KR")}원. 실제 시세가 아닌 계획용 가정 가격입니다.`,
      href: "/recommendations",
      action: "예산/추천 수정",
    },
    {
      id: "official",
      title: "공식 사양 자료",
      status: "warning",
      label: "실제 제품 공식 자료 미연결",
      reason: r.data_notice,
      href: "/results",
      action: "확인할 사양 보기",
    },
  ];
}
