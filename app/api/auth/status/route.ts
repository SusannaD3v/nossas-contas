import { NextResponse } from "next/server";
import { isPinAuthenticated } from "@/lib/auth-utils";

export async function GET() {
  const authenticated = await isPinAuthenticated();
  return NextResponse.json({ authenticated });
}
