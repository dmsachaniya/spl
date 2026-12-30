import { sponsors } from "@/data/sponsors";

/** The confirmed sponsors. Nothing at all until there is one. */
export function Backers() {
  if (!sponsors.length) return null;
  return (
    <div className="backers">
      <p>Backed by</p>
      <ul>
        {sponsors.map((s) => (
          <li key={s.name}>
            {s.url ? <a href={s.url} target="_blank" rel="noreferrer sponsored">{s.name}</a> : s.name}
            <small>{s.role}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
