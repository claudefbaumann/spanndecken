import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, supabaseKey, supabaseUrl } from "@/lib/env";

const protectedPaths = ["/projekte", "/admin", "/konto"];
const guestPaths = ["/anmelden", "/registrieren"];

const matches = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

function contentSecurityPolicy(nonce: string) {
  const dev = process.env.NODE_ENV === "development";
  const storage = new URL(supabaseUrl()).origin;
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // React setzt einzelne style-Attribute, die sich nicht mit einer Nonce versehen lassen.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${storage}`,
    "font-src 'self'",
    `connect-src 'self' blob: ${storage}${dev ? " ws:" : ""}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(cookieOptions.secure ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = contentSecurityPolicy(nonce);

  const next = () => {
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    headers.set("Content-Security-Policy", csp);
    return NextResponse.next({ request: { headers } });
  };
  let response = next();

  const supabase = createServerClient(supabaseUrl(), supabaseKey(), {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items, headers) {
        for (const { name, value } of items) request.cookies.set(name, value);
        response = next();
        for (const { name, value, options } of items) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Direkt nach createServerClient aufrufen: erneuert abgelaufene Sitzungen.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const { pathname, search } = request.nextUrl;

  // Nur Komfort. Verbindlich prüfen die Seiten selbst und die Datenbank.
  let target: URL | null = null;
  if (!signedIn && matches(pathname, protectedPaths)) {
    target = new URL("/anmelden", request.url);
    target.searchParams.set("weiter", pathname + search);
  } else if (signedIn && matches(pathname, guestPaths)) {
    target = new URL("/projekte", request.url);
  }
  if (target) {
    const redirect = NextResponse.redirect(target);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    response = redirect;
  }
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png).*)"],
};
