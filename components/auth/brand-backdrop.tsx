// Brand surface: deep radial + fine dot grid. Used by the sign-in hero and the PIN lock screen.

// Navy night with a warm orange glow in one corner: dark enough for white text everywhere.
export const BRAND_GRADIENT =
  "radial-gradient(70% 55% at 88% 4%, rgba(234,88,12,0.32) 0%, transparent 62%), " +
  "radial-gradient(60% 45% at 0% 100%, rgba(30,58,138,0.55) 0%, transparent 70%), " +
  "linear-gradient(180deg, var(--color-brand-mid) 0%, var(--color-brand-deep) 100%)";

export default function BrandBackdrop() {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: BRAND_GRADIENT }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)", backgroundSize: "22px 22px" }} />
    </>
  );
}
