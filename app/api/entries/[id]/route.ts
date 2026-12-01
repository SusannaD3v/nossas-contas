import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requirePinSession } from "@/lib/auth-utils";
import { getCollections } from "@/lib/db";
import { computeOwedCents } from "@/lib/money";
import { serializeEntry } from "@/lib/serializers";
import { getOtherSister } from "@/lib/types";
import { updateEntrySchema } from "@/lib/validation/expense";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = await requirePinSession();
  if (authError) return authError;

  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "ID inválido." }, { status: 400 });
    }

    const body = await request.json();
    const parsed = updateEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const entryId = new ObjectId(id);
    const { entries } = await getCollections();
    const existing = await entries.findOne({ _id: entryId });

    if (!existing) {
      return NextResponse.json(
        { error: "Lançamento não encontrado." },
        { status: 404 }
      );
    }

    if (existing.settlementId !== null) {
      return NextResponse.json(
        { error: "Desfaça a quitação do mês antes de editar este lançamento." },
        { status: 400 }
      );
    }

    const paidBy = parsed.data.paidBy ?? existing.paidBy;
    const owedBy = getOtherSister(paidBy);
    const splitType = parsed.data.splitType ?? existing.splitType;
    const totalAmountCents =
      parsed.data.totalAmountCents ?? existing.totalAmountCents;
    const owedAmountCents = computeOwedCents(totalAmountCents, splitType);
    const date = parsed.data.date ?? existing.date;
    const month = existing.isInstallment ? existing.month : date.slice(0, 7);

    const updatedFields = {
      description: parsed.data.description ?? existing.description,
      category:
        parsed.data.category !== undefined
          ? parsed.data.category
          : existing.category,
      paidBy,
      owedBy,
      splitType,
      totalAmountCents,
      owedAmountCents,
      date,
      month,
      updatedAt: new Date(),
    };

    await entries.updateOne({ _id: entryId }, { $set: updatedFields });

    const updated = await entries.findOne({ _id: entryId });
    return NextResponse.json({ entry: serializeEntry(updated!) });
  } catch (error) {
    console.error("Error updating entry:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar lançamento." },
      { status: 500 }
    );
  }
}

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

    const entryId = new ObjectId(id);
    const { entries, expenses } = await getCollections();
    const existing = await entries.findOne({ _id: entryId });

    if (!existing) {
      return NextResponse.json(
        { error: "Lançamento não encontrado." },
        { status: 404 }
      );
    }

    if (existing.settlementId !== null) {
      return NextResponse.json(
        { error: "Desfaça a quitação do mês antes de excluir este lançamento." },
        { status: 400 }
      );
    }

    await entries.deleteOne({ _id: entryId });

    const remainingSiblings = await entries.countDocuments({
      expenseId: existing.expenseId,
    });
    if (remainingSiblings === 0) {
      await expenses.deleteOne({ _id: existing.expenseId });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error deleting entry:", error);
    return NextResponse.json(
      { error: "Erro ao excluir lançamento." },
      { status: 500 }
    );
  }
}
