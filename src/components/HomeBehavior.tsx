"use client";
import { useEffect } from "react";

// Same behaviour as the HTML prototype's app.js: mobile menu, showcase tabs, scroll reveal.
export default function HomeBehavior() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      // The header survives client navigation, so choosing a link must close the menu and release the scroll lock.
      if (el.closest(".nav.open a")) {
        document.body.classList.remove("nav-open");
        document.querySelector(".nav")?.classList.remove("open");
        document.querySelector(".nav [data-menu]")?.setAttribute("aria-expanded", "false");
        return;
      }
      const c = el.closest<HTMLElement>("[data-menu],[data-tab]");
      if (!c) return;
      if (c.matches("[data-menu]")) {
        document.body.classList.toggle("nav-open");
        const open = document.querySelector(".nav")?.classList.toggle("open") ?? false;
        c.setAttribute("aria-expanded", String(open));
      }
      if (c.dataset.tab) {
        const p = c.closest<HTMLElement>("[data-tabs]");
        if (!p) return;
        p.querySelectorAll<HTMLElement>("[role=tab]").forEach((b) =>
          b.setAttribute("aria-selected", String(b === c))
        );
        p.querySelectorAll<HTMLElement>(".tp").forEach((x) => (x.hidden = x.id !== c.dataset.tab));
      }
    };
    document.addEventListener("click", onClick);
    const els = document.querySelectorAll(".rv");
    let io: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io!.unobserve(e.target); } }),
        { threshold: 0.15 }
      );
      els.forEach((x) => io!.observe(x));
    } else els.forEach((x) => x.classList.add("in"));
    return () => { document.removeEventListener("click", onClick); io?.disconnect(); };
  }, []);
  return null;
}
