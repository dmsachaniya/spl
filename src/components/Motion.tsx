"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

/** Smooth scrolling, and the scroll-driven movement that any page can ask for by attribute. */
export function Motion() {
  const path = usePathname();
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const l = new Lenis({ lerp: 0.11, anchors: true });
    lenis.current = l;
    l.on("scroll", ScrollTrigger.update);
    const run = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(run);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(run);
      l.destroy();
      lenis.current = null;
    };
  }, []);

  useEffect(() => {
    if (!location.hash) {
      lenis.current?.scrollTo(0, { immediate: true, force: true });
    }
    lenis.current?.resize();
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>("[data-headline]").forEach((el) => {
        gsap.from(el.querySelectorAll(".w > span"), {
          yPercent: 112,
          "--w": 125,
          duration: 1.05,
          ease: "expo.out",
          stagger: 0.07,
          scrollTrigger: { trigger: el, start: "top 88%" },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-stagger]").forEach((el) => {
        gsap.from(el.children, {
          y: 46,
          autoAlpha: 0,
          duration: 0.8,
          ease: "expo.out",
          stagger: 0.06,
          scrollTrigger: { trigger: el, start: "top 86%" },
        });
      });

      // A solid section arrives as the ball: a small circle that grows past the window.
      gsap.utils.toArray<HTMLElement>("[data-ball]").forEach((el) => {
        const set = (p: number) => {
          const r = Math.max(innerWidth * 0.3, 190) * Math.pow(60, p * p);
          el.style.clipPath = p >= 0.995 ? "none" : `circle(${r}px at 50% ${r}px)`;
        };
        ScrollTrigger.create({
          trigger: el,
          start: "top bottom",
          end: "top top",
          onUpdate: (s) => set(s.progress),
          onRefresh: (s) => set(s.progress),
        });
        const seam = el.querySelector("[data-seam]");
        if (seam) gsap.fromTo(seam, { strokeDashoffset: 420 }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      });

      gsap.utils.toArray<HTMLElement>("[data-draw]").forEach((el) => {
        const lines = el.querySelectorAll<HTMLElement>("[data-line]");
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 72%", end: "bottom 78%", scrub: 0.6 } });
        lines.forEach((line) => tl.fromTo(line, { "--drawn": 0 }, { "--drawn": 1, ease: "none" }, Number(line.dataset.line)));
      });

      gsap.utils.toArray<HTMLElement>("[data-drift]").forEach((el) => {
        const by = Number(el.dataset.drift);
        gsap.fromTo(el, { xPercent: by }, { xPercent: -by, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      });
      return () => {
        document.querySelectorAll<HTMLElement>("[data-ball]").forEach((el) => (el.style.clipPath = ""));
      };
    });
    const late = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => {
      clearTimeout(late);
      mm.revert();
    };
  }, [path]);

  return null;
}
