import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SALES } from "@/lib/site";
import { BRAND } from "@/lib/brand";

const C = BRAND.colors;

// Link preview card (WhatsApp, Facebook, Instagram…): flat brand orange + the printed ticket, like the landing hero.
// Rendered once at build time. Fonts: Schibsted Grotesk static TTFs in assets/fonts (OFL).
export const alt = `${BRAND.name}: tu negocio, cuadrado al centavo. Ventas, inventario y caja, hecho en Nicaragua`;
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

const TICKET = [["2 Churrasco", "C$760.00"], ["2 Fresco de cacao", "C$100.00"], ["1 Tres leches", "C$90.00"]];

export default async function OpengraphImage() {
  // process.cwd() is the project root
  const [bold, medium] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/SchibstedGrotesk-ExtraBold.ttf")),
    readFile(join(process.cwd(), "assets/fonts/SchibstedGrotesk-Medium.ttf")),
  ]);

  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", padding: "56px 72px", color: "white", fontFamily: "Schibsted",
        backgroundColor: C.surface, backgroundImage: `linear-gradient(180deg, ${C.surface} 0%, ${C.cta} 100%)`,
      }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, marginRight: 16, borderRadius: 15,
              backgroundImage: `linear-gradient(150deg, ${C.light} 0%, ${C.primary} 55%, ${C.cta} 100%)`,
              border: "3px solid rgba(255,255,255,0.7)",
            }}>
              <Bag size={58} main="#fff" accent={C.accent} />
            </div>
            <span style={{ fontWeight: 800, fontSize: 54, letterSpacing: -2 }}>{BRAND.name}</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", flexWrap: "wrap", fontWeight: 800, fontSize: 76, lineHeight: 1.0, letterSpacing: -3, maxWidth: 640 }}>
              <span>Tu negocio, cuadrado&nbsp;</span>
              <span style={{ color: C.deep }}>al centavo.</span>
            </div>
            <div style={{ display: "flex", marginTop: 22, fontSize: 28, fontWeight: 500 }}>
              Ventas, inventario y caja · Hecho en Nicaragua
            </div>
          </div>

          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", backgroundColor: "white", color: C.ember, borderRadius: 10, padding: "14px 26px", fontWeight: 800, fontSize: 26 }}>
              {`Prueba ${SALES.trialDays} días gratis`}
            </div>
          </div>
        </div>

        {/* The printed ticket from the landing hero */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 360, marginLeft: 24 }}>
          <div style={{ display: "flex", width: 380, height: 16, borderRadius: 8, backgroundColor: C.deep }} />
          <div style={{
            display: "flex", flexDirection: "column", width: 340, marginTop: -6, backgroundColor: "white", color: "#1C1917",
            padding: "26px 26px 30px", fontSize: 20, fontWeight: 500,
          }}>
            <div style={{ display: "flex", justifyContent: "center", color: C.ember, fontWeight: 800, fontSize: 14, letterSpacing: 1.5, whiteSpace: "nowrap" }}>RESTAURANTE EL GÜEGÜENSE</div>
            <div style={{ display: "flex", justifyContent: "center", color: "#57534E", fontSize: 16, marginTop: 4 }}>Mesa 4 · Orden #128 · 12:42</div>
            <div style={{ display: "flex", borderTop: "2px dashed #D6D3D1", margin: "16px 0" }} />
            {TICKET.map(([label, value]) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0" }}>
                <span>{label}</span><span style={{ fontWeight: 800 }}>{value}</span>
              </div>
            ))}
            <div style={{ display: "flex", borderTop: "2px dashed #D6D3D1", margin: "16px 0" }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: 3 }}>TOTAL</span>
              <span style={{ fontSize: 34, fontWeight: 800, color: C.deep }}>C$950.00</span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Schibsted", data: bold, weight: 800, style: "normal" },
        { name: "Schibsted", data: medium, weight: 500, style: "normal" },
      ],
    }
  );
}
