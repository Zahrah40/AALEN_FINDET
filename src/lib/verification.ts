//This handles ownership answer comparison.

import "server-only";

import {
  createHash,
  timingSafeEqual,
} from "crypto";

export function normalizeAnswer(answer: string): string {
  return answer
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("de-DE")
    .replace(/\s+/g, " ");
}

export function hashAnswer(answer: string): string {
  return createHash("sha256")
    .update(normalizeAnswer(answer))
    .digest("hex");
}

export function verifyAnswer(
  submittedAnswer: string,
  storedHash: string
): boolean {
  const submittedHash = Buffer.from(
    hashAnswer(submittedAnswer),
    "hex"
  );

  const expectedHash = Buffer.from(storedHash, "hex");

  if (submittedHash.length !== expectedHash.length) {
    return false;
  }

  return timingSafeEqual(submittedHash, expectedHash);
}