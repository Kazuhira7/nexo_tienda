// Brand surface: warm orange that deepens toward the bottom (white text reads on it), a soft
// light at the top-left and a faint dot grid. Used by the landing hero, sign-in, PIN lock and account wall.

export const BRAND_GRADIENT =
  "radial-gradient(60% 45% at 0% 0%, rgba(255,237,213,0.38) 0%, transparent 70%), " +
  "linear-gradient(180deg, #F97316 0%, #EA580C 24%, #C2410C 60%, #9A3412 100%)";

export default function BrandBackdrop() {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: BRAND_GRADIENT }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.09]"
        style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)", backgroundSize: "22px 22px" }} />
    </>
  );
}
