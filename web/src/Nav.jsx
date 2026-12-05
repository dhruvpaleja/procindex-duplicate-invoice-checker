import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useState } from "react";

export default function Nav() {
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setSolid(v > 40));
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="bg-ink px-4 py-1.5 text-center font-mono text-[11px] tracking-[0.02em] text-white/60">
        A concept tool for ProcIndex by Dhruv Paleja <span className="hidden sm:inline">· not affiliated · every vendor here is fictional</span>
      </div>
      <motion.nav animate={{ backgroundColor: solid ? "rgba(15,15,15,0.86)" : "rgba(15,15,15,0)", borderColor: solid ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0)" }}
        transition={{ duration: 0.3 }} className="border-b backdrop-blur-[10px]">
        <div className="mx-auto flex h-[58px] max-w-[1240px] items-center justify-between px-5 text-white sm:px-8">
          <a href="#top" className="flex items-baseline gap-2">
            <span className="text-[17px] font-semibold tracking-[-0.02em]">ProcIndex</span>
            <span className="hidden font-mono text-[12px] text-white/45 sm:inline">/ tools / duplicate-invoice-checker</span>
          </a>
          <div className="flex items-center gap-1 text-[13.5px]">
            <a href="#check" className="hidden rounded-full px-3 py-2 text-white/75 transition hover:text-white md:block">Check a register</a>
            <a href="#patterns" className="hidden rounded-full px-3 py-2 text-white/75 transition hover:text-white md:block">Seven patterns</a>
            <a href="#ship" className="hidden rounded-full px-3 py-2 text-white/75 transition hover:text-white md:block">Ship it</a>
            <a href="#check" className="ml-2 rounded-full bg-white px-4 py-2 font-medium text-ink transition hover:scale-[1.03] active:scale-[.98]">Try it</a>
          </div>
        </div>
      </motion.nav>
    </header>
  );
}
