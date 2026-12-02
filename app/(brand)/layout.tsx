import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BrandNav from "@/components/brand-nav";
import SignOutButton from "@/components/sign-out-button";
import WelcomeTour from "@/components/help/welcome-tour";
import { businessTheme } from "@/lib/color";
import { requireOpenOrg } from "@/lib/org-access";

export default async function BrandLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, brand_id, brands(name, active), organizations(name, logo_url, brand_color)")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "brand") redirect("/");
  await requireOpenOrg();

  const brand = profile.brands as { name: string; active: boolean } | null;
  const store = profile.organizations as { name: string; logo_url: string | null; brand_color: string | null } | null;
  const theme = businessTheme(store?.brand_color);
  const brandName = brand?.name ?? "Mi tienda";

  // A deactivated brand (or one whose brand was removed) can't keep reading the store's data
  if (!brand || !brand.active) {
    return (
      <main className="min-h-screen grid place-items-center px-5 py-16">
        <div className="w-full max-w-md space-y-4 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">Tu acceso está en pausa</h1>
          <p className="text-muted-foreground text-pretty">
            La tienda desactivó la cuenta de {brandName}. Si crees que es un error, habla con la dueña de la tienda.
          </p>
          <SignOutButton className="inline-flex h-12 items-center gap-2 rounded-lg border-2 px-6 font-semibold hover:bg-muted" />
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* The collective's color (validated hex from businessTheme) */}
      {theme && <style>{`:root{--primary:${theme.primary};--ring:${theme.primary}}.dark{--primary:${theme.primaryDark};--ring:${theme.primaryDark}}`}</style>}
      <BrandNav brandName={brandName} userName={profile.full_name ?? user.email ?? ""} storeName={store?.name} storeLogo={store?.logo_url} />
      <WelcomeTour auto audience="brand" vertical="colectivo" />
      <main className="flex-1 container max-w-5xl mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
}
