import type { MatchResult } from "@/types/item";

export interface LostFoundItem {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  date: string;
  imageUrl?: string | null;
  type: "lost" | "found";
}

const germanStopWords = new Set([
  "aber", "alle", "als", "also", "am", "an", "auch", "auf", "aus", "bei",
  "bin", "bis", "das", "dass", "dem", "den", "der", "des", "die", "ein",
  "eine", "einer", "eines", "er", "es", "fur", "hat", "ich", "im", "in",
  "ist", "mit", "oder", "sich", "sie", "und", "von", "war", "was", "wie", "zu",
]);

function getWords(text: string): Set<string> {
  return new Set(
    text
      .toLocaleLowerCase("de-DE")
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .split(/\s+/)
      .filter((word) => word.length > 2 && !germanStopWords.has(word)),
  );
}

export function findMatches(
  input: LostFoundItem,
  items: LostFoundItem[],
  limit = 30,
): MatchResult[] {
  const searchWords = getWords(`${input.title} ${input.description}`);

  return items
    .filter((item) => item.type === "found")
    .map((item) => {
      const itemWords = getWords(`${item.title} ${item.description}`);
      const sharedWords = [...searchWords].filter((word) => itemWords.has(word));
      const explanations: string[] = [];

      // Description similarity: up to 60 points.
      const wordScore = searchWords.size
        ? Math.round((sharedWords.length / searchWords.size) * 60)
        : 0;
      let score = wordScore;

      if (sharedWords.length > 0) {
        explanations.push("Beschreibung enthält passende Begriffe");
      }

      // Category match: 25 points.
      if (
        input.category.toLocaleLowerCase("de-DE") ===
        item.category.toLocaleLowerCase("de-DE")
      ) {
        score += 25;
        explanations.push("Kategorie stimmt überein");
      }

      // The current report format stores place names rather than coordinates.
      const inputLocation = input.location.trim().toLocaleLowerCase("de-DE");
      const itemLocation = item.location.trim().toLocaleLowerCase("de-DE");
      if (inputLocation && inputLocation === itemLocation) {
        score += 15;
        explanations.push("Fundort stimmt überein");
      }

      return {
        itemId: item.id,
        score: Math.min(score, 100),
        explanation:
          explanations.length > 0
            ? explanations
            : ["Nur geringe Übereinstimmung gefunden"],
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(0, Math.floor(limit)));
}
