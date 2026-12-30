"use client";
import { useApiWorkspace } from "@/stores/api-workspace";
import { API_LABELS, type ApiKind } from "@/lib/workshop-api";
export const LIVE_ORDER: ApiKind[] = [
  "case",
  "board",
  "cpu",
  "cooler",
  "ram",
  "ssd",
  "gpu",
  "psu",
];
export const LIVE_SLOTS: Record<
  ApiKind,
  { x: number; y: number; w: number; h: number; name: string }
> = {
  case: { x: 58, y: 18, w: 444, h: 580, name: "케이스 프레임" },
  board: { x: 87, y: 46, w: 386, h: 420, name: "메인보드 고정 위치" },
  cpu: { x: 133, y: 86, w: 126, h: 126, name: "CPU 소켓" },
  cooler: { x: 140, y: 98, w: 112, h: 112, name: "CPU 위 쿨러 장착 위치" },
  ram: { x: 289, y: 82, w: 128, h: 163, name: "메모리 슬롯" },
  gpu: { x: 119, y: 256, w: 325, h: 120, name: "PCIe 그래픽 슬롯" },
  ssd: { x: 124, y: 401, w: 184, h: 28, name: "SSD 장착 위치" },
  psu: { x: 87, y: 489, w: 220, h: 66, name: "하단 파워 공간" },
};
export function ApiComputer({
  active,
  sequence = 0,
  descriptionId,
}: {
  active?: ApiKind | null;
  sequence?: number;
  descriptionId?: string;
}) {
  const { current, catalog } = useApiWorkspace();
  return (
    <svg
      className="build-illustration"
      viewBox="0 0 560 620"
      role="img"
      aria-label="서버에서 선택한 부품의 장착 위치"
      aria-describedby={descriptionId}
    >
      <rect
        x="58"
        y="18"
        width="444"
        height="580"
        rx="17"
        fill="#d9dbcf"
        stroke="#a0a893"
        strokeWidth="3"
      />
      {LIVE_ORDER.map((kind) => {
        const s = LIVE_SLOTS[kind],
          p = catalog?.parts.find(
            (p) => p.id === current.parts[kind] && p.kind === kind,
          );
        return (
          <g
            key={kind}
            data-part-kind={kind}
            data-state={p ? "installed" : "empty"}
          >
            {!p && kind !== "cooler" && (
              <>
                <rect
                  x={s.x}
                  y={s.y}
                  width={s.w}
                  height={s.h}
                  rx="6"
                  fill="none"
                  stroke="#929f87"
                  strokeDasharray="7 5"
                  strokeWidth="2"
                />
                <text
                  x={s.x + s.w / 2}
                  y={
                    kind === "case" || kind === "board"
                      ? s.y + 18
                      : s.y + s.h / 2
                  }
                  textAnchor="middle"
                  fontSize="14"
                  fill="#62705b"
                >
                  {API_LABELS[kind]}
                </text>
              </>
            )}
            {p && (
              <g
                key={`${p.id}-${active === kind ? sequence : 0}`}
                className={
                  active === kind
                    ? `part-install part-install-${kind}`
                    : undefined
                }
              >
                {kind === "case" ? (
                  <rect
                    x={s.x}
                    y={s.y}
                    width={s.w}
                    height={s.h}
                    rx="17"
                    fill="#353f37"
                    stroke="#7b8174"
                    strokeWidth="6"
                  />
                ) : kind === "board" ? (
                  <>
                    <rect
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx="6"
                      fill="#6c836d"
                    />
                    <path
                      d="M110 73H277V226H450M112 238H271M322 390V449H450"
                      stroke="#819780"
                      strokeWidth="3"
                      fill="none"
                    />
                  </>
                ) : kind === "cpu" ? (
                  <>
                    <rect
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx="8"
                      fill="#d0d4c5"
                    />
                    <text x="196" y="150" textAnchor="middle" fontSize="22">
                      CPU
                    </text>
                  </>
                ) : kind === "cooler" ? (
                  <>
                    <rect
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx="8"
                      fill="#89998a"
                    />
                    <circle cx="196" cy="154" r="42" fill="#354038" />
                    {[0, 60, 120].map((a) => (
                      <ellipse
                        key={a}
                        cx="196"
                        cy="154"
                        rx="8"
                        ry="36"
                        fill="#b6c3af"
                        transform={`rotate(${a} 196 154)`}
                      />
                    ))}
                  </>
                ) : kind === "ram" ? (
                  <>
                    {[295, 327, 359, 391].map((x) => (
                      <rect
                        key={x}
                        x={x}
                        y="82"
                        width="18"
                        height="163"
                        rx="4"
                        fill="#cbd5bf"
                      />
                    ))}
                    <text
                      x="350"
                      y="237"
                      textAnchor="middle"
                      fontSize="12"
                      fill="#303d30"
                    >
                      RAM {String(p.specs.gb)}GB
                    </text>
                  </>
                ) : kind === "gpu" ? (
                  <>
                    <rect
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx="9"
                      fill="#252e27"
                      stroke="#d6a78b"
                      strokeWidth="4"
                    />
                    {[180, 281, 382].map((x) => (
                      <g key={x}>
                        <circle
                          cx={x}
                          cy="310"
                          r="34"
                          fill="#515f52"
                          stroke="#9aa693"
                          strokeWidth="2"
                        />
                        {[0, 60, 120].map((a) => (
                          <ellipse
                            key={a}
                            cx={x}
                            cy="310"
                            rx="7"
                            ry="29"
                            fill="#8b9a87"
                            transform={`rotate(${a} ${x} 310)`}
                          />
                        ))}
                      </g>
                    ))}
                    <text
                      x="281"
                      y="365"
                      textAnchor="middle"
                      fontSize="12"
                      fill="#e3e6d8"
                    >
                      GPU · {String(p.specs.vram)}GB
                    </text>
                  </>
                ) : kind === "ssd" ? (
                  <>
                    <rect
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx="4"
                      fill="#c9d2bd"
                    />
                    <text
                      x="216"
                      y="420"
                      textAnchor="middle"
                      fontSize="12"
                      fill="#354031"
                    >
                      SSD {String(p.specs.gb)}GB
                    </text>
                  </>
                ) : (
                  <>
                    <rect
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      rx="6"
                      fill="#242922"
                    />
                    <text
                      x="197"
                      y="530"
                      textAnchor="middle"
                      fill="#e9e8e1"
                      fontSize="23"
                    >
                      POWER {String(p.specs.capacity)}W
                    </text>
                  </>
                )}
              </g>
            )}
            {active === kind && (
              <rect
                x={s.x - 5}
                y={s.y - 5}
                width={s.w + 10}
                height={s.h + 10}
                rx="8"
                fill="none"
                stroke="#c74720"
                strokeWidth="4"
              />
            )}
            <title>
              {API_LABELS[kind]}: {p?.name ?? "미장착"} · {s.name}
            </title>
          </g>
        );
      })}
    </svg>
  );
}
