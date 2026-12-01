import { z } from "zod";

export const pinSchema = z.object({
  pin: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "O PIN deve ter exatamente 4 dígitos."),
});

export type PinInput = z.infer<typeof pinSchema>;
