import { NextRequest, NextResponse } from "next/server";

const roleRoutes: Record<string, string> = {
  "/teacher": "teacher",
  "/officer": "placement_officer",
  "/recruiter": "recruiter",
  "/admin": "admin",
};

async function getAuthenticatedRole(request: NextRequest) {
  const accessToken = request.cookies.get("intellilearn-access-token")?.value;
  if (!accessToken) return null;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return null;

  try {
    const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${decodeURIComponent(accessToken)}` },
    });
    if (!userResponse.ok) return null;
    const user = await userResponse.json() as { id?: string; user_metadata?: { role?: string } };
    if (!user.id) return null;

    const profileResponse = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${decodeURIComponent(accessToken)}` },
    });
    if (profileResponse.ok) {
      const profiles = await profileResponse.json() as Array<{ role?: string }>;
      if (profiles[0]?.role) return profiles[0].role;
    }
    return user.user_metadata?.role ?? "student";
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const requiredRole = roleRoutes[pathname];
  const demoRole = request.cookies.get("intellilearn-demo-role")?.value;
  const demoEnabled = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH === "true";

  if (demoEnabled && demoRole && (pathname === "/" || requiredRole)) {
    if (requiredRole && demoRole !== requiredRole) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/" || requiredRole) {
    const role = await getAuthenticatedRole(request);
    if (!role) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (requiredRole && role !== requiredRole && !(requiredRole === "placement_officer" && role === "admin")) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
    if (requiredRole) return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/teacher", "/officer", "/recruiter", "/admin"],
};
