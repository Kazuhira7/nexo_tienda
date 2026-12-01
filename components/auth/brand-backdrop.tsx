// Brand surface: flat orange that deepens slightly toward the bottom. Every stop keeps white text at
// AA (4.5:1 or more), so small text can sit anywhere on it. No glows, blobs or textures (Detalles §1).
// Used by the landing hero and closing, sign-in, PIN lock and account wall.

export default function BrandBackdrop() {
  return <div aria-hidden className="pointer-events-none absolute inset-0 bg-linear-to-b from-brand-surface to-brand-accent" />;
}
