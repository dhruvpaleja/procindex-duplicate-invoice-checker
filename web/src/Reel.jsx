import { FILM } from "./data.js";
import { Reveal } from "./motion.jsx";

export default function Reel() {
  const items = [...FILM, ...FILM];
  return (
    <section className="relative overflow-hidden bg-ink pb-20 pt-6 text-paper sm:pb-28">
      <Reveal className="mx-auto flex max-w-[1240px] flex-wrap items-end justify-between gap-4 px-5 sm:px-8">
        <h2 className="max-w-[700px] text-[clamp(26px,3vw,40px)] leading-[1.1] tracking-[-0.035em]">
          <span className="font-light">Your month-end night already runs four agents. </span><span className="font-semibold">This is one more check before the 6:00 AM payment run.</span>
        </h2>
        <p className="font-mono text-[12px] text-white/45">Stills from procindex.com</p>
      </Reveal>
      <div className="reel mt-10 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
        <div className="reel-track flex w-max gap-4 pl-4" style={{ animation: "ticker 60s linear infinite" }}>
          {items.map((f, k) => (
            <figure key={k} className="group relative w-[min(74vw,380px)] shrink-0" aria-hidden={k >= FILM.length}>
              <div className="relative aspect-[3/2] overflow-hidden rounded-[12px] ring-1 ring-white/10">
                <img src={`./film/${f.src}-960.webp`} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.05]" style={{ objectPosition: f.pos }} />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(15,15,15,.85))]" />
                <figcaption className="absolute inset-x-4 bottom-3.5">
                  <span className="font-mono text-[12px] text-white/65">{f.time}</span>
                  <span className="mt-0.5 block text-[15px] text-white/95">{f.line}</span>
                </figcaption>
              </div>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
