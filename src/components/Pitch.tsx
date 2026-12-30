"use client";

import { useEffect, useState } from "react";
import { league } from "@/data/league";
import { spots } from "@/data/sponsors";
import { teams } from "@/data/teams";
import { BrandField, useBrand } from "./BrandTry";
import { Headline } from "./Headline";
import { Icon } from "./Icon";
import { Shirt } from "./Shirt";

/** The sponsor page. One name, typed once, goes on the boards, the shirt and the message. */
export function Pitch() {
  const [brand, setBrand] = useBrand();
  const [team, setTeam] = useState(teams[0]);
  const [wants, setWants] = useState<string[]>([]);

  useEffect(() => {
    const asked = teams.find((t) => t.slug === new URLSearchParams(location.search).get("team"));
    if (!asked) return;
    setTeam(asked);
    setWants(["Team shirt"]);
  }, []);

  const toggle = (name: string) => setWants((w) => (w.includes(name) ? w.filter((x) => x !== name) : [...w, name]));

  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const says = String(form.get("message") ?? "").trim();
    const lines = [
      `Hello, I would like to sponsor the ${league.name}.`,
      `Brand: ${brand.trim()}`,
      `From: ${String(form.get("name")).trim()}`,
      wants.length ? `Interested in: ${wants.map((w) => (w === "Team shirt" ? `${w} (${team.name})` : w)).join(", ")}` : "",
      says,
    ].filter(Boolean);
    window.open(`https://wa.me/${league.contact.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
  };

  return (
    <>
      <section className="boards">
        <i className="at" data-shot="boards" />
        <div className="boards-pin">
          <div className="boards-text">
            <Headline as="h1">See your name at the ground</Headline>
            <p>Type your brand. The boundary boards and the towers behind them change as you do.</p>
          </div>
          <BrandField brand={brand} onChange={setBrand} id="brand" />
        </div>
        <i className="at late" data-shot="boards" />
      </section>

      <section className="shirt-sec" id="shirt" data-solid data-tone="light">
        <div className="wrap">
          <div>
            <Headline>On a team’s chest</Headline>
            <p className="lead">Twelve teams, twelve shirts. Pick one.</p>
            <div className="swatches" role="radiogroup" aria-label="Team">
              {teams.map((t) => (
                <label key={t.code} style={{ "--team": t.color, "--team-ink": t.ink } as React.CSSProperties}>
                  <input type="radio" name="team" className="sr" checked={t === team} onChange={() => setTeam(t)} />
                  <span>{t.code}</span>
                </label>
              ))}
            </div>
            <p className="lead"><b>{team.name}</b>{team.sponsor ? `. Taken by ${team.sponsor}.` : ". Open."}</p>
          </div>
          <Shirt team={team} brand={team.sponsor ?? brand} />
        </div>
      </section>

      <section className="spots" id="spots" data-solid data-tone="dark">
        <div className="wrap">
          <Headline>Four ways in</Headline>
          <div className="offers">
            {spots.map((s) => (
              <article key={s.name}>
                <h3>{s.name}</h3>
                <p>{s.text}</p>
                <ul>{s.get.map((g) => <li key={g}>{g}</li>)}</ul>
                <button type="button" className="btn btn-chalk" aria-pressed={wants.includes(s.name)} onClick={() => toggle(s.name)}>
                  {wants.includes(s.name) ? "Added to your message" : "Add to your message"}
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ask" id="ask" data-solid data-tone="dark">
        <div className="wrap">
          <Headline>Talk to the committee</Headline>
          <form onSubmit={send}>
            <label>Brand<input required value={brand} maxLength={24} autoComplete="organization" onChange={(e) => setBrand(e.target.value)} /></label>
            <label>Your name<input required name="name" autoComplete="name" /></label>
            <fieldset>
              <legend>Interested in</legend>
              {spots.map((s) => (
                <label key={s.name}><input type="checkbox" className="sr" checked={wants.includes(s.name)} onChange={() => toggle(s.name)} /><span>{s.name}</span></label>
              ))}
            </fieldset>
            <label className="full">Anything else<textarea name="message" rows={3} /></label>
            <div className="full">
              <button className="btn btn-main">Write it in WhatsApp <Icon name="arrow" /></button>
              <p>This opens WhatsApp with the message ready. Nothing is sent until you press send there{league.contact.email && `, or email ${league.contact.email}`}.</p>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
