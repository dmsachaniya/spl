"use client";

import { useEffect, useState } from "react";
import { director } from "@/stage/director";

const KEY = "spl-brand";

/** The brand being tried, kept between pages in this tab. */
export function useBrand() {
  const [brand, set] = useState("");
  useEffect(() => {
    let kept = "";
    try {
      kept = sessionStorage.getItem(KEY) ?? "";
    } catch {}
    set(kept || director.brand);
    if (kept !== director.brand) director.setBrand(kept);
  }, []);
  const setBrand = (name: string) => {
    set(name);
    director.setBrand(name);
    try {
      sessionStorage.setItem(KEY, name);
    } catch {}
  };
  return [brand, setBrand] as const;
}

export function BrandField({ brand, onChange, id }: { brand: string; onChange: (v: string) => void; id: string }) {
  return (
    <div className="brand-field">
      <label htmlFor={id}>Your brand’s name</label>
      <input id={id} value={brand} maxLength={24} autoComplete="organization" spellCheck={false} placeholder="Type it here" onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function BrandTry() {
  const [brand, setBrand] = useBrand();
  return <BrandField brand={brand} onChange={setBrand} id="brand-home" />;
}
