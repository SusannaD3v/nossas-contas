import { NextRequest, NextResponse } from "next/server";
import { pinSchema } from "@/lib/validation/auth";
import {
  createPinSessionToken,
  PIN_COOKIE_MAX_AGE_SECONDS,
  PIN_COOKIE_NAME,
  verifyRawPin,
} from "@/lib/pin-token";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = pinSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "PIN inválido." },
        { status: 400 }
      );
    }

    const valid = verifyRawPin(parsed.data.pin);
    if (!valid) {
      // Brief delay to deter brute-force guesses
      await new Promise((resolve) => setTimeout(resolve, 450));
      return NextResponse.json(
        { error: "PIN incorreto. Tente novamente." },
        { status: 401 }
      );
    }

    const token = await createPinSessionToken();
    const response = NextResponse.json({ ok: true });

    response.cookies.set({
      name: PIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: PIN_COOKIE_MAX_AGE_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("Error verifying PIN:", error);
    return NextResponse.json(
      { error: "Erro ao verificar PIN. Verifique a configuração do servidor." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: PIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
