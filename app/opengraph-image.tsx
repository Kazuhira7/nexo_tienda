import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SALES } from "@/lib/site";
import { BRAND } from "@/lib/brand";

const C = BRAND.colors;

// Link preview card (WhatsApp, Facebook, Instagram…): warm paper + the bag as a sun connecting businesses, like the landing hero.
// Rendered once at build time. Fonts: Schibsted Grotesk static TTFs in assets/fonts (OFL).
export const alt = `${BRAND.name}: del pedido a la caja, sin papelitos. Ventas, inventario y caja para restaurantes, tiendas y colectivos de Nicaragua`;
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

const NODES: [string, number, number][] = [["Restaurante", 40, 60], ["Tienda", 330, 60], ["Colectivo", 360, 250], ["Almacén", 10, 250], ["Ferretería", 190, 430]];
const PAPER = "#FFF8F2";

export default async function OpengraphImage() {
  // process.cwd() is the project root
  const [bold, medium] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/SchibstedGrotesk-ExtraBold.ttf")),
    readFile(join(process.cwd(), "assets/fonts/SchibstedGrotesk-Medium.ttf")),
  ]);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: "52px 64px", backgroundColor: PAPER, color: C.deep, fontFamily: "Schibsted" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center", width: 62, height: 62, marginRight: 16, borderRadius: 15,
              backgroundImage: `linear-gradient(150deg, ${C.light} 0%, ${C.primary} 55%, ${C.cta} 100%)`,
            }}>
              <Bag size={56} main="#fff" accent={C.accent} />
            </div>
            <span style={{ fontWeight: 800, fontSize: 52, letterSpacing: -2 }}>{BRAND.name}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", flexWrap: "wrap", fontWeight: 800, fontSize: 70, lineHeight: 1.0, letterSpacing: -3, maxWidth: 600 }}>
              <span>Del pedido a la caja,&nbsp;</span>
              <span style={{ color: C.cta }}>sin papelitos.</span>
            </div>
            <div style={{ display: "flex", marginTop: 20, fontSize: 26, fontWeight: 500, color: "#334155" }}>
              Restaurantes · Tiendas · Colectivos
            </div>
          </div>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", backgroundColor: C.cta, color: "white", borderRadius: 10, padding: "14px 26px", fontWeight: 800, fontSize: 26 }}>
              {`Prueba ${SALES.trialDays} días gratis`}
            </div>
          </div>
        </div>

        {/* The sun: the bag on an orange disc, with the businesses around it */}
        <div style={{ display: "flex", position: "relative", width: 470, height: 500 }}>
          <div style={{ display: "flex", position: "absolute", left: 85, top: 100, width: 300, height: 300, borderRadius: 9999, border: "2px solid rgba(234,88,12,0.2)" }} />
          <div style={{ display: "flex", position: "absolute", left: 130, top: 145, width: 210, height: 210, borderRadius: 9999, border: "2px solid rgba(234,88,12,0.35)" }} />
          <div style={{
            display: "flex", position: "absolute", left: 165, top: 180, width: 140, height: 140, borderRadius: 9999, alignItems: "center", justifyContent: "center",
            border: "4px solid white", backgroundImage: "radial-gradient(circle at 35% 30%, #FDBA74 0%, #F97316 55%, #EA580C 100%)",
          }}>
            <Bag size={92} main="#fff" accent={C.accent} />
          </div>
          {NODES.map(([label, x, y]) => (
            <div key={label} style={{
              display: "flex", position: "absolute", left: x, top: y, backgroundColor: "white", border: "2px solid #E7C7AE",
              borderRadius: 9999, padding: "8px 18px", fontSize: 22, fontWeight: 800,
            }}>{label}</div>
          ))}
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
