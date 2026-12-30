import type { Team } from "@/data/teams";

/** A match shirt in a team's colours, with a brand across the chest. */
export function Shirt({ team, brand }: { team: Team; brand: string }) {
  const text = brand.trim() || "Your brand";
  // Wide names get smaller so they stay between the side panels.
  const size = Math.min(62, 430 / Math.max(5, text.length));
  return (
    <svg className="shirt" viewBox="0 0 520 560" role="img" aria-label={`${team.name} shirt with ${text} on the chest`}>
      <defs>
        <linearGradient id="shirt-light" x1="0" x2="1" y1="0" y2="0.25">
          <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
        <clipPath id="shirt-shape">
          <path d="M178 26C206 58 314 58 342 26l64 22c24 9 38 24 48 48l58 128-84 40-36-66c-4 100 0 230 6 332-86 22-190 22-276 0 6-102 10-232 6-332l-36 66-84-40L66 96c10-24 24-39 48-48z" />
        </clipPath>
      </defs>
      <g clipPath="url(#shirt-shape)">
        <rect width="520" height="560" fill={team.color} style={{ transition: "fill .4s" }} />
        {/* Side panels and cuffs */}
        <path d="M100 190h52c-8 120-6 240 6 370H60zM420 190h-52c8 120 6 240-6 370h98z" fill="#070b2b" />
        <path d="M0 196l100 50-10 36L-10 232zM520 196l-100 50 10 36 100-50z" fill="#070b2b" />
        {/* Shoulder windows, from the towers */}
        <g fill={team.ink} opacity="0.85">
          {Array.from({ length: 14 }, (_, i) => (i < 5 || i > 8) && <rect key={i} x={112 + i * 22} y={i < 7 ? 128 - i * 4 : 76 + i * 4} width="14" height="20" opacity={(i * 7) % 5 < 3 ? 1 : 0.25} />)}
        </g>
        <path d="M178 26C206 58 314 58 342 26" fill="none" stroke="#070b2b" strokeWidth="26" />
        <path d="M260 58v66" stroke="#070b2b" strokeWidth="10" />
        <rect width="520" height="560" fill="url(#shirt-light)" />
        <path d="M150 300c26 30 30 90 14 150M372 280c-20 40-22 100-8 160" fill="none" stroke="#000" strokeOpacity="0.14" strokeWidth="14" strokeLinecap="round" />
      </g>
      <text x="260" y={232 + size * 0.34} textAnchor="middle" fontSize={size} fill={team.ink} className="shirt-text">{text}</text>
      <text x="260" y="420" textAnchor="middle" fontSize="150" fill={team.ink} className="shirt-text" opacity="0.94">{team.code}</text>
    </svg>
  );
}
