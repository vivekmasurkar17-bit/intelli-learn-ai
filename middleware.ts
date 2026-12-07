import { NextRequest, NextResponse } from "next/server";
import { getRoleHomePath, isRouteAllowedForRole, normalizeRole } from "@/lib/current-user";

const publicPrefixes = [
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/unauthorized",
  "/api",
  "/_next",
  "/favicon.ico",
];

const protectedPaths = [
  "/",
  "/student",
  "/teacher",
  "/placement-officer",
  "/placement",
  "/officer",
  "/recruiter",
  "/admin",
  "/role-management",
  "/learning-plan",
];

async function getAuthenticatedRole(request: NextRequest): Promise<string | null> {
  const accessToken = request.cookies.get("intellilearn-access-token")?.value;
  if (!accessToken) return null;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return null;

  const token = decodeURIComponent(accessToken);

  try {
    const userResponse = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
    });
    if (!userResponse.ok) return null;
    const user = (await userResponse.json()) as { id?: string; user_metadata?: { role?: string } };
    if (!user.id) return null;

    const usersResponse = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/rest/v1/users?id=eq.${encodeURIComponent(user.id)}&select=role&limit=1`,
      { headers: { apikey: anonKey, Authorization: `Bearer ${token}` } },
    );
    if (usersResponse.ok) {
      const users = (await usersResponse.json()) as Array<{ role?: string }>;
      if (users[0]?.role) return users[0].role;
    }

    const profileResponse = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role&limit=1`,
      { headers: { apikey: anonKey, Authorization: `Bearer ${token}` } },
    );
    if (profileResponse.ok) {
      const profiles = (await profileResponse.json()) as Array<{ role?: string }>;
      if (profiles[0]?.role) return profiles[0].role;
    }

    return user.user_metadata?.role ?? "student";
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (publicPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return NextResponse.next();
  }

  if (pathname === "/placement" || pathname === "/officer") {
    return NextResponse.redirect(new URL("/placement-officer", request.url));
  }

  const isProtected = protectedPaths.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  if (!isProtected) {
    return NextResponse.next();
  }

  const demoRoleCookie = request.cookies.get("intellilearn-demo-role")?.value;
  const demoEnabled = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH === "true";

  if (demoEnabled && demoRoleCookie) {
    const canonical = normalizeRole(decodeURIComponent(demoRoleCookie));
    if (pathname === "/") {
      return NextResponse.redirect(new URL(getRoleHomePath(canonical), request.url));
    }
    if (!isRouteAllowedForRole(pathname, canonical)) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
    return NextResponse.next();
  }

  const accessToken = request.cookies.get("intellilearn-access-token")?.value;
  if (!accessToken) {
    // Allow client-side auth guard to inspect localStorage session without bouncing to /auth/login prematurely.
    return NextResponse.next();
  }

  const role = await getAuthenticatedRole(request);
  if (!role) {
    return NextResponse.next();
  }

  const canonical = normalizeRole(role);
  if (pathname === "/") {
    return NextResponse.redirect(new URL(getRoleHomePath(canonical), request.url));
  }

  if (!isRouteAllowedForRole(pathname, canonical)) {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
