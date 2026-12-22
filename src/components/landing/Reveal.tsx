import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";

/* Scroll-reveal system (see the animation section in src/styles.css).

   Usage:
   - <Reveal delay={1}>...</Reveal> wraps any block; it fades/rises once
     when it enters the viewport. delay is a stagger step (0-5, 70ms each).
   - Or put data-reveal on any element, and data-reveal-group on a parent
     whose direct children should stagger in. RevealManager (mounted once
     in __root) observes those, plus every <section> inside #main-content
     below the first one, so marketing pages animate with no per-page code.
   - Add data-no-reveal to a section to opt it out of the automatic pass.

   Content is never hidden without JS: the hidden state only applies under
   html.qs-js, which is set here before anything is observed. Reduced
   motion reveals everything immediately. */

const REVEAL_SELECTOR = "[data-reveal], .qs-reveal";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function revealNow(el: Element) {
  el.classList.add("is-revealed");
}

let sharedObserver: IntersectionObserver | null = null;

function getObserver() {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            revealNow(entry.target);
            sharedObserver?.unobserve(entry.target);
          }
        }
      },
      // Fire when the top of the element is comfortably inside the
      // viewport, not the instant its first pixel peeks in.
      { threshold: 0, rootMargin: "0px 0px -10% 0px" },
    );
  }
  return sharedObserver;
}

function observe(el: Element) {
  if (el.classList.contains("is-revealed") || el.hasAttribute("data-reveal-observed")) return;
  el.setAttribute("data-reveal-observed", "");
  el.classList.add("qs-reveal");
  // Already on screen (or reduced motion): show it now instead of
  // flashing it hidden and animating it back in.
  const rect = el.getBoundingClientRect();
  if (prefersReducedMotion() || rect.top < window.innerHeight * 0.92) {
    revealNow(el);
    return;
  }
  getObserver().observe(el);
}

function scan() {
  document.documentElement.classList.add("qs-js");
  document.querySelectorAll(REVEAL_SELECTOR).forEach(observe);
  // Stagger groups: children reveal in sequence.
  document.querySelectorAll("[data-reveal-group]").forEach((group) => {
    Array.from(group.children).forEach((child, i) => {
      child.classList.add(`qs-reveal-delay-${Math.min(i, 5)}`);
      observe(child);
    });
  });
  // Automatic pass: marketing sections below the first (hero) section.
  const sections = document.querySelectorAll("#main-content section");
  sections.forEach((section, i) => {
    if (i === 0) return;
    if (section.hasAttribute("data-no-reveal")) return;
    if (section.parentElement?.closest("section")) return;
    observe(section);
  });
}

/** Mount once in the root route. Re-scans on navigation and when new
 *  content is added to the page. Renders nothing. */
export function RevealManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    let raf = 0;
    let mutations: MutationObserver | null = null;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(scan);
    };
    // Defer the initial DOM mutation pass and observer until React finishes
    // hydrating streamed/lazy route boundaries so added classes/attributes
    // (qs-reveal, is-revealed, data-reveal-observed) never trigger hydration
    // mismatches. Content remains visible until scan() adds html.qs-js.
    const start = () => {
      schedule();
      mutations = new MutationObserver(schedule);
      mutations.observe(document.body, { childList: true, subtree: true });
    };
    const timer = window.setTimeout(start, 650);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      mutations?.disconnect();
    };
  }, [pathname]);

  return null;
}

/** Wrapper for one-off reveals. delay = stagger step 0-5 (70ms each). */
export function Reveal({
  children,
  className = "",
  delay = 0,
  style,
}: {
  children: ReactNode;
  className?: string;
  delay?: 0 | 1 | 2 | 3 | 4 | 5;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) {
      document.documentElement.classList.add("qs-js");
      observe(ref.current);
    }
  }, []);

  return (
    <div ref={ref} className={`qs-reveal qs-reveal-delay-${delay} ${className}`} style={style}>
      {children}
    </div>
  );
}
