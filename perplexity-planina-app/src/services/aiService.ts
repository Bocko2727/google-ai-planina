import { GoogleGenAI } from "@google/genai";
import { parseQuery } from "../lib/ai/query-parser";
import { buildResponse } from "../lib/ai/response-builder";
import { matchRoutes } from "../lib/ai/route-matcher";
import { DETAILED_ROUTES } from "../data/routes";
import { BULGARIAN_STATIONS } from "../data/stations";

export interface AssistantAnswer {
  text: string;
  routeRefs: string[];
}

const EDGE_FUNCTION_URL =
  "https://mdqucjligktvfoxlxwcz.supabase.co/functions/v1/ai-assistant";

const FALLBACK_MIN_DELAY_MS = 500;
const FALLBACK_MAX_EXTRA_DELAY_MS = 1000;

function think(): Promise<void> {
  const delay = FALLBACK_MIN_DELAY_MS + Math.random() * FALLBACK_MAX_EXTRA_DELAY_MS;
  return new Promise((resolve) => setTimeout(resolve, delay));
}

/** Call Gemini 3.1 Pro Preview with Thinking Mode (HIGH) if key is present */
async function askGemini(question: string): Promise<string | null> {
  const apiKey =
    (typeof process !== "undefined" && process.env?.GEMINI_API_KEY) ||
    (import.meta as any).env?.VITE_GEMINI_API_KEY;

  if (!apiKey) return null;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const routesSummary = DETAILED_ROUTES.map((r) => ({
      id: r.id,
      name: r.name,
      region: r.region,
      difficulty: r.difficulty,
      km: r.distanceKm,
      gainM: r.gainM,
      lossM: r.lossM,
      season: r.season,
      transport: r.transport?.summary,
      huts: r.huts?.map((h) => `${h.name} (${h.elevation}m, тел: ${h.officialPhone || h.altPhone || "няма"})`).join(", "),
    }));

    const stationsSummary = BULGARIAN_STATIONS.map((s) => ({
      name: s.name,
      city: s.city,
      type: s.type,
      operatingLines: s.operatingLines,
      contacts: s.contactsOrInfo,
    }));

    const systemPrompt = `Ти си експертен български планински и транспортен асистент Planana.
Имаш достъп до следната потвърдена база данни за маршрути и ЖП/автогари в България:

МАРШРУТИ:
${JSON.stringify(routesSummary, null, 2)}

ТРАНСПОРТНИ ХАБОВЕ И ГАРИ:
${JSON.stringify(stationsSummary, null, 2)}

Инструкции:
1. Отговаряй подробно, любезно и с висока точност на български език.
2. Когато потребителят пита за маршрут, посочи точни километри, денивелация, хижи, телефони за връзка и конкретен транспорт (БДЖ, автобуси, лифтове).
3. При липса на ЖП гара в даден град (напр. Смолян), разясни ЖП линията до най-близката гара (напр. Пловдив/Асеновград) и последващия автобусен транспорт.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: `${systemPrompt}\n\nВъпрос от потребителя: ${question}`,
      config: {
        thinkingConfig: {
          thinkingLevel: "HIGH",
        },
      },
    });

    if (response.text && response.text.length > 0) {
      return response.text;
    }
    return null;
  } catch (e) {
    console.warn("Gemini API call failed, falling back:", e);
    return null;
  }
}

/** Call the LLM-powered Edge Function as secondary fallback. */
async function askLLM(question: string): Promise<string | null> {
  try {
    const res = await fetch(EDGE_FUNCTION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });

    if (!res.ok) return null;

    const data = await res.json();
    if (typeof data.answer === "string" && data.answer.length > 0) {
      return data.answer;
    }
    return null;
  } catch {
    return null;
  }
}

/** Rule-based fallback — uses only local route data, no network calls. */
async function askRuleBased(question: string): Promise<AssistantAnswer> {
  await think();
  const query = parseQuery(question);
  const matches = matchRoutes(query);
  return {
    text: buildResponse(matches, query),
    routeRefs:
      query.intent === "gear_advice" ? [] : matches.map((match) => String(match.route.id)),
  };
}

/** Answer a question and report which real routes the answer is based on. */
export async function askAssistantDetailed(question: string): Promise<AssistantAnswer> {
  // 1. Try Gemini 3.1 Pro with High Thinking Level first
  const geminiAnswer = await askGemini(question);
  if (geminiAnswer) {
    return { text: geminiAnswer, routeRefs: [] };
  }

  // 2. Try Edge Function LLM
  const llmAnswer = await askLLM(question);
  if (llmAnswer) {
    return { text: llmAnswer, routeRefs: [] };
  }

  // 3. Fallback: rule-based system
  return askRuleBased(question);
}

export async function askAssistant(question: string): Promise<string> {
  const answer = await askAssistantDetailed(question);
  return answer.text;
}
