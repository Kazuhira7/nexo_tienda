import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SALES, formatNio } from "@/lib/site";
import { BRAND } from "@/lib/brand";

const C = BRAND.colors;

// Link preview card (WhatsApp, Facebook, Instagram…) on the brand surface. Rendered once at build time.
export const alt = `${BRAND.name}: ventas, inventario y caja para tiendas, colectivos y restaurantes en Nicaragua`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  // process.cwd() is the project root; fonts are OFL (assets/fonts)
  const [display, jakarta] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/BricolageGrotesque-ExtraBold.woff")),
    readFile(join(process.cwd(), "assets/fonts/PlusJakartaSans-Medium.ttf")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "64px 72px",
          color: "white",
          fontFamily: "Jakarta",
          backgroundColor: C.deep,
          backgroundImage: `radial-gradient(60% 70% at 92% 0%, rgba(234,88,12,0.38) 0%, rgba(234,88,12,0) 65%), linear-gradient(180deg, ${C.mid} 0%, ${C.deep} 100%)`,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <svg width="64" height="64" viewBox="0 0 512 512" style={{ marginRight: 16, borderRadius: 14, boxShadow: "0 0 0 2px rgba(255,255,255,0.4)" }}>
              <rect width="512" height="512" rx="112" fill={C.primary} />
              {BRAND.mark.map((m, i) => {
                const color = m.tone === "accent" ? C.accent : "#fff";
                return (
                  <path key={i} d={m.d} fill={m.fill ? color : "none"} stroke={m.stroke ? color : "none"}
                    strokeWidth={m.stroke} strokeLinecap="round" strokeLinejoin="round" />
                );
              })}
            </svg>
            <span style={{ fontFamily: "Brand", fontSize: 56, letterSpacing: -2 }}>{BRAND.name}</span>
            <span style={{ marginLeft: 14, marginTop: 18, fontSize: 22, color: "rgba(255,255,255,0.65)" }}>by {BRAND.company}</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", flexWrap: "wrap", fontFamily: "Brand", fontSize: 74, lineHeight: 1.02, letterSpacing: -2.5, maxWidth: 780 }}>
              <span>Deja el cuaderno. Lleva tu negocio en&nbsp;</span>
              <span style={{ color: C.highlight }}>{BRAND.name}</span>
              <span>.</span>
            </div>
            <div style={{ display: "flex", marginTop: 22, fontSize: 30, color: "rgba(255,255,255,0.82)" }}>
              Tiendas, colectivos y restaurantes · Nicaragua
            </div>
          </div>

          <div style={{ display: "flex" }}>
            <div style={{
              display: "flex", backgroundColor: C.cta, borderRadius: 12, padding: "14px 26px",
              fontFamily: "Brand", fontSize: 28,
            }}>
              {`${SALES.trialDays} días gratis · luego ${formatNio(SALES.monthlyPriceNio)} al mes`}
            </div>
          </div>
        </div>

        {/* The logo mark, as in the center of the brand network */}
        <div style={{ display: "flex", alignItems: "center", paddingLeft: 24 }}>
          <div style={{
            width: 240, height: 240, borderRadius: 9999, backgroundColor: "white",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 0 0 18px rgba(255,255,255,0.12)",
          }}>
            <svg width="150" height="150" viewBox="0 0 512 512">
              {/* Satori needs plain <path>s here (no components inside <svg>) */}
              {BRAND.mark.map((m, i) => {
                const color = m.tone === "accent" ? C.accent : C.primary;
                return (
                  <path key={i} d={m.d} fill={m.fill ? color : "none"} stroke={m.stroke ? color : "none"}
                    strokeWidth={m.stroke} strokeLinecap="round" strokeLinejoin="round" />
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Brand", data: display, weight: 800, style: "normal" },
        { name: "Jakarta", data: jakarta, weight: 500, style: "normal" },
      ],
    }
  );
}
