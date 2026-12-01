import { z } from "zod";

export const createSettlementSchema = z
  .object({
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido."),
    mode: z.enum(["separate", "offset"]),
    // Required when mode === "separate": which direction is being settled
    direction: z.enum(["susanna_to_pietrah", "pietrah_to_susanna"]).optional(),
    settledBy: z.enum(["susanna", "pietrah"]),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "separate" && !data.direction) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["direction"],
        message: "Informe qual direção está sendo quitada.",
      });
    }
  });

export type CreateSettlementInput = z.infer<typeof createSettlementSchema>;
