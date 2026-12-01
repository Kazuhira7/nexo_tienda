import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SALES } from "@/lib/site";
import { BRAND } from "@/lib/brand";

const C = BRAND.colors;

// Link preview card (WhatsApp, Facebook, Instagram…) on the brand orange. Rendered once at build time.
export const alt = `${BRAND.name}: el sistema de tu negocio, sin complicaciones. Ventas, inventario y caja en Nicaragua`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Satori needs plain <path>s inside <svg> (no components)
function Bag({ size, main, accent }: { size: number; main: string; accent: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512">
      {BRAND.mark.map((m, i) => {
        const color = m.tone === "accent" ? accent : main;
        return (
          <path key={i} d={m.d} fill={m.fill ? color : "none"} stroke={m.stroke ? color : "none"}
            strokeWidth={m.stroke} strokeLinecap="round" strokeLinejoin="round" />
        );
      })}
    </svg>
  );
}

export default async function OpengraphImage() {
  // process.cwd() is the project root; fonts are OFL (assets/fonts)
  const [display, jakarta] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/Unbounded-SemiBold.woff")),
    readFile(join(process.cwd(), "assets/fonts/PlusJakartaSans-Medium.ttf")),
  ]);

  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", padding: "60px 72px", color: "white", fontFamily: "Jakarta",
        backgroundColor: C.primary,
        backgroundImage: `radial-gradient(55% 70% at 8% 0%, rgba(255,237,213,0.35) 0%, rgba(255,237,213,0) 70%), linear-gradient(160deg, #F97316 0%, ${C.primary} 40%, ${C.cta} 75%, #9A3412 100%)`,
      }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, marginRight: 16, borderRadius: 15,
              backgroundImage: `linear-gradient(150deg, ${C.light} 0%, ${C.primary} 55%, ${C.cta} 100%)`,
              boxShadow: "0 0 0 2px rgba(255,255,255,0.45)",
            }}>
              <Bag size={64} main="#fff" accent={C.accent} />
            </div>
            <span style={{ fontFamily: "Brand", fontSize: 50, letterSpacing: -2 }}>{BRAND.name}</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", flexWrap: "wrap", fontFamily: "Brand", fontSize: 58, lineHeight: 1.08, letterSpacing: -2, maxWidth: 760 }}>
              <span>El sistema de tu negocio,&nbsp;</span>
              <span style={{ color: C.deep }}>sin complicaciones.</span>
            </div>
            <div style={{ display: "flex", marginTop: 20, fontSize: 28, color: "rgba(255,255,255,0.92)" }}>
              Ventas, inventario y caja · Hecho en Nicaragua
            </div>
          </div>

          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", backgroundColor: "white", color: "#9A3412", borderRadius: 12, padding: "14px 26px", fontFamily: "Brand", fontSize: 24 }}>
              {`Prueba ${SALES.trialDays} días gratis`}
            </div>
          </div>
        </div>

        {/* The orange sun from the landing: pulsing rings around the bag */}
        <div style={{ display: "flex", alignItems: "center", paddingLeft: 24 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 300, height: 300, borderRadius: 9999, border: "2px solid rgba(255,255,255,0.22)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 236, height: 236, borderRadius: 9999, border: "2px solid rgba(255,255,255,0.4)" }}>
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "center", width: 180, height: 180, borderRadius: 9999,
                backgroundImage: "radial-gradient(circle at 35% 30%, #FFEDD5 0%, #FDBA74 30%, #F97316 70%, #EA580C 100%)",
                boxShadow: "0 18px 60px rgba(124,45,18,0.55)",
              }}>
                <Bag size={110} main="#fff" accent={C.accent} />
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Brand", data: display, weight: 600, style: "normal" },
        { name: "Jakarta", data: jakarta, weight: 500, style: "normal" },
      ],
    }
  );
}
