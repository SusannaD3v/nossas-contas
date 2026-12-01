import { NextRequest, NextResponse } from "next/server";
import { requirePinSession } from "@/lib/auth-utils";
import { getCollections } from "@/lib/db";
import { updateSettingsSchema } from "@/lib/validation/settings";

const SETTINGS_ID = "app_settings";
const DEFAULT_SETTLEMENT_DAY = 10;

export async function GET() {
  const authError = await requirePinSession();
  if (authError) return authError;

  try {
    const { settings } = await getCollections();
    const doc = await settings.findOne({ _id: SETTINGS_ID });

    return NextResponse.json({
      settlementDay: doc?.settlementDay ?? DEFAULT_SETTLEMENT_DAY,
    });
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json(
      { error: "Erro ao carregar configurações." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const authError = await requirePinSession();
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsed = updateSettingsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { settings } = await getCollections();
    await settings.updateOne(
      { _id: SETTINGS_ID },
      {
        $set: {
          settlementDay: parsed.data.settlementDay,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    return NextResponse.json({
      settlementDay: parsed.data.settlementDay,
    });
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json(
      { error: "Erro ao salvar configurações." },
      { status: 500 }
    );
  }
}
