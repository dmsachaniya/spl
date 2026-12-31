# Society Premier League

The website of the tournament: a floodlit 3D ground ringed by twelve towers, one for each team, whose windows spell things out.

```
npm install
npm run dev      # http://localhost:3100
npm run demo     # the same, with made-up scores, to see it mid-tournament
npm test         # fixtures, points table, net run rate, knockouts
npm run build
```

## Filling it in

Everything the committee decides is in `src/data`.

| File | What is in it |
| --- | --- |
| `league.ts` | First Saturday, the five weekend slots, semi-finals and final, the two grounds, overs, WhatsApp number, email, Instagram |
| `draw.ts` | Who plays whom each weekend |
| `teams.ts` | The twelve teams: name, two-letter code, group, colour, who leads it, captain, squad, shirt sponsor. A place marked `open: true` has no team yet: give it a name, slug, code and leads, and take `open` away |
| `results.ts` | One line per finished match. The table, net run rate, semi-finals and final follow from it |
| `sponsors.ts` | Confirmed sponsors (they go on the boundary boards at once) and what is on offer |

The weekend times and the two grounds are real. The groups, the draw, the semi-final and final dates, the overs and the sponsor offers are **samples**, and five of the twelve places are still open. When they are real, set `draft: false` in `league.ts`: that removes the "Sample details" note and lets search engines in. Until then `robots.txt` keeps them out.

Set `NEXT_PUBLIC_SITE_URL` to the site's address when deploying, for share links and the sitemap.

## How the 3D ground works

- `src/stage/scene.ts` puts it together and draws each frame. `shots.ts` holds the camera positions.
- A page asks for a camera position with `data-shot="hero"` on a section, and `director.ts` moves between them as the page scrolls. `data-solid` marks a section that covers the ground, so drawing stops behind it.
- `wall.ts` is the windows: one small picture, 14 windows by 26 floors for each tower.
- `ground.ts` is the turf, pitch, rope and boards; `stand.ts` the seats, people and trees; `shadows.ts` the four floodlight shadows.
- It lowers its own resolution on slow machines, stands still when the visitor asks for reduced motion, and falls back to `public/ground.webp` without WebGL.
