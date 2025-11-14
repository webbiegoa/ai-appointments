import {NaturalLanguageInput, InterpretResult} from "../types";
import { askLLM } from "../llm";
import { interpretOutputSchema } from "../validate";
import { getCache, setCache } from "../cache";
import {log} from "../logger";
import crypto from "crypto";

export const INTERPRET_PROMPT_VERSION = "interpret_v1";

function buildInterpretPrompt(input: NaturalLanguageInput): string {
  const inputJson = JSON.stringify(input);

  return `
You are a healthcare backend interpreter.
Your job is to convert natural language appointment requests into structured fields.

Rules:
- Identify if the user is referring to a provider or a patient.
- Extract the name exactly as written, without adding titles that are not present.
- If actor is unclear, set actor_type to null and ask a clarifying question.
- Do NOT invent provider_id or patient_id. Never output any IDs.
- If date range is mentioned (like "next week", "tomorrow", "on Friday"), convert it to ISO date strings if possible, otherwise leave as null and ask a question.
- If you lack enough information, set needs_clarification = true and provide a concise question.
- You are not allowed to fabricate data.

Prompt version: ${INTERPRET_PROMPT_VERSION}

Input JSON:
${inputJson}

Output format (JSON only, no commentary):
{
  "actor_type": "provider" | "patient" | null,
  "name": string | null,
  "date_range": { "from": string | null, "to": string | null } | null,
  "needs_clarification": boolean,
  "question": string | null
}
`;
}

function cacheKeyForInterpret(input: NaturalLanguageInput, model: string) {
  const hash = crypto
    .createHash("sha256")
    .update(JSON.stringify(input))
    .digest("hex")
    .slice(0, 16);
  return `interpret:${INTERPRET_PROMPT_VERSION}:${model}:${hash}`;
}

export async function interpretUtterance(
  input: NaturalLanguageInput
): Promise<InterpretResult> {
  const model = process.env.MODEL ?? "gpt-4.1-mini";
  const key = cacheKeyForInterpret(input, model);
  

  // 1. Try Redis cache
  const cached = await getCache(key);
  if (cached) {
    log.debug({ key }, "Interpretation cache hit");
    const parsed = JSON.parse(cached);
    return interpretOutputSchema.parse(parsed);
  }

  log.debug({ key }, "Interpretation cache miss. Calling LLM");

  // 2. Build prompt and call LLM
  const prompt = buildInterpretPrompt(input);
  const raw = await askLLM(prompt, { model, serviceTier: "default" });

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    // If LLM returns bad JSON, you can add a second-chance prompt here.
    throw new Error("LLM did not return valid JSON for interpretation");
  }

  const checked = interpretOutputSchema.parse(data);

  // 3. Cache result with TTL of 10 minutes
  await setCache(key, JSON.stringify(checked), 600);

  return checked;
}
