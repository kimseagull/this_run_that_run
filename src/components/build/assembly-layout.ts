import type { PartKind } from "@/lib/demo-data";

export const ASSEMBLY_ORDER: PartKind[] = ["case", "board", "cpu", "ram", "ssd", "gpu", "psu"];
export const SLOT_LAYOUT: Record<PartKind, { x: number; y: number; width: number; height: number; name: string }> = {
  case: { x: 58, y: 18, width: 444, height: 580, name: "케이스 프레임" },
  board: { x: 87, y: 46, width: 386, height: 420, name: "메인보드 고정 위치" },
  cpu: { x: 133, y: 86, width: 126, height: 126, name: "CPU 소켓" },
  ram: { x: 289, y: 82, width: 128, height: 163, name: "메모리 슬롯" },
  gpu: { x: 119, y: 256, width: 325, height: 120, name: "PCIe 그래픽 슬롯" },
  ssd: { x: 124, y: 401, width: 184, height: 28, name: "SSD 장착 위치" },
  psu: { x: 87, y: 489, width: 220, height: 66, name: "하단 파워 공간" },
};
export type AssemblyActivity = { sequence: number; kind: PartKind; id: string; name: string; action: "install" | "remove"; phase: "moving" | "done" };
