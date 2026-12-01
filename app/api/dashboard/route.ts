import { NextRequest, NextResponse } from "next/server";
import { requirePinSession } from "@/lib/auth-utils";
import { getCollections } from "@/lib/db";
import { serializeEntry, serializeSettlement } from "@/lib/serializers";
import type { DashboardSummaryDTO } from "@/lib/types";
import { getCurrentMonth, isValidYearMonth } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const authError = await requirePinSession();
  if (authError) return authError;

  try {
    const monthParam = request.nextUrl.searchParams.get("month");
    const month = isValidYearMonth(monthParam) ? monthParam : getCurrentMonth();

    const { entries, settlements, settings } = await getCollections();

    const [
      monthEntries,
      accumulatedUnsettled,
      monthSettlements,
      settingsDoc,
      lastCarroDoc,
      lastMotoDoc,
    ] = await Promise.all([
      entries.find({ month }).sort({ date: -1, createdAt: -1 }).toArray(),
      entries
        .find({
          month: { $lte: month },
          settlementId: null,
          owedAmountCents: { $gt: 0 },
        })
        .toArray(),
      settlements.find({ month }).sort({ createdAt: -1 }).toArray(),
      settings.findOne({ _id: "app_settings" }),
      entries.findOne(
        {
          category: "Combustível",
          $or: [
            { vehicle: "carro" },
            {
              vehicle: { $in: [null, undefined] },
              description: { $not: /moto/i },
            },
          ],
        },
        { sort: { date: -1, createdAt: -1 } }
      ),
      entries.findOne(
        {
          category: "Combustível",
          $or: [
            { vehicle: "moto" },
            { vehicle: { $in: [null, undefined] }, description: /moto/i },
          ],
        },
        { sort: { date: -1, createdAt: -1 } }
      ),
    ]);

    let susannaOwesPietrahUnsettled = 0;
    let pietrahOwesSusannaUnsettled = 0;
    let susannaOwesCount = 0;
    let pietrahOwesCount = 0;
    let susannaOwesPietrahSettled = 0;
    let pietrahOwesSusannaSettled = 0;

    for (const entry of accumulatedUnsettled) {
      if (entry.owedBy === "susanna") {
        susannaOwesPietrahUnsettled += entry.owedAmountCents;
        susannaOwesCount += 1;
      } else {
        pietrahOwesSusannaUnsettled += entry.owedAmountCents;
        pietrahOwesCount += 1;
      }
    }

    let susannaPaidCents = 0;
    let pietrahPaidCents = 0;
    let susannaPaidCount = 0;
    let pietrahPaidCount = 0;
    let fuelCarroCents = 0;
    let fuelMotoCents = 0;
    let fuelCarroSusannaCents = 0;
    let fuelCarroPietrahCents = 0;
    let fuelMotoSusannaCents = 0;
    let fuelMotoPietrahCents = 0;
    let fuelCarroCount = 0;
    let fuelMotoCount = 0;
    const categoryMap = new Map<string, { totalAmountCents: number; count: number }>();

    for (const entry of monthEntries) {
      const isSettled = entry.settlementId !== null;
      if (entry.owedAmountCents > 0 && isSettled) {
        if (entry.owedBy === "susanna") {
          susannaOwesPietrahSettled += entry.owedAmountCents;
        } else {
          pietrahOwesSusannaSettled += entry.owedAmountCents;
        }
      }

      // Partial payments adjust the balance only — they are not new spending
      if (entry.entryType === "payment") {
        continue;
      }

      if (entry.paidBy === "susanna") {
        susannaPaidCents += entry.totalAmountCents;
        susannaPaidCount += 1;
      } else {
        pietrahPaidCents += entry.totalAmountCents;
        pietrahPaidCount += 1;
      }

      if (entry.category === "Combustível") {
        const inferredVehicle =
          entry.vehicle ??
          (entry.description.toLowerCase().includes("moto") ? "moto" : "carro");
        if (inferredVehicle === "moto") {
          fuelMotoCents += entry.totalAmountCents;
          fuelMotoCount += 1;
          if (entry.paidBy === "susanna") {
            fuelMotoSusannaCents += entry.totalAmountCents;
          } else {
            fuelMotoPietrahCents += entry.totalAmountCents;
          }
        } else {
          fuelCarroCents += entry.totalAmountCents;
          fuelCarroCount += 1;
          if (entry.paidBy === "susanna") {
            fuelCarroSusannaCents += entry.totalAmountCents;
          } else {
            fuelCarroPietrahCents += entry.totalAmountCents;
          }
        }
      }

      const catKey = entry.category || "Sem categoria";
      const prev = categoryMap.get(catKey);
      if (prev) {
        prev.totalAmountCents += entry.totalAmountCents;
        prev.count += 1;
      } else {
        categoryMap.set(catKey, {
          totalAmountCents: entry.totalAmountCents,
          count: 1,
        });
      }
    }

    const byCategory = Array.from(categoryMap.entries())
      .map(([category, stats]) => ({
        category,
        totalAmountCents: stats.totalAmountCents,
        count: stats.count,
      }))
      .sort((a, b) => b.totalAmountCents - a.totalAmountCents);

    const payload: DashboardSummaryDTO = {
      month,
      settlementDay: settingsDoc?.settlementDay ?? 10,
      unsettled: {
        susannaOwesPietrahCents: susannaOwesPietrahUnsettled,
        pietrahOwesSusannaCents: pietrahOwesSusannaUnsettled,
        susannaOwesCount,
        pietrahOwesCount,
      },
      settled: {
        susannaOwesPietrahCents: susannaOwesPietrahSettled,
        pietrahOwesSusannaCents: pietrahOwesSusannaSettled,
      },
      byCategory,
      byPerson: {
        susannaPaidCents,
        pietrahPaidCents,
        susannaCount: susannaPaidCount,
        pietrahCount: pietrahPaidCount,
        totalMonthCents: susannaPaidCents + pietrahPaidCents,
      },
      fuel: {
        carroCents: fuelCarroCents,
        motoCents: fuelMotoCents,
        carroSusannaCents: fuelCarroSusannaCents,
        carroPietrahCents: fuelCarroPietrahCents,
        motoSusannaCents: fuelMotoSusannaCents,
        motoPietrahCents: fuelMotoPietrahCents,
        carroCount: fuelCarroCount,
        motoCount: fuelMotoCount,
        totalCents: fuelCarroCents + fuelMotoCents,
        lastCarro: lastCarroDoc
          ? {
              paidBy: lastCarroDoc.paidBy,
              date: lastCarroDoc.date,
              amountCents: lastCarroDoc.totalAmountCents,
            }
          : null,
        lastMoto: lastMotoDoc
          ? {
              paidBy: lastMotoDoc.paidBy,
              date: lastMotoDoc.date,
              amountCents: lastMotoDoc.totalAmountCents,
            }
          : null,
      },
      totalEntriesCount: monthEntries.length,
      settlements: monthSettlements.map(serializeSettlement),
      recentEntries: monthEntries.slice(0, 3).map(serializeEntry),
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Error loading dashboard:", error);
    return NextResponse.json(
      { error: "Erro ao carregar resumo do mês." },
      { status: 500 }
    );
  }
}
