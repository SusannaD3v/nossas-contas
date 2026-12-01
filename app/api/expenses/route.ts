import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requirePinSession } from "@/lib/auth-utils";
import { getCollections, type EntryDoc, type ExpenseDoc } from "@/lib/db";
import { computeOwedCents } from "@/lib/money";
import { serializeEntry } from "@/lib/serializers";
import { getOtherSister } from "@/lib/types";
import { addMonths, getTodayISO } from "@/lib/utils";
import { createExpenseSchema } from "@/lib/validation/expense";

export async function POST(request: NextRequest) {
  const authError = await requirePinSession();
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsed = createExpenseSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const now = new Date();
    const owedBy = getOtherSister(data.paidBy);
    const installmentCount = data.isInstallment ? data.installmentCount! : 1;
    const installmentAmountCents = data.amountCents;
    const totalAmountCents = installmentAmountCents * installmentCount;
    const owedAmountCents = computeOwedCents(installmentAmountCents, data.splitType);

    const startMonth = data.isInstallment
      ? data.startMonth!
      : data.date!.slice(0, 7);
    const purchaseDate = data.isInstallment
      ? `${startMonth}-01`
      : data.date || getTodayISO();

    const { expenses, entries } = await getCollections();

    const expenseId = new ObjectId();
    const entryType = data.entryType ?? "expense";
    const expenseDoc: ExpenseDoc = {
      _id: expenseId,
      description: data.description,
      category: data.category ?? null,
      vehicle: data.vehicle ?? null,
      entryType,
      paidBy: data.paidBy,
      owedBy,
      splitType: data.splitType,
      isInstallment: data.isInstallment,
      installmentCount,
      installmentAmountCents,
      totalAmountCents,
      startMonth,
      purchaseDate,
      createdAt: now,
      updatedAt: now,
    };

    const entryDocs: EntryDoc[] = [];
    for (let i = 0; i < installmentCount; i++) {
      const month = addMonths(startMonth, i);
      const entryDate = data.isInstallment ? `${month}-01` : purchaseDate;
      entryDocs.push({
        _id: new ObjectId(),
        expenseId,
        month,
        date: entryDate,
        description: data.description,
        category: data.category ?? null,
        vehicle: data.vehicle ?? null,
        entryType,
        paidBy: data.paidBy,
        owedBy,
        splitType: data.splitType,
        isInstallment: data.isInstallment,
        installmentNumber: i + 1,
        installmentTotal: installmentCount,
        totalAmountCents: installmentAmountCents,
        owedAmountCents,
        settlementId: null,
        settlementMode: null,
        settledAt: null,
        createdAt: now,
        updatedAt: now,
      });
    }

    await expenses.insertOne(expenseDoc);
    await entries.insertMany(entryDocs);

    return NextResponse.json(
      {
        expenseId: expenseId.toString(),
        entriesCreated: entryDocs.length,
        entries: entryDocs.map(serializeEntry),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating expense:", error);
    return NextResponse.json(
      { error: "Erro ao salvar gasto." },
      { status: 500 }
    );
  }
}
