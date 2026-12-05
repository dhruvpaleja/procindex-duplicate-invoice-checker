import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Reveal, Arrow } from "./motion.jsx";

const TOOLS = ["AP ROI calculator", "Bank reconciliation", "DSO calculator", "Early payment discount", "Lien waiver generator", "Pay application calculator", "RFQ template generator", "Three-way match checker"];
const PARTS = [
  ["engine", "src/duplicates.ts", "Pure TypeScript, no dependencies. The same file runs in the page and under Node."],
  ["tests", "12 passing", "node --test, one per pattern plus parsing, tolerance and the paid-twice case."],
  ["page", "Vite + React", "Built on your tokens: IBM Plex, ink, paper, coral, teal and amber."],
];

export default function Ship() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-12%", "8%"]);
  return (
    <section id="ship" ref={ref} className="relative overflow-hidden bg-ink text-paper">
      <motion.img src="./film/s7.webp" srcSet="./film/s7-960.webp 960w, ./film/s7.webp 1536w" sizes="100vw" alt="The same office in the morning, the accountant at her desk with a coffee and a clear queue" loading="lazy"
        style={{ y, objectPosition: "57% 50%" }} className="absolute inset-0 h-[124%] w-full object-cover opacity-80 brightness-[1.15]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#0f0f0f_0%,rgba(15,15,15,.55)_35%,rgba(15,15,15,.8)_75%,#0f0f0f_100%)] lg:bg-[linear-gradient(90deg,#0f0f0f_0%,rgba(15,15,15,.78)_42%,rgba(15,15,15,.15)_100%)]" />
      <div className="grain absolute inset-0" />
      <div className="relative mx-auto max-w-[1240px] px-5 py-24 sm:px-8 sm:py-36">
        <Reveal>
          <p className="font-mono text-[12.5px] text-white/60">8:58 AM</p>
          <h2 className="mt-4 max-w-[900px] text-[clamp(42px,5.8vw,84px)] leading-[0.98] tracking-[-0.05em]">
            <span className="block font-light">Queue clear,</span>
            <span className="block font-bold">nothing paid twice.</span>
          </h2>
          <p className="mt-7 max-w-[560px] text-[17px] leading-[1.55] text-white/75 sm:text-[18.5px]">
            Your Tools page has eight. This would be the ninth, next to the three-way match checker. It's yours free.
          </p>
        </Reveal>

        <Reveal delay={0.08} className="mt-10 overflow-hidden [mask-image:linear-gradient(90deg,#000_80%,transparent)]">
          <div className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-[12.5px] text-white/45">
            {TOOLS.map((t) => <span key={t}>{t}</span>)}
            <span className="text-coral">+ Duplicate invoice checker</span>
          </div>
        </Reveal>

        <dl className="mt-12 max-w-[620px] border-t border-white/15">
          {PARTS.map(([k, v, d], i) => (
            <Reveal key={k} delay={0.06 * i}>
              <div className="grid gap-1 border-b border-white/15 py-4 sm:grid-cols-[90px_190px_1fr] sm:gap-5">
                <dt className="font-mono text-[12px] uppercase tracking-[0.1em] text-white/45 sm:pt-0.5">{k}</dt>
                <dd className="font-mono text-[14.5px] text-paper">{v}</dd>
                <dd className="text-[14.5px] leading-[1.5] text-white/70">{d}</dd>
              </div>
            </Reveal>
          ))}
        </dl>

        <Reveal delay={0.1} className="mt-12 grid gap-3 sm:flex sm:items-center">
          <a href="mailto:chindhru@gmail.com?subject=Duplicate%20invoice%20checker%20for%20ProcIndex" className="flex h-[54px] items-center justify-center gap-2 rounded-full bg-coral px-7 text-[16px] font-medium text-white shadow-[0_16px_34px_-14px_rgba(232,96,79,.9)] transition hover:scale-[1.03] hover:bg-coral-600 active:scale-[.98]">Email Dhruv <Arrow className="h-4 w-4" /></a>
          <a href="https://github.com/dhruvpaleja/procindex-duplicate-invoice-checker" className="flex h-[54px] items-center justify-center rounded-full px-7 text-[16px] font-medium text-white ring-1 ring-white/25 transition hover:bg-white/10 active:scale-[.98]">See the code</a>
        </Reveal>
      </div>
    </section>
  );
}
