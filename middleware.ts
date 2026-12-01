import { NextResponse, type NextRequest } from "next/server";
import { PIN_COOKIE_NAME, verifyPinSessionToken } from "@/lib/pin-token";

const PUBLIC_PATHS = ["/pin", "/api/auth/pin", "/api/auth/status"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/icon") ||
    pathname.startsWith("/manifest") ||
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(PIN_COOKIE_NAME)?.value;
  const isValid = await verifyPinSessionToken(token);

  if (!isValid) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "PIN necessário para acessar." },
        { status: 401 }
      );
    }
    const url = request.nextUrl.clone();
    url.pathname = "/pin";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
