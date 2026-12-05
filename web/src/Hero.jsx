import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { easeOut, Down } from "./motion.jsx";
import { STORIES } from "./data.js";

function Word({ text }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={text} className="inline-flex whitespace-pre" initial="hidden" animate="show" exit="exit">
        {text.split("").map((ch, k) => (
          <motion.span key={k} className="inline-block whitespace-pre"
            variants={{ hidden: { y: "105%", opacity: 0, filter: "blur(6px)" }, show: { y: 0, opacity: 1, filter: "blur(0px)" }, exit: { y: "-105%", opacity: 0, filter: "blur(6px)", transition: { duration: 0.26, delay: k * 0.006, ease: "easeIn" } } }}
            transition={{ duration: 0.55, delay: k * 0.022, ease: easeOut }}>{ch}</motion.span>
        ))}
      </motion.span>
    </AnimatePresence>
  );
}

function Mark() {
  return <span className="grid h-6 w-6 place-items-center rounded-[6px] bg-paper text-[12px] font-bold text-ink">P</span>;
}

export function AgentCard({ s, compact = false }) {
  const dot = s.tone === "coral" ? "bg-coral" : "bg-amber";
  const ink = s.tone === "coral" ? "text-[#f97468]" : "text-amber";
  return (
    <div className={`rounded-[14px] border border-white/10 bg-[rgba(18,18,18,.78)] text-paper shadow-[0_30px_60px_-24px_rgba(0,0,0,.8)] backdrop-blur-[14px] ${compact ? "p-4" : "p-[18px]"}`}>
      <div className="flex items-center gap-2.5 text-[12.5px] text-white/60">
        <Mark /><span className="font-medium text-white/85">ProcIndex AP agent</span><span className="ml-auto font-mono text-[11.5px]">{s.time}</span>
      </div>
      <div className="mt-3 text-[15px] font-medium tracking-[-0.01em]">{s.full}</div>
      <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[13px]">
        <span className="rounded-[5px] bg-white/[.07] px-1.5 py-0.5">{s.a}</span>
        <span className="text-white/40">≈</span>
        <span className="rounded-[5px] bg-white/[.07] px-1.5 py-0.5">{s.b}</span>
        <span className="ml-auto text-white/85">{s.amount}</span>
      </div>
      <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3 text-[12.5px]">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} style={{ animation: "pulse-dot 1.6s ease-in-out infinite" }} data-anim />
        <span className={ink}>{s.kind}</span><span className="hidden text-white/45 sm:inline">·</span><span className="hidden text-white/60 sm:inline">{s.status}</span>
      </div>
    </div>
  );
}

export default function Hero() {
  const [i, setI] = useState(0);
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const imgS = useTransform(scrollYProgress, [0, 1], [1.06, 1.16]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((v) => v + 1), 2800);
    return () => clearInterval(t);
  }, []);
  const at = (n) => STORIES[((n % STORIES.length) + STORIES.length) % STORIES.length];
  const s = at(i);
  const stack = [2, 1, 0].map((d) => ({ d, n: i - d }));

  return (
    <section id="top" ref={ref} className="relative overflow-hidden bg-ink text-paper">
      {/* their film still */}
      <div className="absolute inset-x-0 top-0 h-[62svh] overflow-hidden sm:inset-0 sm:h-auto">
        <motion.img src="./film/s2.webp" srcSet="./film/s2-960.webp 960w, ./film/s2.webp 1536w" sizes="100vw" alt="An empty site office at night, one monitor still on beside a stack of invoices"
          style={{ y: imgY, scale: imgS, objectPosition: "72% 55%" }} className="h-full w-full object-cover brightness-[1.25] saturate-[1.1]" fetchPriority="high" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,15,15,.6)_0%,rgba(15,15,15,.05)_30%,rgba(15,15,15,.25)_62%,#0f0f0f_100%)] sm:bg-[linear-gradient(90deg,rgba(15,15,15,.92)_0%,rgba(15,15,15,.7)_38%,rgba(15,15,15,.15)_70%),linear-gradient(180deg,rgba(15,15,15,.5)_0%,transparent_25%,transparent_70%,#0f0f0f_100%)]" />
        <div className="grain absolute inset-0" />
      </div>

      {/* mobile: caption sits on the photo, like their own phone layout */}
      <div className="relative z-10 flex h-[62svh] flex-col justify-end px-5 pb-6 sm:hidden">
        <p className="rise font-mono text-[12.5px] text-white/70">2:14 AM</p>
        <p className="rise mt-1 max-w-[300px] text-[16px] leading-[1.35] text-white/90" style={{ animationDelay: ".08s" }}>Four hours to the payment run. Two bills in the tray are the same bill.</p>
      </div>

      <motion.div style={{ y: textY }} className="relative z-10 mx-auto grid max-w-[1240px] gap-10 px-5 pb-16 sm:min-h-[min(900px,100svh)] sm:gap-12 sm:px-8 sm:pb-20 sm:pt-[clamp(150px,20svh,200px)] lg:grid-cols-[1.25fr_.75fr] lg:items-center">
        <div>
          <p className="rise flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.12em] text-white/60">
            <span className="h-1.5 w-1.5 rounded-full bg-teal" />Free tool · runs in your browser
          </p>
          <h1 className="rise mt-5 text-[clamp(44px,5.4vw,84px)] leading-[0.98] tracking-[-0.05em]" style={{ animationDelay: ".06s" }}>
            <span className="block font-light">Pay</span>
            <span className="relative block h-[1.06em] overflow-hidden whitespace-nowrap text-[0.84em] font-bold sm:text-[1em]" aria-live="polite"><Word text={s.vendor} /></span>
            <span className="block font-light">once, not <span className="relative inline-block text-white/55">twice
              <motion.span aria-hidden className="absolute left-[-2%] top-[54%] h-[0.07em] w-[104%] origin-left rounded-full bg-coral"
                initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8, delay: 0.9, ease: easeOut }} /></span>.</span>
          </h1>
          <p className="rise mt-7 max-w-[540px] text-[17px] leading-[1.5] text-white/75 sm:text-[18.5px]" style={{ animationDelay: ".14s" }}>
            Paste your AP bill register. Seven checks find the invoice that's already in there under a new number, a second vendor record or a typo, and say which copy to hold.
          </p>
          <div className="rise mt-9 grid gap-3 sm:flex sm:items-center" style={{ animationDelay: ".22s" }}>
            <a href="#check" className="flex h-[54px] items-center justify-center gap-2 rounded-full bg-coral px-7 text-[16px] font-medium text-white shadow-[0_16px_34px_-14px_rgba(232,96,79,.9)] transition hover:scale-[1.03] hover:bg-coral-600 active:scale-[.98] sm:h-[50px]">Check a register <Down className="h-4 w-4" /></a>
            <a href="#patterns" className="flex h-[54px] items-center justify-center rounded-full px-7 text-[16px] font-medium text-white ring-1 ring-white/25 transition hover:bg-white/10 active:scale-[.98] sm:h-[50px]">See the seven patterns</a>
          </div>
        </div>

        {/* live agent stack (desktop) */}
        <div className="relative hidden h-[420px] lg:block" aria-hidden>
          <AnimatePresence initial={false}>
            {stack.map(({ d, n }) => (
              <motion.div key={n} className="absolute inset-x-0 top-[200px]"
                initial={{ opacity: 0, y: 70, filter: "blur(8px)", scale: 0.96 }}
                animate={{ opacity: d === 0 ? 1 : d === 1 ? 0.5 : 0.2, y: -d * 96, scale: 1 - d * 0.045, filter: d === 0 ? "blur(0px)" : `blur(${d}px)` }}
                exit={{ opacity: 0, y: -300, filter: "blur(6px)" }}
                transition={{ duration: 0.8, ease: easeOut }} style={{ zIndex: 10 - d }}>
                <AgentCard s={at(n)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* mobile and tablet: one live card */}
        <div className="relative h-[150px] sm:max-w-[440px] lg:hidden" aria-hidden>
          <AnimatePresence initial={false}>
            <motion.div key={i} className="absolute inset-x-0 top-0" initial={{ opacity: 0, y: 24, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -24, filter: "blur(6px)" }} transition={{ duration: 0.6, ease: easeOut }}>
              <AgentCard s={s} compact />
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      <motion.div style={{ opacity: fade }} className="pointer-events-none absolute bottom-10 right-8 z-10 hidden text-right lg:block">
        <p className="font-mono text-[12.5px] text-white/60">2:14 AM</p>
        <p className="mt-1 max-w-[320px] text-[15px] leading-[1.4] text-white/85">Four hours to the payment run. Two bills in the tray are the same bill.</p>
      </motion.div>
    </section>
  );
}
