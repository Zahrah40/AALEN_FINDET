//This file uses OpenAI's GPT-4o-mini model to analyze images and 
// give descriptive information about lost or found items.

import OpenAI from "openai";
import { z } from "zod";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export const ItemAnalysisSchema = z.object({
  title: z.string(),
  category: z.string(),
  description: z.string(),
  color: z.string(),
  identifyingFeatures: z.array(z.string())
});

export type ItemAnalysis = z.infer<typeof ItemAnalysisSchema>;

export async function analyzeItemImage(
  imageBase64: string
): Promise<ItemAnalysis> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OpenAI API key is not configured.");
  }

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `
You are an AI assistant for AalenFindet,
a lost-and-found platform in Aalen, Germany.

Analyze uploaded item images and identify visible details.

Return:
- A short item title
- A suitable category
- A concise visual description
- The item's visible color
- Distinctive visible features

Only describe details that can reasonably be observed.
Do not invent brand names, ownership information,
serial numbers, or hidden characteristics.

Return valid JSON only.
        `
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Analyze this lost or found item."
          },
          {
            type: "image_url",
            image_url: {
              url: imageBase64
            }
          }
        ]
      }
    ],
    response_format: {
      type: "json_object"
    },
    temperature: 0.3
  });

  const content = response.choices[0]?.message?.content;

  if (!content) {
    throw new Error("AI analysis returned an empty response.");
  }

  const parsed = JSON.parse(content);

  return ItemAnalysisSchema.parse(parsed);
}
