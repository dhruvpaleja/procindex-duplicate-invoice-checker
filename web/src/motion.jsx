import { animate, motion, useInView, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useRef } from "react";
import Lenis from "lenis";

export const easeOut = [0.22, 1, 0.36, 1];

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.1 });
    let id = 0;
    const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
    id = requestAnimationFrame(raf);
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      const href = a?.getAttribute("href");
      if (!a || !href || href === "#") return;
      const el = document.querySelector(href);
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -64 }); }
    };
    document.addEventListener("click", onClick);
    window.__lenis = lenis;
    return () => { cancelAnimationFrame(id); lenis.destroy(); document.removeEventListener("click", onClick); };
  }, []);
  return null;
}

/** Blur-and-rise reveal on scroll. */
export function Reveal({ children, delay = 0, className = "", y = 18, as = "div" }) {
  const M = motion[as];
  return (
    <M className={className} initial={{ opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }} viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 1, delay, ease: easeOut }}>
      {children}
    </M>
  );
}

/** Money that rolls to its new value. */
export function Money({ cents, className = "" }) {
  const mv = useMotionValue(cents);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const text = useTransform(mv, (v) => "$" + (Math.round(v) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  useEffect(() => {
    if (!inView) { mv.set(0); return; }
    const c = animate(mv, cents, { duration: 0.9, ease: easeOut });
    return () => c.stop();
  }, [cents, inView]);
  return <motion.span ref={ref} className={`tnum ${className}`}>{text}</motion.span>;
}

export function Arrow({ className = "" }) {
  return <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
export function Down({ className = "" }) {
  return <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M8 3v10M4 9l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
