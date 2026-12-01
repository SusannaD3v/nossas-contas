import { NextRequest, NextResponse } from "next/server";
import { requirePinSession } from "@/lib/auth-utils";
import { getCollections } from "@/lib/db";
import { serializeEntry } from "@/lib/serializers";
import { getCurrentMonth, isValidYearMonth } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const authError = await requirePinSession();
  if (authError) return authError;

  try {
    const monthParam = request.nextUrl.searchParams.get("month");
    const month = isValidYearMonth(monthParam) ? monthParam : getCurrentMonth();

    const { entries } = await getCollections();
    const docs = await entries
      .find({ month })
      .sort({ date: -1, createdAt: -1 })
      .toArray();

    return NextResponse.json({
      month,
      entries: docs.map(serializeEntry),
    });
  } catch (error) {
    console.error("Error listing entries:", error);
    return NextResponse.json(
      { error: "Erro ao carregar extrato." },
      { status: 500 }
    );
  }
}
