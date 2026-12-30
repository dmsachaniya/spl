import { dot } from "@/stage/glyphs";

/** Characters made of lit windows, like the ones on the towers. */
export function Dots({ text, className = "" }: { text: string; className?: string }) {
  const chars = [...text];
  const w = chars.length * 6 - 1;
  const cells = [];
  for (let c = 0; c < chars.length; c++) {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 5; x++) {
        cells.push(<rect key={`${c}-${x}-${y}`} x={(c * 6 + x) * 10 + 0.8} y={y * 13 + 0.8} width="8.4" height="11.4" data-on={dot(chars[c], x, y) || undefined} />);
      }
    }
  }
  return (
    <svg className={`dots ${className}`} viewBox={`0 0 ${w * 10} 91`} aria-hidden="true">
      {cells}
    </svg>
  );
}
