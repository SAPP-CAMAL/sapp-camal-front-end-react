import { NextResponse, NextRequest } from "next/server";
import { SESSION_EXPIRED_LOGIN_URL } from "@/lib/session-expired";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Ignorar archivos estáticos y rutas internas
  if (pathname.startsWith('/_next') || pathname.includes('.') || pathname.startsWith('/api')) {
    return NextResponse.next();
  }

  const token = req.cookies.get("accessToken")?.value;

  // 2. Sin token en dashboard → redirigir al login
  if (pathname.startsWith("/dashboard") && !token) {
    return NextResponse.redirect(new URL("/auth/login", req.url));
  }

  // 3. Con token en login → redirigir al dashboard
  if (pathname.startsWith("/auth/login") && token) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // 4. Sin token en raíz → redirigir al login
  if (pathname === "/" && !token) {
    return NextResponse.redirect(new URL("/auth/login", req.url));
  }

  // 5. Reenviar el pathname actual como header: los Server Components (ej. dashboard/layout.tsx)
  // no reciben el pathname como prop, y lo necesitan para validar acceso por menú/permiso.
  if (pathname.startsWith("/dashboard")) {
    const renewed = token ? await renewAccessTokenIfExpiring(req, token) : undefined;
    if (renewed) req.cookies.set("accessToken", renewed);

    if (!renewed && token && isTokenExpired(token)) {
      const expired = NextResponse.redirect(new URL(SESSION_EXPIRED_LOGIN_URL, req.url));
      for (const name of ["accessToken", "refreshToken", "user"]) expired.cookies.delete(name);
      return expired;
    }

    const headers = new Headers(req.headers);
    headers.set("x-pathname", pathname);
    const response = NextResponse.next({ request: { headers } });

    if (renewed) {
      response.cookies.set("accessToken", renewed, {
        path: "/",
        sameSite: "lax",
        secure: req.nextUrl.hostname !== "localhost",
      });
    }
    return response;
  }

  return NextResponse.next();
}

const RENEW_BEFORE_SECONDS = 5 * 60;

function readTokenExpiry(token: string): number | undefined {
  try {
    const payload = token.split(".")[1];
    if (!payload) return undefined;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const exp = (JSON.parse(json) as { exp?: number }).exp;
    return typeof exp === "number" ? exp : undefined;
  } catch {
    return undefined;
  }
}

function isTokenExpired(token: string): boolean {
  const exp = readTokenExpiry(token);
  return exp !== undefined && exp <= Date.now() / 1000;
}

// Server components read the access token from the cookie, so it must be renewed
// here before rendering; otherwise a reload after expiry ends the session.
async function renewAccessTokenIfExpiring(req: NextRequest, token: string): Promise<string | undefined> {
  const exp = readTokenExpiry(token);
  if (exp === undefined || exp - Date.now() / 1000 > RENEW_BEFORE_SECONDS) return undefined;

  const refreshToken = req.cookies.get("refreshToken")?.value;
  const base = (process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL_LOCAL_FALLBACK ?? "").trim().replace(/\/$/, "");
  if (!refreshToken || !base) return undefined;

  try {
    const response = await fetch(`${base}/v1/1.0.0/security/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
    if (!response.ok) return undefined;
    const body = (await response.json()) as { data?: { accessToken?: string } };
    return body.data?.accessToken || undefined;
  } catch {
    return undefined;
  }
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/auth/login"],
};
