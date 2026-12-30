"use client";

import { dayMonth, weekday } from "@/lib/format";
import type { Fixture } from "@/lib/schedule";
import { useNow } from "@/lib/useNow";
import { MatchRow } from "./MatchRow";

export function MatchList({ list, dated = false }: { list: Fixture[]; dated?: boolean }) {
  const now = useNow(30_000);
  return (
    <ul className="rows">
      {list.map((f) => <MatchRow key={f.no} f={f} now={now} day={dated ? `${weekday(f.start)} ${dayMonth(f.start)}` : undefined} />)}
    </ul>
  );
}
