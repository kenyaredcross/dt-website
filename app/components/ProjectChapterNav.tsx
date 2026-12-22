"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export interface ChapterLink {
  id: string;
  num: string;
  label: string;
}

/**
 * Sticky "On this page" index for a project page. Highlights the chapter in
 * view and reveals `.rv` elements inside `.pj` as they scroll in.
 */
export default function ProjectChapterNav({ items }: { items: ChapterLink[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const sections = items
      .map((it) => document.getElementById(it.id))
      .filter((el): el is HTMLElement => !!el);

    // A chapter counts as active once its top passes 35% of the viewport.
    const spy = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) {
          visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          setActive(visible[0].target.id);
        } else if (sections[0] && sections[0].getBoundingClientRect().top > window.innerHeight * 0.45) {
          // Scrolled back above the first chapter: highlight it, not the last one seen.
          setActive(items[0].id);
        }
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    sections.forEach((s) => spy.observe(s));

    const reveal = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); reveal.unobserve(e.target); }
      }),
      { threshold: 0.12 },
    );
    document.querySelectorAll(".pj .rv").forEach((el) => reveal.observe(el));

    return () => { spy.disconnect(); reveal.disconnect(); };
  }, [items]);

  return (
    <nav className="pj-toc" aria-label="On this page">
      <span className="pj-toc-lbl">On this page</span>
      <ol>
        {items.map((it) => (
          <li key={it.id}>
            <a href={`#${it.id}`} className={active === it.id ? "on" : ""} aria-current={active === it.id ? "true" : undefined}>
              <span>{it.num}</span>{it.label}
            </a>
          </li>
        ))}
      </ol>
      <Link className="pj-toc-back" href="/projects">All projects</Link>
    </nav>
  );
}
