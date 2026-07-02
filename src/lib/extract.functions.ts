import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { DEFAULT_LAB_PARAMS } from "./lab-params";

const InputSchema = z.object({
  imageDataUrl: z.string(),
  mimeType: z.string(),
  hint: z.string().optional(),
});

const SYSTEM_PROMPT = `You are a medical data extraction assistant for laboratory reports (Persian and English, often mixed).
Extract structured data from the report image and return ONLY valid JSON, no prose, no markdown fences.

Schema:
{
  "patientId": string | null,      // hospital / patient / admission number if visible
  "age": string | null,
  "sex": "M" | "F" | null,
  "admissionDate": "YYYY-MM-DD" | null,
  "dischargeDate": "YYYY-MM-DD" | null,
  "reportDate": "YYYY-MM-DD" | null,   // date this specific report was drawn
  "values": [
    {
      "parameter": string,          // canonical English name from provided list
      "value": number | string,
      "unit": string | null,
      "date": "YYYY-MM-DD" | null,  // fall back to reportDate
      "confidence": number          // 0..1
    }
  ],
  "ocrText": string                 // raw text you read (for auditing)
}

Rules:
- Convert Persian/Jalali dates to Gregorian ISO YYYY-MM-DD when possible; otherwise leave the string as printed under "reportDate".
- Convert Persian digits (۰-۹) to Western digits (0-9).
- Use the canonical parameter names from this list when a value matches: ${DEFAULT_LAB_PARAMS.map((p) => p.name).join(", ")}.
- Include a value only if you actually see it. Do not invent.
- confidence reflects OCR + interpretation certainty.
- Return {} with empty values array if nothing is a lab report.`;

export const extractFromImage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => InputSchema.parse(d))
  .handler(async ({ data }): Promise<any> => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY missing");

    const body = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: data.hint
                ? `Context: ${data.hint}\nExtract the lab data as JSON.`
                : "Extract the lab data as JSON.",
            },
            { type: "image_url", image_url: { url: data.imageDataUrl } },
          ],
        },
      ],
      response_format: { type: "json_object" },
    };

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": key,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const t = await res.text();
      throw new Error(`AI Gateway ${res.status}: ${t.slice(0, 300)}`);
    }
    const json = await res.json();
    const content: string = json.choices?.[0]?.message?.content ?? "{}";
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(content);
    } catch {
      const m = content.match(/\{[\s\S]*\}/);
      if (m) parsed = JSON.parse(m[0]);
    }
    return parsed;
  });
