// Lower case and no accents: "Mensageria" matches "mensageria", "Fila" matches "fila".
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

// Any character a regular expression gives a meaning to, so "node.js" or "c++" is plain text.
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Whether the project's text names the requirement: the evidence the code accepts.
 * Whole words only: "Go" is not in "Google", nor "Scala" in "escalável".
 */
export function provesRequirement(projectText: string, requirement: string) {
  const term = escapeRegExp(normalize(requirement.trim()));
  // No letter or digit right before or after the term.
  const wholeWord = new RegExp(
    `(?<![\\p{L}\\p{N}])${term}(?![\\p{L}\\p{N}])`,
    'u',
  );
  return wholeWord.test(normalize(projectText));
}

/**
 * The job description, one sentence at a time. The model reads each alone,
 * so an order hidden in one sentence cannot erase the requirements of another.
 */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}
