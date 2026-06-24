import express from "express";
import cors from "cors";
import { streamAssistant, resetContext } from "./chat.js";

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err);
});

process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED REJECTION:", err);
});

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

function normalizeTokens(value) {
  if (value == null) return null;
  if (typeof value === "number" || typeof value === "string") return value;
  if (typeof value === "object") {
    if (value.total_tokens != null) return value.total_tokens;
    if (value.totalTokens != null) return value.totalTokens;
    if (value.tokens != null) return normalizeTokens(value.tokens);
    if (value.value != null) return value.value;
    if (value.usage_metadata?.total_tokens != null) {
      return value.usage_metadata.total_tokens;
    }
  }
  return null;
}

function parseJsonObjectFromAssistantText(text) {
  if (!text || typeof text !== "string") throw new Error("Empty assistant text");
  try {
    return JSON.parse(text);
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error("Assistant did not return valid JSON");
  }
}

const QUEST_STEP_ABS_MIN = 5;
const QUEST_STEP_ABS_MAX = 15;

function parseStepCountRange(body) {
  let lo = parseInt(body?.stepCountMin, 10);
  let hi = parseInt(body?.stepCountMax, 10);
  if (!Number.isFinite(lo)) lo = 8;
  if (!Number.isFinite(hi)) hi = lo;
  lo = Math.max(QUEST_STEP_ABS_MIN, Math.min(QUEST_STEP_ABS_MAX, lo));
  hi = Math.max(QUEST_STEP_ABS_MIN, Math.min(QUEST_STEP_ABS_MAX, hi));
  if (lo > hi) { const t = lo; lo = hi; hi = t; }
  return { lo, hi };
}

app.post("/api/chat", async (req, res) => {
  req.setTimeout(0);
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });

  const prompt = req.body?.prompt ?? "";
  try {
    const tokensResult = await streamAssistant(prompt, (text) => {
      res.write(`data: ${JSON.stringify({ text })}\n\n`);
    });
    const tokens = normalizeTokens(tokensResult?.tokens ?? tokensResult ?? null);
    const tokensEstimated = !!tokensResult?.estimated;
    console.log("Stream finished, tokens:", tokens, "estimated:", tokensEstimated);
    res.write(`data: ${JSON.stringify({ done: true, tokens, tokensEstimated })}\n\n`);
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: String(err) })}\n\n`);
  } finally {
    res.end();
  }
});

app.post("/api/quest", async (req, res) => {
  const body = req.body || {};
  const { difficulty, theme } = body;
  const topic = body.location != null ? String(body.location).trim() : "";

  const { lo: stepLo, hi: stepHi } = parseStepCountRange(body);

  const stepItemFields =
      "id, clue, riddle, hints (array van 3 strings, progressief behulpzaam maar NOOIT het antwoord letterlijk), answer (exact kort correct antwoord), estimatedTimeMinutes";

  const stepsSpec =
      stepLo === stepHi
          ? `steps (array van exact ${stepLo} objecten, elk met: ${stepItemFields})`
          : `steps (array van exact K objecten waarbij K een door jou gekozen geheel getal is met ${stepLo} ≤ K ≤ ${stepHi} (grenzen inbegrepen); kies K willekeurig en noem dit getal nergens in het JSON; elk object heeft: ${stepItemFields})`;

  const stepsInstruction =
      stepLo === stepHi
          ? `Maak precies ${stepLo} VRAGEN.`
          : `Kies willekeurig een geheel getal K met ${stepLo} ≤ K ≤ ${stepHi} (grenzen inbegrepen) en vul steps met precies K items. Noem K nergens in het JSON.`;

  const jsonFields = `title, summary, difficulty, theme, experienceType (string: exact "quiz"), ${stepsSpec}, safetyNotes, printableText`;

  const prompt = `Je bent een assistent die een QUIZ genereert.
Reageer ALLEEN met één JSON-object, geen extra tekst.
Het JSON-object moet deze velden hebben: ${jsonFields}.
Context: onderwerp/thema-idee: ${topic || "algemeen"}, moeilijkheid: ${difficulty || "gemiddeld"}, thema: ${theme || "detective"}.
${stepsInstruction} Gebruik het veld riddle voor de vraagtekst. clue mag een korte kop zijn.
KRITIEK: ELKE vraag MOET exact 3 VERSCHILLENDE hints hebben:
- Hint 1: Breed, contextueel, geen direct antwoord
- Hint 2: Specifieker, nog steeds geen exact antwoord
- Hint 3: Zeer nabij het antwoord maar NIET het exacte antwoord
Geen hypothetische of vage vragen; concrete antwoorden.
experienceType in JSON moet exact "quiz" zijn.`;

  try {
    const result = await streamAssistant(prompt);
    const text = result?.message ?? "";
    const json = parseJsonObjectFromAssistantText(text);
    json.experienceType = "quiz";

    const tokens = Number(normalizeTokens(result?.tokens ?? null)) || 0;
    res.json({ quest: json, tokens: tokens > 0 ? tokens : null });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.post("/api/reset-context", (req, res) => {
  resetContext();
  res.json({ success: true });
});

app.listen(process.env.EXPRESS_PORT, () =>
    console.log(`Server on http://localhost:${process.env.EXPRESS_PORT}`),
);