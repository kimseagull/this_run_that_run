import { beforeEach, describe, expect, it, vi } from "vitest";
import { useWorkspaceStore } from "../src/stores/workspace-store";
import { emptyWorkshop } from "../src/lib/demo-workshop";

const memory = new Map<string, string>();
beforeEach(() => {
  memory.clear();
  vi.stubGlobal("localStorage", { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value), removeItem: (key: string) => memory.delete(key) });
  useWorkspaceStore.setState({ current: emptyWorkshop(), saved: [], activeId: null, hydrated: true, storageError: false });
});

describe("화면 간 상태와 저장 동작", () => {
  it("예산을 저장·불러오고 새로고침 후 복원한다", async () => {
    const s = useWorkspaceStore.getState(); s.fillExample(); s.setBudget(1000000); s.save("예산 테스트");
    const id = useWorkspaceStore.getState().saved[0].id;
    s.setBudget(500000); expect(useWorkspaceStore.getState().saved[0].workshop.budgetWon).toBe(1000000);
    s.load(id); expect(useWorkspaceStore.getState().current.budgetWon).toBe(1000000);
    const persisted = memory.get("idoljeodol-workspace-v1")!;
    s.newPc(); expect(useWorkspaceStore.getState().current.budgetWon).toBeNull();
    memory.set("idoljeodol-workspace-v1", persisted); await useWorkspaceStore.persist.rehydrate();
    expect(useWorkspaceStore.getState().current.budgetWon).toBe(1000000);
  });
  it("예산 해제와 유효성 검사가 부품·설치 계획을 변경하지 않는다", () => {
    const s = useWorkspaceStore.getState(); s.fillExample(); s.connect({ video: "HDMI" }); s.boot(); s.install("blender");
    s.setBudget(1000000); s.setBudget(-1);
    expect(useWorkspaceStore.getState().current.budgetWon).toBe(1000000);
    s.setBudget(null);
    expect(useWorkspaceStore.getState().current).toMatchObject({ budgetWon: null, booted: true, installed: ["blender"] });
    expect(useWorkspaceStore.getState().current.parts.gpu).toBe("gpu-a");
  });
  it("설치 중복·제거 복원과 GPU 변경 후 부팅 무효화", () => {
    const s = useWorkspaceStore.getState(); s.fillExample();
    s.connect({ video: "HDMI" }); expect(s.boot()).toEqual([]);
    expect(s.install("android-studio")).toBeNull(); expect(s.install("android-studio")).toContain("이미");
    expect(useWorkspaceStore.getState().current.installed).toHaveLength(1);
    s.uninstall("android-studio"); expect(useWorkspaceStore.getState().current.installed).toEqual([]);
    s.choosePart("gpu", "gpu-b"); expect(useWorkspaceStore.getState().current.booted).toBe(false);
    expect(useWorkspaceStore.getState().current.connections.video).toBeNull();
  });
  it("저장 스냅샷을 편집 중 구성과 분리하고 이름·복제·삭제를 유지한다", () => {
    const s = useWorkspaceStore.getState(); s.fillExample(); expect(s.save("게임용 컴퓨터")).toBe(true);
    const id = useWorkspaceStore.getState().saved[0].id;
    s.choosePart("cpu", "cpu-b"); expect(useWorkspaceStore.getState().saved[0].workshop.parts.cpu).toBe("cpu-a");
    s.load(id); expect(useWorkspaceStore.getState().current.parts.cpu).toBe("cpu-a");
    s.rename(id, "개발용 컴퓨터"); expect(useWorkspaceStore.getState().current.name).toBe("개발용 컴퓨터");
    s.duplicate(id); expect(useWorkspaceStore.getState().saved).toHaveLength(2);
    s.remove(id); expect(useWorkspaceStore.getState().saved).toHaveLength(1); expect(useWorkspaceStore.getState().current.name).toBe("개발용 컴퓨터");
  });
  it("새로고침에 해당하는 rehydrate 후 연결·설치 계획과 보관함을 복원한다", async () => {
    const s = useWorkspaceStore.getState(); s.fillExample(); s.connect({ video: "DP" }); s.boot(); s.install("blender"); s.save("복원 테스트");
    const persisted = memory.get("idoljeodol-workspace-v1")!;
    s.newPc(); memory.set("idoljeodol-workspace-v1", persisted);
    await useWorkspaceStore.persist.rehydrate();
    const restored = useWorkspaceStore.getState(); expect(restored.current.connections.video).toBe("DP"); expect(restored.current.installed).toEqual(["blender"]); expect(restored.saved[0].workshop.name).toBe("복원 테스트");
  });
});
