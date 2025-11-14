import OpenAI from "openai";
import { log } from "./logger";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type LLMOptions = {
  model?: string;
  serviceTier?: "default" | "flex";
  temperature?: number;
};

export async function askLLM(prompt: string, opts: LLMOptions = {}) {
  const model = opts.model ?? process.env.MODEL ?? "gpt-5-mini";
  const serviceTier = opts.serviceTier ?? (process.env.SERVICE_TIER as "default" | "flex") ?? "flex";
  const temperature = opts.temperature ?? 1;

  // OpenAI supports service tier selection at request-level
  // Use service_tier: "priority" when you need faster responses for critical paths. Costs more. 
  // Default to "default" to save. 
  // Ref: service_tier docs. 
  const completion = await client.chat.completions.create({
    model,
    messages: [{ role: "user", content: prompt }],
    temperature,
    // @ts-ignore - the field name follows the docs
    service_tier: serviceTier
  });

  const content = completion.choices?.[0]?.message?.content ?? "";
  log.debug({ model, serviceTier, tokens: completion.usage }, "LLM call completed");
  return content;
}
