// 프론트엔드 체험용 자료입니다. 실제 제품, GenRank 응답, 공식 요구 사양이 아닙니다.
export const PART_KINDS = ["cpu", "board", "gpu", "ram", "ssd", "psu", "case"] as const;
export type PartKind = (typeof PART_KINDS)[number];
export const PART_LABELS: Record<PartKind, string> = { cpu: "CPU", board: "메인보드", gpu: "GPU", ram: "RAM", ssd: "SSD", psu: "파워", case: "케이스" };
export type DemoPart = { id: string; kind: PartKind; name: string; summary: string; socket?: string; memoryType?: string; capacity?: number; watts?: number; ramGb?: number; vramGb?: number };
export const DEMO_PARTS: DemoPart[] = [
  { id: "cpu-a", kind: "cpu", name: "프로세서 B", summary: "6코어 · 예시 소켓 A · 65W", socket: "A", watts: 65 },
  { id: "cpu-b", kind: "cpu", name: "프로세서 B Pro", summary: "8코어 · 예시 소켓 B · 105W", socket: "B", watts: 105 },
  { id: "board-a", kind: "board", name: "메인보드 A", summary: "예시 소켓 A · DDR5 · ATX", socket: "A", memoryType: "DDR5" },
  { id: "board-b", kind: "board", name: "메인보드 B", summary: "예시 소켓 B · DDR4 · ATX", socket: "B", memoryType: "DDR4" },
  { id: "gpu-a", kind: "gpu", name: "그래픽카드 A", summary: "VRAM 8GB · HDMI / DP · 200W", vramGb: 8, watts: 200 },
  { id: "gpu-b", kind: "gpu", name: "그래픽카드 A Pro", summary: "VRAM 16GB · HDMI / DP · 300W", vramGb: 16, watts: 300 },
  { id: "ram-a", kind: "ram", name: "메모리 C", summary: "DDR5 · 32GB", memoryType: "DDR5", ramGb: 32 },
  { id: "ram-b", kind: "ram", name: "메모리 C Lite", summary: "DDR4 · 16GB", memoryType: "DDR4", ramGb: 16 },
  { id: "ssd-a", kind: "ssd", name: "저장장치 D", summary: "SSD · 계획 용량 512GB", capacity: 512 },
  { id: "ssd-b", kind: "ssd", name: "저장장치 D Mini", summary: "SSD · 계획 용량 128GB", capacity: 128 },
  { id: "psu-a", kind: "psu", name: "파워 E", summary: "예시 정격 650W", watts: 650 },
  { id: "psu-b", kind: "psu", name: "파워 E Lite", summary: "예시 정격 300W", watts: 300 },
  { id: "case-a", kind: "case", name: "작업실 케이스", summary: "ATX · 미들타워 · 크기 검증 미지원" },
];
export type DemoProgram = { id: string; name: string; category: string; spaceGb: number; ramGb: number; vramGb: number; color: string };
export const DEMO_PROGRAMS: DemoProgram[] = [
  { id: "android-studio", name: "Android Studio", category: "개발", spaceGb: 16, ramGb: 16, vramGb: 0, color: "#849e7f" },
  { id: "gta-v", name: "GTA V", category: "게임", spaceGb: 120, ramGb: 16, vramGb: 4, color: "#505b4d" },
  { id: "blender", name: "Blender", category: "영상 편집", spaceGb: 8, ramGb: 32, vramGb: 8, color: "#c48f5a" },
];
export const PURPOSES = ["게임", "개발", "영상 편집", "사무용"] as const;
export const RECOMMENDATION_IDS: Record<string, string[]> = {
  "게임": ["gpu-a", "cpu-a", "ram-a", "ssd-a"],
  "개발": ["cpu-a", "ram-a", "ssd-a", "gpu-a"],
  "영상 편집": ["gpu-b", "ram-a", "cpu-b", "ssd-a"],
  "사무용": ["cpu-a", "ram-b", "ssd-b", "gpu-a"],
};
export const findPart = (id: string | undefined) => DEMO_PARTS.find((part) => part.id === id);
export const findProgram = (id: string) => DEMO_PROGRAMS.find((program) => program.id === id);
