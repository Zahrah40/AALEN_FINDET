import { NextResponse } from "next/server";

const supportedLanguages = new Set(["en", "de", "fr", "es", "it", "tr", "ar", "uk", "pl", "ro"]);

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "translation_unavailable" }, { status: 503 });
  let body: { text?: unknown; targetLanguage?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "invalid_request" }, { status: 400 }); }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const targetLanguage = typeof body.targetLanguage === "string" ? body.targetLanguage : "";
  if (!text || text.length > 300 || !supportedLanguages.has(targetLanguage)) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4o-mini", temperature: 0, messages: [{ role: "system", content: `Translate the lost-and-found item title into ${targetLanguage}. Preserve identifying details, brands, and condition. Return only the translation.` }, { role: "user", content: text }] }) });
    if (!response.ok) throw new Error("translation_provider_error");
    const result = await response.json();
    const translation = result.choices?.[0]?.message?.content?.trim();
    if (!translation || typeof translation !== "string") throw new Error("empty_translation");
    return NextResponse.json({ translation });
  } catch { return NextResponse.json({ error: "translation_failed" }, { status: 502 }); }
}
