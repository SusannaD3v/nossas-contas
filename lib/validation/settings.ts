import { z } from "zod";

export const updateSettingsSchema = z.object({
  settlementDay: z
    .number()
    .int("Informe um dia inteiro.")
    .min(1, "Escolha um dia entre 1 e 28.")
    .max(28, "Escolha um dia entre 1 e 28."),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
