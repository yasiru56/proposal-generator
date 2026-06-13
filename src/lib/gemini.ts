import {
  GoogleGenerativeAI,
  SchemaType,
  type ResponseSchema,
} from "@google/generative-ai";
import { z } from "zod";
import {
  buildGenerationMessages,
  type GenerateInput,
} from "./proposal-template";
import type { ProposalContent } from "@/types/proposal";

// gemini-2.5-flash is free + fast. Override with GEMINI_MODEL if it changes.
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

let _client: GoogleGenerativeAI | null = null;
function client() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set");
  }
  if (!_client) _client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return _client;
}

/**
 * Structured-output schema for Gemini. Mirrors ProposalContent, except
 * `amount` is in MAJOR currency units (dollars) per the prompt; we convert to
 * cents below. Gemini's schema is a subset of OpenAPI and uses `SchemaType`.
 */
const RESPONSE_SCHEMA: ResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    coverTitle: { type: SchemaType.STRING },
    coverSubtitle: { type: SchemaType.STRING },
    preparedFor: { type: SchemaType.STRING },
    preparedBy: { type: SchemaType.STRING },
    sections: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          id: { type: SchemaType.STRING },
          heading: { type: SchemaType.STRING },
          body: { type: SchemaType.STRING },
        },
        required: ["id", "heading", "body"],
      },
    },
    pricing: {
      type: SchemaType.OBJECT,
      properties: {
        items: {
          type: SchemaType.ARRAY,
          items: {
            type: SchemaType.OBJECT,
            properties: {
              id: { type: SchemaType.STRING },
              name: { type: SchemaType.STRING },
              description: { type: SchemaType.STRING },
              amount: { type: SchemaType.NUMBER },
              quantity: { type: SchemaType.NUMBER },
            },
            required: ["id", "name", "description", "amount", "quantity"],
          },
        },
        note: { type: SchemaType.STRING },
      },
      required: ["items", "note"],
    },
    terms: { type: SchemaType.STRING },
    ctaLabel: { type: SchemaType.STRING },
  },
  required: [
    "coverTitle",
    "coverSubtitle",
    "preparedFor",
    "preparedBy",
    "sections",
    "pricing",
    "terms",
    "ctaLabel",
  ],
};

// Validates the raw model output (amounts in major units).
const GeneratedSchema = z.object({
  coverTitle: z.string(),
  coverSubtitle: z.string(),
  preparedFor: z.string(),
  preparedBy: z.string(),
  sections: z.array(
    z.object({ id: z.string(), heading: z.string(), body: z.string() }),
  ),
  pricing: z.object({
    items: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        description: z.string(),
        amount: z.number(),
        quantity: z.number(),
      }),
    ),
    note: z.string(),
  }),
  terms: z.string(),
  ctaLabel: z.string(),
});

/**
 * Generate complete, client-ready proposal content with Google Gemini.
 * Returns a normalized ProposalContent with pricing amounts in CENTS.
 *
 * Same name + input + output as before, so the rest of the app is unchanged.
 */
export async function generateProposalContent(
  input: GenerateInput,
): Promise<ProposalContent> {
  const { system, user } = buildGenerationMessages(input);

  const model = client().getGenerativeModel({
    model: MODEL,
    systemInstruction: system,
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.7,
      maxOutputTokens: 8192,
    },
  });

  let text: string;
  try {
    const result = await model.generateContent(user);
    const response = result.response;
    if (response.promptFeedback?.blockReason) {
      throw new Error("The request was blocked by the model's safety filters.");
    }
    text = response.text();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Gemini generation failed";
    throw new Error(msg);
  }

  if (!text) throw new Error("No content returned from the model.");

  let parsed: z.infer<typeof GeneratedSchema>;
  try {
    parsed = GeneratedSchema.parse(JSON.parse(text));
  } catch {
    throw new Error("The model returned content in an unexpected shape.");
  }

  // Normalize: ensure stable ids and convert major-unit amounts -> cents.
  const content: ProposalContent = {
    coverTitle: parsed.coverTitle,
    coverSubtitle: parsed.coverSubtitle || undefined,
    preparedFor: parsed.preparedFor,
    preparedBy: parsed.preparedBy,
    sections: parsed.sections.map((s, i) => ({
      id: s.id?.trim() || `section-${i + 1}`,
      heading: s.heading,
      body: s.body,
    })),
    pricing: {
      items: parsed.pricing.items.map((item, i) => ({
        id: item.id?.trim() || `item-${i + 1}`,
        name: item.name,
        description: item.description || undefined,
        amount: Math.max(0, Math.round(item.amount * 100)), // dollars -> cents
        quantity: Math.max(1, Math.round(item.quantity || 1)),
      })),
      note: parsed.pricing.note || undefined,
    },
    terms: parsed.terms || undefined,
    ctaLabel: parsed.ctaLabel || "Approve & Sign",
  };

  return content;
}
