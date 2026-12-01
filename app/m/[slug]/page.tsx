import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AtSignIcon, MapPinIcon, PhoneIcon, UtensilsCrossedIcon } from "lucide-react";
import { createAnonClient } from "@/lib/supabase/anon";
import { formatMoney } from "@/lib/money";
import { DEFAULT_BUSINESS_COLOR, initials, readableOnWhite, shade } from "@/lib/color";
import { BrandIcon } from "@/components/brand-logo";
import { BRAND } from "@/lib/brand";
import type { PublicMenu } from "@/types/database";

// Published menu (carta digital): what a guest sees after scanning the QR on the table or the ticket.
// Read-only and public; the RPC returns nothing unless the business published it and its account is open.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getMenu = cache(async (slug: string, table: string | null): Promise<PublicMenu | null> => {
  const { data, error } = await createAnonClient().rpc("public_menu", {
    p_slug: slug, p_table: table && UUID.test(table) ? table : null,
  });
  if (error) console.error("public_menu", error.message);
  return (data as PublicMenu | null) ?? null;
});

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ mesa?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const menu = await getMenu(slug, null);
  if (!menu) return { title: "Menú no disponible" };
  return {
    title: `Menú · ${menu.name}`,
    description: menu.slogan ?? `Mira el menú de ${menu.name}: platillos, fotos y precios.`,
    openGraph: { title: `Menú de ${menu.name}`, images: menu.logo_url ? [menu.logo_url] : undefined },
  };
}

export default async function PublicMenuPage({ params, searchParams }: Props) {
  const [{ slug }, { mesa }] = await Promise.all([params, searchParams]);
  const menu = await getMenu(slug, mesa ?? null);
  if (!menu) notFound();

  const color = menu.brand_color ?? DEFAULT_BUSINESS_COLOR;
  const fmt = (n: number) => formatMoney(Number(n), menu.currency, Number(menu.exchange_rate));
  const categories = menu.categories.filter((c) => c.items.length > 0);
  const anchor = (i: number) => `cat-${i}`;

  return (
    <div className="min-h-svh bg-[#F7F6F3] text-neutral-900" style={{ "--biz": color } as React.CSSProperties}>
      {/* ── Hero ── */}
      <header className="relative overflow-hidden text-white"
        style={{ background: `linear-gradient(150deg, ${shade(color, 0.12)} 0%, ${color} 45%, ${shade(color, -0.45)} 100%)` }}>
        <div aria-hidden className="absolute -right-16 -top-16 size-56 rounded-full bg-white/10" />
        <div aria-hidden className="absolute -left-10 bottom-0 size-32 rounded-full bg-white/5" />
        <div className="relative mx-auto max-w-2xl px-5 pb-8 pt-10">
          <div className="flex items-center gap-4">
            <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white shadow-lg shadow-black/20">
              {menu.logo_url
                // eslint-disable-next-line @next/next/no-img-element -- business logo on Supabase Storage
                ? <img src={menu.logo_url} alt={menu.name} className="size-full object-contain p-1.5" />
                : <span className="font-heading text-2xl font-bold" style={{ color }}>{initials(menu.name)}</span>}
            </div>
            <div className="min-w-0">
              <h1 className="font-heading text-2xl font-bold leading-tight sm:text-3xl">{menu.name}</h1>
              {menu.slogan && <p className="mt-1 text-[15px] text-white/85">{menu.slogan}</p>}
            </div>
          </div>
          {menu.table && (
            <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium backdrop-blur">
              <UtensilsCrossedIcon className="size-4" /> Estás en {menu.table}
            </p>
          )}
        </div>
      </header>

      {/* ── Category tabs ── */}
      {categories.length > 1 && (
        <nav className="sticky top-0 z-20 border-b border-black/5 bg-[#F7F6F3]/90 backdrop-blur">
          <div className="mx-auto flex max-w-2xl flex-wrap gap-2 px-5 py-3">
            {categories.map((c, i) => (
              <a key={c.name} href={`#${anchor(i)}`}
                className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition-colors hover:border-[var(--biz)] hover:text-[var(--biz)]">
                {c.name}
              </a>
            ))}
          </div>
        </nav>
      )}

      {/* ── Menu ── */}
      <main className="mx-auto max-w-2xl space-y-9 px-5 py-7">
        {categories.length === 0 && (
          <p className="rounded-2xl border border-dashed border-black/15 bg-white px-5 py-12 text-center text-neutral-600">
            El menú se está preparando. ¡Vuelve pronto!
          </p>
        )}
        {categories.map((c, i) => (
          <section key={c.name} id={anchor(i)} className="scroll-mt-20">
            <h2 className="mb-3 flex items-center gap-2 font-heading text-xl font-bold">
              <span className="h-5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
              {c.name}
            </h2>
            <ul className="space-y-3">
              {c.items.map((item) => (
                <li key={item.id}
                  className={`flex gap-4 rounded-xl border p-3.5 ${item.available ? "border-black/5 bg-white" : "border-dashed border-black/15 bg-neutral-50"}`}>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className={`font-semibold leading-snug ${item.available ? "" : "text-neutral-600"}`}>{item.name}</p>
                    {item.description && <p className="mt-1 text-sm text-neutral-600">{item.description}</p>}
                    <div className="mt-auto flex items-center gap-2 pt-2">
                      <span className="font-heading text-[17px] font-bold" style={{ color: item.available ? readableOnWhite(color) : "#525252" }}>{fmt(item.price)}</span>
                      {!item.available && (
                        <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">Agotado</span>
                      )}
                    </div>
                  </div>
                  {item.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element -- dish photo on Supabase Storage
                    <img src={item.image_url} alt={item.name} loading="lazy"
                      className={`size-24 shrink-0 rounded-xl object-cover sm:size-28 ${item.available ? "" : "grayscale"}`} />
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      {/* ── Contact + footer ── */}
      <footer className="mx-auto max-w-2xl px-5 pb-10">
        {(menu.address || menu.phone || menu.social) && (
          <div className="space-y-2.5 rounded-2xl bg-white p-5 text-sm text-neutral-700">
            {menu.address && <p className="flex gap-2.5"><MapPinIcon className="mt-0.5 size-4 shrink-0" style={{ color }} />{menu.address}</p>}
            {menu.phone && (
              <a href={`tel:${menu.phone.replace(/[^\d+]/g, "")}`} className="flex gap-2.5 hover:underline">
                <PhoneIcon className="mt-0.5 size-4 shrink-0" style={{ color }} />{menu.phone}
              </a>
            )}
            {menu.social && <p className="flex gap-2.5"><AtSignIcon className="mt-0.5 size-4 shrink-0" style={{ color }} />{menu.social}</p>}
          </div>
        )}
        <p className="mt-6 text-center text-xs text-neutral-600">
          Precios en {menu.currency === "USD" ? "dólares" : "córdobas"}.{" "}
        </p>
        <Link href="/" className="mx-auto mt-3 flex w-fit items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-900">
          Carta digital hecha con <BrandIcon className="size-4 rounded" /> <span className="font-heading font-bold">{BRAND.name}</span>
        </Link>
      </footer>
    </div>
  );
}
