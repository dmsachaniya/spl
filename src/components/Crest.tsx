import type { Team } from "@/data/teams";
import { dot } from "@/stage/glyphs";

/** A team's badge: its tower, with the code lit in the windows. */
export function Crest({ team, className = "" }: { team: Team | null; className?: string }) {
  const cells = [];
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 13; x++) {
      const on = team && (x < 6 ? dot(team.code[0], x - 1, y - 1) : dot(team.code[1], x - 7, y - 1));
      cells.push(<rect key={`${x}-${y}`} x={11 + x * 6.03} y={16 + y * 8} width="4.8" height="6.4" opacity={on ? 1 : 0.13} />);
    }
  }
  return (
    <svg className={`crest ${className}`} viewBox="0 0 100 120" aria-hidden="true">
      <path d="M4 12V4h14v5h12V4h40v5h12V4h14v8 62c0 22-19 34-46 43C23 108 4 96 4 74z" fill={team?.color ?? "rgba(255,255,255,.28)"} />
      <g fill={team?.ink ?? "#fff"}>{cells}</g>
    </svg>
  );
}
