import { PART_LABELS, findPart, type PartKind } from "@/lib/demo-data";
import { ASSEMBLY_ORDER, SLOT_LAYOUT, type AssemblyActivity } from "./assembly-layout";

function PartGraphic({ kind, id }: { kind: PartKind; id: string }) {
  const part = findPart(id);
  if (kind === "case") return <><rect x="58" y="18" width="444" height="580" rx="17" fill="#353f37" stroke="#7b8174" strokeWidth="6" />{[34, 582].map((y) => <g key={y}><circle cx="72" cy={y} r="3" fill="#aeb6a1" /><circle cx="488" cy={y} r="3" fill="#aeb6a1" /></g>)}</>;
  if (kind === "board") return <><rect x="87" y="46" width="386" height="420" rx="6" fill="#6c836d" /><path d="M110 73H277V226H450M112 238H271M322 390V449H450" stroke="#819780" strokeWidth="3" fill="none" /><text x="280" y="69" textAnchor="middle" fontSize="12" fill="#e3e8dc">MAINBOARD</text></>;
  if (kind === "cpu") return <><rect x="133" y="86" width="126" height="126" rx="8" fill="#d0d4c5" stroke="#a6ae99" strokeWidth="3" /><rect x="145" y="98" width="102" height="102" rx="4" fill="#e2e4d9" /><text x="196" y="151" textAnchor="middle" fontSize="24" fill="#242722">CPU</text><text x="196" y="177" textAnchor="middle" fontSize="12" fill="#5d6858">{part?.socket ? `SOCKET ${part.socket}` : "장착 완료"}</text></>;
  if (kind === "ram") return <>{[295, 327, 359, 391].map((x) => <g key={x}><rect x={x} y="82" width="18" height="163" rx="4" fill="#cbd5bf" /><rect x={x + 4} y="99" width="10" height="126" rx="2" fill="#91a284" /></g>)}<text x="350" y="237" textAnchor="middle" fontSize="12" fill="#303d30">RAM {part?.ramGb}GB</text></>;
  if (kind === "gpu") return <><rect x="119" y="256" width="325" height="120" rx="9" fill="#252e27" stroke="#d6a78b" strokeWidth="4" />{[180, 281, 382].map((cx) => <g key={cx}><circle cx={cx} cy="310" r="34" fill="#515f52" stroke="#9aa693" strokeWidth="2" />{[0, 60, 120].map((rotation) => <ellipse key={rotation} cx={cx} cy="310" rx="7" ry="29" fill="#8b9a87" transform={`rotate(${rotation} ${cx} 310)`} />)}<circle cx={cx} cy="310" r="9" fill="#bac3ae" /></g>)}<text x="281" y="365" textAnchor="middle" fontSize="12" fill="#e3e6d8">GPU · {part?.vramGb}GB</text></>;
  if (kind === "ssd") return <><rect x="124" y="401" width="184" height="28" rx="4" fill="#c9d2bd" /><rect x="134" y="407" width="35" height="16" rx="2" fill="#6d8266" /><text x="236" y="420" textAnchor="middle" fontSize="12" fill="#354031">SSD {part?.capacity}GB</text></>;
  return <><rect x="87" y="489" width="220" height="66" rx="6" fill="#242922" /><text x="197" y="530" textAnchor="middle" fill="#e9e8e1" fontSize="23">POWER {part?.watts}W</text></>;
}

export function BuildIllustration({ parts, selected, activity, descriptionId }: { parts: Partial<Record<PartKind, string>>; selected?: PartKind | null; activity: AssemblyActivity | null; descriptionId?: string }) {
  const active = selected ?? activity?.kind;
  return (
    <svg className="build-illustration" viewBox="0 0 560 620" role="img" aria-label="가상 컴퓨터 부품 장착 위치" aria-describedby={descriptionId}>
      <rect x="58" y="18" width="444" height="580" rx="17" fill="#d9dbcf" stroke="#a0a893" strokeWidth="3" />
      {ASSEMBLY_ORDER.map((kind) => {
        const slot = SLOT_LAYOUT[kind];
        const id = parts[kind];
        const isActive = active === kind;
        const moving = activity?.kind === kind && activity.phase === "moving";
        const installing = moving && activity.action === "install";
        const removing = moving && activity.action === "remove";
        return <g key={kind} data-part-kind={kind} data-state={id ? "installed" : "empty"}>
          {!id && <g className="empty-slot"><rect x={slot.x} y={slot.y} width={slot.width} height={slot.height} rx={kind === "case" ? 17 : 6} fill="none" stroke="#929f87" strokeWidth="2" strokeDasharray="7 5" /><text x={slot.x + slot.width / 2} y={kind === "case" ? 39 : kind === "board" ? 66 : slot.y + slot.height / 2 + 5} textAnchor="middle" fill="#62705b" fontSize={kind === "ssd" ? 12 : 15}>{kind === "case" ? "CASE" : kind === "board" ? "MAINBOARD" : PART_LABELS[kind]}{kind === "cpu" ? " 소켓" : ""}</text></g>}
          {id && <g key={`${id}-${installing ? activity.sequence : "rest"}`} className={installing ? `part-install part-install-${kind}` : "installed-part"} style={{ transformOrigin: `${slot.x + slot.width / 2}px ${slot.y + slot.height / 2}px` }}><PartGraphic kind={kind} id={id} /></g>}
          {removing && <g key={`remove-${activity.sequence}`} className="part-remove" aria-hidden="true"><PartGraphic kind={kind} id={activity.id} /></g>}
          {isActive && <rect className={`slot-highlight ${moving ? "slot-pulse" : ""}`} x={slot.x - 5} y={slot.y - 5} width={slot.width + 10} height={slot.height + 10} rx={kind === "case" ? 20 : 8} fill="none" stroke="#c74720" strokeWidth="4" />}
          <title>{`${PART_LABELS[kind]}: ${id ? findPart(id)?.name ?? id : "미장착"} · ${slot.name}`}</title>
        </g>;
      })}
    </svg>
  );
}
