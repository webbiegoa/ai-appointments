import { z } from "zod";

export const nlInputSchema = z.object({
  utterance: z.string().min(1),
});

export const inputSchema = z.object({
  actor_type: z.enum(["provider", "patient"]).optional(),
  provider_id: z.string().optional(),
  patient_id: z.string().optional(),
  auth: z.boolean().optional(),
  date_range: z.object({
    from: z.string().optional(),
    to: z.string().optional()
  }).optional()
});

export const outputSchema = z.object({
  needs_clarification: z.boolean(),
  question: z.string().nullable(),
  query: z.string().nullable(),
  validated_input: z.record(z.any()).nullable()
});

export const interpretOutputSchema = z.object({
  actor_type: z.enum(["provider", "patient"]).nullable(),
  name: z.string().nullable(),
  date_range: z
    .object({
      from: z.string().nullable(),
      to: z.string().nullable()
    })
    .nullable(),
  needs_clarification: z.boolean(),
  question: z.string().nullable()
});
