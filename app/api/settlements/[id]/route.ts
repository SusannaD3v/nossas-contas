import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requirePinSession } from "@/lib/auth-utils";
import { getCollections } from "@/lib/db";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await requirePinSession();
  if (authError) return authError;

  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID inválido." }, { status: 400 });
    }

    const settlementId = new ObjectId(id);
    const { entries, settlements } = await getCollections();

    const existing = await settlements.findOne({ _id: settlementId });
    if (!existing) {
      return NextResponse.json(
        { error: "Quitação não encontrada." },
        { status: 404 }
      );
    }

    const reopenResult = await entries.updateMany(
      { settlementId },
      {
        $set: {
          settlementId: null,
          settlementMode: null,
          settledAt: null,
          updatedAt: new Date(),
        },
      }
    );

    await settlements.deleteOne({ _id: settlementId });

    return NextResponse.json({
      ok: true,
      reopenedEntriesCount: reopenResult.modifiedCount,
    });
  } catch (error) {
    console.error("Error undoing settlement:", error);
    return NextResponse.json(
      { error: "Erro ao desfazer quitação." },
      { status: 500 }
    );
  }
}
