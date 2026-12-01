import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { PIN_COOKIE_NAME, verifyPinSessionToken } from "./pin-token";

export async function isPinAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PIN_COOKIE_NAME)?.value;
  return verifyPinSessionToken(token);
}

export async function requirePinSession(): Promise<NextResponse | null> {
  const ok = await isPinAuthenticated();
  if (!ok) {
    return NextResponse.json(
      { error: "PIN necessário para acessar." },
      { status: 401 }
    );
  }
  return null;
}
