import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { homeRoute } from "@/lib/home-route";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // Public routes that don't require auth
  const isPublic =
    pathname === "/" || // sales page for visitors; app/page.tsx sends signed-in users home
    pathname.startsWith("/opengraph-image") || // link preview image (WhatsApp, Facebook…)
    pathname.startsWith("/m/") || // published menus (carta QR), open to anyone
    pathname === "/terminos" || pathname === "/privacidad" || pathname === "/contrato" || // legal documents
    pathname.startsWith("/login") ||
    pathname.startsWith("/registro") ||
    pathname.startsWith("/recuperar") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/_next") ||
    pathname === "/manifest.webmanifest" || // fetched by the browser without cookies
    pathname === "/sw.js" || pathname === "/sin-conexion.html"; // caja sin conexión (public/)

  if (isPublic) {
    if (user && (pathname.startsWith("/login") || pathname.startsWith("/registro"))) {
      // Redirect authenticated users away from login/signup
      return redirectByRole(user.id, supabase, request);
    }
    return supabaseResponse;
  }

  // Require authentication for all other routes
  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

async function redirectByRole(
  userId: string,
  supabase: ReturnType<typeof createServerClient<Database>>,
  request: NextRequest
) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  const url = request.nextUrl.clone();
  url.pathname = homeRoute(profile?.role);
  return NextResponse.redirect(url);
}
