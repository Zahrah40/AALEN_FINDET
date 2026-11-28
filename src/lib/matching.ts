//It compares the lost-item description with each found item, 
// adds points for a matching category and nearby location, 
// then returns the best candidates first.

import type { MatchResult, PublicItem } from "@/types/item";

type MatchInput = {
  description: string;
  category?: string;
  location?: {
    label: string;
    lat: number;
    lng: number;
  };
};

const germanStopWords = new Set([
  "aber", "alle", "als", "am", "an", "auch", "auf", "aus", "bei", "bin",
  "bis", "das", "dass", "dem", "den", "der", "des", "die", "ein", "eine",
  "einer", "eines", "er", "es", "für", "hat", "ich", "im", "in", "ist",
  "mit", "oder", "sich", "sie", "und", "von", "war", "was", "wie", "zu",
]);

function getWords(text: string): Set<string> {
  return new Set(
    text
      .toLocaleLowerCase("de-DE")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .split(/\s+/)
      .filter((word) => word.length > 2 && !germanStopWords.has(word)),
  );
}

function getDistanceKm(
  first: { lat: number; lng: number },
  second: { lat: number; lng: number },
): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latDifference = radians(second.lat - first.lat);
  const lngDifference = radians(second.lng - first.lng);

  const a =
    Math.sin(latDifference / 2) ** 2 +
    Math.cos(radians(first.lat)) *
      Math.cos(radians(second.lat)) *
      Math.sin(lngDifference / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findMatches(
  input: MatchInput,
  items: PublicItem[],
): MatchResult[] {
  const searchWords = getWords(input.description);

  return items
    .filter((item) => item.type === "found")
    .map((item) => {
      const itemWords = getWords(`${item.title} ${item.publicDescription}`);
      const sharedWords = [...searchWords].filter((word) => itemWords.has(word));
      const explanations: string[] = [];

      // Description similarity: up to 60 points.
      const wordScore =
        searchWords.size === 0
          ? 0
          : Math.round((sharedWords.length / searchWords.size) * 60);

      let score = wordScore;

      if (sharedWords.length > 0) {
        explanations.push("Beschreibung enthält passende Begriffe");
      }

      // Category match: 25 points.
      if (
        input.category &&
        input.category.toLocaleLowerCase("de-DE") ===
          item.category.toLocaleLowerCase("de-DE")
      ) {
        score += 25;
        explanations.push("Kategorie stimmt überein");
      }

      // Nearby location: up to 15 points.
      if (input.location) {
        const distanceKm = getDistanceKm(input.location, item.location);

        if (distanceKm <= 1) {
          score += 15;
          explanations.push("Fundort liegt in der Nähe");
        } else if (distanceKm <= 3) {
          score += 10;
          explanations.push("Fundort liegt relativ nah");
        } else if (distanceKm <= 8) {
          score += 5;
          explanations.push("Fundort liegt im weiteren Umkreis");
        }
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
    .sort((a, b) => b.score - a.score);
}