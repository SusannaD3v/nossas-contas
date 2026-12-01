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

    const expenseId = new ObjectId(id);
    const { expenses, entries } = await getCollections();

    // Only remove unsettled entries so historical closed months remain intact
    const deleteResult = await entries.deleteMany({
      expenseId,
      settlementId: null,
    });

    const remainingSettled = await entries.countDocuments({ expenseId });
    if (remainingSettled === 0) {
      await expenses.deleteOne({ _id: expenseId });
    }

    return NextResponse.json({
      deletedEntries: deleteResult.deletedCount,
      preservedSettledEntries: remainingSettled,
    });
  } catch (error) {
    console.error("Error deleting expense:", error);
    return NextResponse.json(
      { error: "Erro ao excluir parcelamento." },
      { status: 500 }
    );
  }
}
