import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { DEFAULT_LAB_PARAMS } from "./lab-params";

const InputSchema = z.object({
  imageDataUrl: z.string(),
  mimeType: z.string(),
  hint: z.string().optional(),
  focusParams: z.array(z.string()).optional(),
  fallbackGeminiKey: z.string().optional(),
  fallbackGeminiModel: z.string().optional(),
});

function buildSystemPrompt(focusParams?: string[]) {
  const paramList = focusParams && focusParams.length
    ? focusParams.join(", ")
    : DEFAULT_LAB_PARAMS.map((p) => p.name).join(", ");
  return `You are a medical data extraction assistant for laboratory reports (Persian and English, often mixed).
Extract structured data from the report image and return ONLY valid JSON, no prose, no markdown fences.

Schema:
{
  "patientId": string | null,      // hospital / patient / admission / medical record number if visible
  "patientName": string | null,    // patient's full name (Persian or English) as printed
  "age": string | null,
  "sex": "M" | "F" | null,
  "admissionDate": "YYYY-MM-DD" | null,
  "dischargeDate": "YYYY-MM-DD" | null,
  "reportDate": "YYYY-MM-DD" | null,   // sample/collection date of this specific report
  "values": [
    {
      "parameter": string,          // canonical English name from list below
      "value": number | string,
      "unit": string | null,
      "date": "YYYY-MM-DD" | null,  // per-value date if the table shows one; else fall back to reportDate
      "confidence": number          // 0..1
    }
  ],
  "ocrText": string
}

Rules:
- Convert Persian/Jalali dates to Gregorian ISO YYYY-MM-DD when possible.
- Convert Persian digits (۰-۹) to Western digits (0-9).
- Lab tables often have multiple date columns (sample date, receive date, report date). Use the SAMPLE/COLLECTION date for each value's "date".
- ${focusParams && focusParams.length ? "ONLY extract these parameters (skip everything else)" : "Use canonical names from this list when values match"}: ${paramList}.
- Include a value only if you actually see it. Do not invent.
- Return {"values": []} if no lab data is present.`;
}

function parseJson(content: string): Record<string, unknown> {
  try {
    return JSON.parse(content);
  } catch {
    const m = content.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    return {};
  }
}

async function callLovable(key: string, systemPrompt: string, hint: string | undefined, imageDataUrl: string) {
  const body = {
    model: "google/gemini-3-flash-preview",
    messages: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: [
          { type: "text", text: hint ? `Context: ${hint}\nExtract the lab data as JSON.` : "Extract the lab data as JSON." },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ],
      },
    ],
    response_format: { type: "json_object" },
  };
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": key },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const t = await res.text();
    const err = new Error(`AI Gateway ${res.status}: ${t.slice(0, 300)}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  const json = await res.json();
  return parseJson(json.choices?.[0]?.message?.content ?? "{}");
}

async function callGeminiDirect(apiKey: string, model: string, systemPrompt: string, hint: string | undefined, imageDataUrl: string, mimeType: string) {
  // Convert data URL to base64
  const b64 = imageDataUrl.includes(",") ? imageDataUrl.split(",")[1] : imageDataUrl;
  const userText = hint ? `Context: ${hint}\nExtract the lab data as JSON.` : "Extract the lab data as JSON.";
  const body = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: [
      {
        role: "user",
        parts: [
          { text: userText },
          { inline_data: { mime_type: mimeType, data: b64 } },
        ],
      },
    ],
    generationConfig: { responseMimeType: "application/json" },
  };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Gemini direct ${res.status}: ${t.slice(0, 300)}`);
  }
  const json = await res.json();
  const text = json.candidates?.[0]?.content?.parts?.map((p: any) => p.text).filter(Boolean).join("") ?? "{}";
  return parseJson(text);
}

export const extractFromImage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => InputSchema.parse(d))
  .handler(async ({ data }): Promise<any> => {
    const systemPrompt = buildSystemPrompt(data.focusParams);
    const lovableKey = process.env.LOVABLE_API_KEY;
    const fallbackKey = data.fallbackGeminiKey?.trim();
    const fallbackModel = data.fallbackGeminiModel?.trim() || "gemini-2.5-flash";

    try {
      if (!lovableKey) throw Object.assign(new Error("LOVABLE_API_KEY missing"), { status: 402 });
      return { ...(await callLovable(lovableKey, systemPrompt, data.hint, data.imageDataUrl)), _provider: "lovable" };
    } catch (e) {
      const status = (e as { status?: number }).status;
      const isCreditOrLimit = status === 402 || status === 429 || status === 401 || status === 403;
      if (isCreditOrLimit && fallbackKey) {
        const result = await callGeminiDirect(fallbackKey, fallbackModel, systemPrompt, data.hint, data.imageDataUrl, data.mimeType);
        return { ...result, _provider: "gemini-direct", _fallbackReason: `Lovable AI ${status ?? "error"}` };
      }
      throw e;
    }
  });

