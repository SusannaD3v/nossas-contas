import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requirePinSession } from "@/lib/auth-utils";
import { getCollections, type SettlementDoc } from "@/lib/db";
import { serializeSettlement } from "@/lib/serializers";
import type { SettlementDirection } from "@/lib/types";
import { createSettlementSchema } from "@/lib/validation/settlement";

export async function POST(request: NextRequest) {
  const authError = await requirePinSession();
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsed = createSettlementSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { month, mode, direction, settledBy } = parsed.data;
    const { entries, settlements } = await getCollections();

    const filter: Record<string, unknown> = {
      month: { $lte: month },
      settlementId: null,
      owedAmountCents: { $gt: 0 },
    };

    if (mode === "separate") {
      if (direction === "susanna_to_pietrah") {
        filter.owedBy = "susanna";
      } else {
        filter.owedBy = "pietrah";
      }
    }

    const pendingEntries = await entries.find(filter).toArray();
    if (pendingEntries.length === 0) {
      return NextResponse.json(
        { error: "Não há lançamentos pendentes para quitar neste mês." },
        { status: 400 }
      );
    }

    let susannaOwedCents = 0;
    let pietrahOwedCents = 0;
    for (const entry of pendingEntries) {
      if (entry.owedBy === "susanna") {
        susannaOwedCents += entry.owedAmountCents;
      } else {
        pietrahOwedCents += entry.owedAmountCents;
      }
    }

    let finalDirection: SettlementDirection;
    let netAmountCents: number;

    if (mode === "separate") {
      finalDirection = direction!;
      netAmountCents =
        direction === "susanna_to_pietrah"
          ? susannaOwedCents
          : pietrahOwedCents;
    } else {
      const diff = susannaOwedCents - pietrahOwedCents;
      if (diff > 0) {
        finalDirection = "susanna_to_pietrah";
        netAmountCents = diff;
      } else if (diff < 0) {
        finalDirection = "pietrah_to_susanna";
        netAmountCents = Math.abs(diff);
      } else {
        finalDirection = "even";
        netAmountCents = 0;
      }
    }

    const now = new Date();
    const settlementId = new ObjectId();
    const settlementDoc: SettlementDoc = {
      _id: settlementId,
      month,
      mode,
      direction: finalDirection,
      susannaOwedCents,
      pietrahOwedCents,
      netAmountCents,
      settledBy,
      createdAt: now,
    };

    await settlements.insertOne(settlementDoc);

    const entryIds = pendingEntries.map((e) => e._id!);
    await entries.updateMany(
      { _id: { $in: entryIds } },
      {
        $set: {
          settlementId,
          settlementMode: mode,
          settledAt: now,
          updatedAt: now,
        },
      }
    );

    return NextResponse.json(
      {
        settlement: serializeSettlement(settlementDoc),
        settledEntriesCount: entryIds.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating settlement:", error);
    return NextResponse.json(
      { error: "Erro ao registrar quitação." },
      { status: 500 }
    );
  }
}
