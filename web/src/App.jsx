import { SmoothScroll } from "./motion.jsx";
import Nav from "./Nav.jsx";
import Hero from "./Hero.jsx";
import Reel from "./Reel.jsx";
import Checker from "./Checker.jsx";
import Patterns from "./Patterns.jsx";
import Ship from "./Ship.jsx";

export default function App() {
  return (
    <>
      <SmoothScroll />
      <Nav />
      <main>
        <Hero />
        <Reel />
        <Checker />
        <Patterns />
        <Ship />
      </main>
      <footer className="border-t border-[var(--line-dark)] bg-ink px-5 py-10 text-[13px] text-white/50 sm:px-8">
        <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-4">
          <p>Built for ProcIndex by Dhruv Paleja. Not affiliated with ProcIndex or Cosmoverse, Inc.</p>
          <p>Film stills from procindex.com. Every vendor and amount on this page is fictional.</p>
        </div>
      </footer>
    </>
  );
}
