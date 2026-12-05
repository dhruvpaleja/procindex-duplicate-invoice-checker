import { AnimatePresence, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { PATTERNS } from "./data.js";
import { Reveal, easeOut } from "./motion.jsx";

function Chip({ text, dim }) {
  return (
    <span className={`relative inline-flex h-[34px] items-center overflow-hidden rounded-[8px] px-3 font-mono text-[13px] ring-1 transition-colors duration-500 ${dim ? "bg-ink text-paper ring-ink" : "bg-white ring-[var(--line-light)]"}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={text} initial={{ y: "100%", opacity: 0, filter: "blur(4px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} exit={{ y: "-100%", opacity: 0, filter: "blur(4px)" }} transition={{ duration: 0.45, ease: easeOut }} className="whitespace-nowrap">{text}</motion.span>
      </AnimatePresence>
    </span>
  );
}

function Row({ p, i }) {
  const ref = useRef(null);
  const inView = useInView(ref, { margin: "-35% 0px -35% 0px" });
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!p.na) return;
    const t = setTimeout(() => setOn(inView), inView ? 500 : 0);
    return () => clearTimeout(t);
  }, [inView]);
  return (
    <Reveal delay={0.04 * (i % 3)}>
      <div ref={ref} onMouseEnter={() => p.na && setOn(true)} className="group grid gap-4 border-t border-[var(--line-light)] py-7 transition-colors sm:grid-cols-[48px_1fr_auto] sm:gap-6 sm:py-8">
        <span className="font-mono text-[13px] text-slate">{p.n}</span>
        <div>
          <h3 className="text-[22px] font-semibold leading-[1.15] tracking-[-0.03em] sm:text-[26px]">{p.label}</h3>
          <p className="mt-2 max-w-[460px] text-[15.5px] leading-[1.5] text-slate">{p.how}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Chip text={on ? p.na : p.a} dim={on} />
            <motion.span animate={{ color: on ? "#3d9b73" : "#a3a3a3" }} className="font-mono text-[15px]">{on ? "=" : "≈"}</motion.span>
            <Chip text={on ? p.nb : p.b} dim={on} />
          </div>
        </div>
        <span className={`flex items-center gap-2 self-start text-[14px] font-medium sm:pt-1.5 ${p.hold ? "text-amber-ink" : "text-teal"}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${p.hold ? "bg-amber" : "bg-teal"}`} />{p.hold ? "Hold before the run" : "Allow, with the reason"}
        </span>
      </div>
    </Reveal>
  );
}

export default function Patterns() {
  return (
    <section id="patterns" className="bg-white px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-slate">Seven patterns</p>
            <h2 className="mt-4 text-[clamp(40px,4.8vw,68px)] leading-[0.98] tracking-[-0.05em]">
              <span className="block font-bold">The same bill</span>
              <span className="block font-light">comes back seven ways.</span>
            </h2>
            <p className="mt-6 max-w-[420px] text-[17px] leading-[1.5] text-slate">An exact-match rule catches the first one. The other six are why duplicate payments still go out in teams that already have a rule.</p>
          </Reveal>
        </div>
        <div className="border-b border-[var(--line-light)]">
          {PATTERNS.map((p, i) => <Row key={p.k} p={p} i={i} />)}
        </div>
      </div>
    </section>
  );
}
