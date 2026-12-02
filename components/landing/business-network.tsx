// Landing hero image (direction B, Dec 2026): the Ventti bag as an orange sun in the middle, connected
// to the kinds of business it runs. Scales with its container (percent positions over a 360×330 grid).
// Motion: lines draw in, chips fade in, the rings breathe (all CSS, off with reduced motion).
import { BrandMark } from "@/components/brand-logo";

type Style = React.CSSProperties & Record<`--${string}`, string | number>;

const W = 360, H = 330, CX = 180, CY = 165;
const NODES: { label: string; x: number; y: number }[] = [
  { label: "Restaurante", x: 70,  y: 40 },
  { label: "Tienda",      x: 296, y: 40 },
  { label: "Almacén",     x: 44,  y: 168 },
  { label: "Colectivo",   x: 314, y: 168 },
  { label: "Ferretería",  x: 92,  y: 296 },
  { label: "Cafetería",   x: 276, y: 296 },
];
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export default function BusinessNetwork({ className = "" }: { className?: string }) {
  return (
    <div className={`relative mx-auto aspect-[360/330] w-full max-w-[440px] ${className}`}
      role="img" aria-label="ventti al centro, conectado con restaurantes, tiendas, almacenes, colectivos, ferreterías y cafeterías">
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <circle cx={CX} cy={CY} r={112} className="sun-ring fill-none stroke-brand/20" strokeWidth={1.5} style={{ "--d": "0.6s" } as Style} />
        <circle cx={CX} cy={CY} r={80} className="sun-ring fill-none stroke-brand/35" strokeWidth={1.5} />
        {NODES.map((n, i) => (
          <line key={n.label} x1={CX} y1={CY} x2={n.x} y2={n.y} pathLength={1} strokeWidth={1.6}
            className="nx-line stroke-brand-accent/50" style={{ "--d": `${0.2 + i * 0.08}s` } as Style} />
        ))}
      </svg>

      {/* the sun: the bag on a warm orange disc */}
      <div aria-hidden className="nx-fade absolute left-1/2 top-1/2 grid w-[29%] -translate-x-1/2 -translate-y-1/2 aspect-square place-items-center rounded-full border-[3px] border-white
                                  bg-radial-[at_35%_30%] from-orange-300 via-orange-500 to-brand shadow-[0_14px_30px_-12px_rgba(194,65,12,0.55)]">
        <BrandMark className="w-[64%]" color="#fff" accent="#1E3A8A" />
      </div>

      {NODES.map((n, i) => (
        <span key={n.label} aria-hidden
          className="nx-fade absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-paper-line bg-white px-3 py-1.5 text-[13px] font-bold text-brand-deep sm:text-sm"
          style={{ left: pct(n.x, W), top: pct(n.y, H), "--d": `${0.5 + i * 0.08}s` } as Style}>
          {n.label}
        </span>
      ))}
    </div>
  );
}
