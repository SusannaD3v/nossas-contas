import { z } from "zod";
import { CATEGORIES } from "@/lib/types";

const sisterEnum = z.enum(["susanna", "pietrah"]);
const splitTypeEnum = z.enum(["split_50_50", "full_other", "full_payer"]);
const yearMonthRegex = /^\d{4}-(0[1-9]|1[0-2])$/;
const isoDateRegex = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export const createExpenseSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(2, "Informe uma descrição com pelo menos 2 caracteres.")
      .max(120, "Descrição muito longa (máx. 120 caracteres)."),
    category: z.enum(CATEGORIES).nullable().optional(),
    vehicle: z.enum(["carro", "moto"]).nullable().optional(),
    entryType: z.enum(["expense", "payment"]).optional(),
    paidBy: sisterEnum,
    splitType: splitTypeEnum,
    isInstallment: z.boolean(),
    // For single expenses: full amount in cents; for installments: per-installment amount in cents
    amountCents: z
      .number()
      .int("Valor inválido.")
      .positive("O valor deve ser maior que zero.")
      .max(100_000_000, "Valor muito alto."),
    // Single expense date ("YYYY-MM-DD")
    date: z.string().regex(isoDateRegex, "Data inválida.").optional(),
    // Installment-only fields
    installmentCount: z
      .number()
      .int()
      .min(2, "Mínimo de 2 parcelas.")
      .max(60, "Máximo de 60 parcelas.")
      .optional(),
    startMonth: z.string().regex(yearMonthRegex, "Mês inicial inválido.").optional(),
  })
  .superRefine((data, ctx) => {
    if (data.isInstallment) {
      if (!data.installmentCount) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["installmentCount"],
          message: "Informe a quantidade de parcelas.",
        });
      }
      if (!data.startMonth) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["startMonth"],
          message: "Informe o mês da 1ª parcela.",
        });
      }
    } else if (!data.date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["date"],
        message: "Informe a data do gasto.",
      });
    }
  });

export const updateEntrySchema = z.object({
  description: z
    .string()
    .trim()
    .min(2, "Informe uma descrição com pelo menos 2 caracteres.")
    .max(120, "Descrição muito longa.")
    .optional(),
  category: z.enum(CATEGORIES).nullable().optional(),
  paidBy: sisterEnum.optional(),
  splitType: splitTypeEnum.optional(),
  totalAmountCents: z
    .number()
    .int()
    .positive("O valor deve ser maior que zero.")
    .max(100_000_000)
    .optional(),
  date: z.string().regex(isoDateRegex, "Data inválida.").optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateEntryInput = z.infer<typeof updateEntrySchema>;
