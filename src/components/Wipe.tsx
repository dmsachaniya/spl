"use client";

import gsap from "gsap";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Moving between pages: a ball grows from where you clicked until it fills the
 * window, the page changes behind it, and it opens again from the middle.
 */
export function Wipe() {
  const router = useRouter();
  const path = usePathname();
  const cover = useRef<HTMLDivElement>(null);
  const covering = useRef(false);

  useEffect(() => {
    const el = cover.current;
    if (!el) return;
    let rescue: ReturnType<typeof setTimeout>;
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin || a.pathname === location.pathname) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      e.preventDefault();
      e.stopPropagation();
      if (covering.current) return;
      covering.current = true;
      const to = a.pathname + a.search + a.hash;
      router.prefetch(to);
      // A click from the keyboard has no position; start from the link itself.
      const box = a.getBoundingClientRect();
      const x = e.clientX || box.left + box.width / 2;
      const y = e.clientY || box.top + box.height / 2;
      const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const c = { r: 0 };
      gsap.set(el, { visibility: "visible" });
      gsap.to(c, {
        r: far + 4,
        duration: 0.55,
        ease: "power3.in",
        onUpdate: () => void (el.style.clipPath = `circle(${c.r}px at ${x}px ${y}px)`),
        onComplete: () => router.push(to),
      });
      rescue = setTimeout(() => {
        // The page never came; do it the plain way.
        if (covering.current) location.href = to;
      }, 9000);
    };
    window.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("click", click, true);
      clearTimeout(rescue);
    };
  }, [router]);

  useEffect(() => {
    const el = cover.current;
    if (!el || !covering.current) return;
    covering.current = false;
    const c = { r: 0 };
    const far = Math.hypot(innerWidth, innerHeight) / 2 + 4;
    const tween = gsap.to(c, {
      r: far,
      delay: 0.12,
      duration: 0.75,
      ease: "power3.inOut",
      onUpdate: () => {
        // A hole that opens from the middle.
        const m = `radial-gradient(circle at 50% 50%, transparent ${c.r}px, #000 ${c.r + 1}px)`;
        el.style.clipPath = "none";
        el.style.maskImage = m;
      },
      onComplete: () => {
        gsap.set(el, { visibility: "hidden" });
        el.style.maskImage = "";
        el.style.clipPath = "";
      },
    });
    return () => {
      tween.progress(1);
    };
  }, [path]);

  return (
    <div className="wipe" ref={cover} aria-hidden="true">
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
        <path d="M-50 300C250 480 750 480 1050 300M-50 360C250 540 750 540 1050 360" />
      </svg>
    </div>
  );
}
