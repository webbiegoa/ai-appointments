import "dotenv/config";
import express from "express";
import { nlInputSchema,inputSchema, outputSchema } from "./validate";
import { initDb,findProvidersByNameLike, getAppointmentsByProvider  } from "./db";
import { APPOINTMENTS_PROMPT_VERSION, buildAppointmentsPrompt } from "./prompts/prompt";
import {interpretUtterance} from "./prompts/interpretPrompt";
import { askLLM } from "./llm";
import { log } from "./logger";
import { initRedis, getCache, setCache } from "./cache";
import crypto from "crypto";
import { authMiddleware } from "./auth";

initDb();

const app = express();
app.use(express.json());
// after creating app, before listen
await initRedis();

function getAuthContext() {
  const userId = process.env.AUTH_USER_ID ?? "pat_anu";
  return { user_id: userId, auth: true };
}

/**
 * POST /appointments/from-text
 * body: { utterance: string }
 */
app.post("/appointments/from-text", async (req, res) => {
  try {
    const { utterance } = nlInputSchema.parse(req.body);
    const { user_id, auth } = getAuthContext();

    // 1. LLM interprets natural language into structured fields
    const interpret = await interpretUtterance({ utterance, auth, user_id });

    if (interpret.needs_clarification) {
      return res.status(200).json({
        stage: "interpretation",
        needs_clarification: true,
        question: interpret.question,
        data: interpret
      });
    }

    if (!interpret.actor_type || !interpret.name) {
      return res.status(200).json({
        stage: "interpretation",
        needs_clarification: true,
        question: "Are you referring to a provider or a patient. Please specify the full name.",
        data: interpret
      });
    }

    // For now we handle only provider side. you can extend this to patients later.
    if (interpret.actor_type !== "provider") {
      return res.status(200).json({
        stage: "interpretation",
        needs_clarification: true,
        question: "This endpoint currently supports provider based searches only. Please specify a provider name like 'Dr. Sam'.",
        data: interpret
      });
    }

    // 2. backend safely resolves provider name to IDs using SQLite
    const providers = await findProvidersByNameLike(interpret.name);

    if (providers.length === 0) {
      return res.status(200).json({
        stage: "resolution",
        needs_clarification: true,
        question: `No provider found matching "${interpret.name}". Please check the spelling or provide full name.`,
        choices: [],
        data: interpret
      });
    }

    if (providers.length > 1) {
      // ask user to choose which provider
      return res.status(200).json({
        stage: "resolution",
        needs_clarification: true,
        question: `Multiple providers match "${interpret.name}". Please choose one by id.`,
        choices: providers.map(p => ({
          id: p.id,
          name: p.name,
          aliases: p.aliases
        })),
        data: interpret
      });
    }

    const provider = providers[0];

    // 3. fetch appointments directly from DB. no LLM here.
    const appointments = await getAppointmentsByProvider(provider.id);

    return res.status(200).json({
      stage: "appointments",
      needs_clarification: false,
      provider: { id: provider.id, name: provider.name },
      appointments
    });
  } catch (err: any) {
    log.error({ err }, "Error in /appointments/from-text");
    return res.status(400).json({ error: err.message });
  }
});

app.post("/appointments/plan", authMiddleware, async (req, res) => {
  try {
    const parsed = inputSchema.parse(req.body);
    const inputJson = JSON.stringify(parsed);
    log.info(
      { inputJson, promptVersion: APPOINTMENTS_PROMPT_VERSION },
      "Request received"
    );
    const cacheKey =
      `appointments:${APPOINTMENTS_PROMPT_VERSION}:` +
      crypto.createHash("sha256").update(inputJson).digest("hex");
    const cached = await getCache(cacheKey);
    if (cached) {
      log.info({ cacheKey }, "Cache hit");
      const data = JSON.parse(cached);
      const checked = outputSchema.parse(data);
      return res.json(checked);
    }
    const prompt = buildAppointmentsPrompt(inputJson);
    const raw = await askLLM(prompt, {
      model: process.env.MODEL,
      serviceTier: (req.query.tier as "default" | "flex") ?? undefined,
    });

    const match = raw.match(/<JSON>([\s\S]*?)<\/JSON>/);
    if (!match) {
      return res
        .status(422)
        .json({ error: "LLM did not return wrapped JSON", raw });
    }

    let data;
    try {
      data = JSON.parse(match[1]);
    } catch (e) {
      return res.status(422).json({ error: "Invalid JSON from LLM", raw });
    }

    const checked = outputSchema.parse(data);
    await setCache(cacheKey, JSON.stringify(checked), 300); // 5 minutes    
    return res.json(checked);
  } catch (err: any) {
    log.error({ err }, "Request failed");
    return res.status(400).json({ error: err.message });
  }
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`API on http://localhost:${port}`));
