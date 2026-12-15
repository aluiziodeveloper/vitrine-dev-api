// Lower case and no accents: "Mensageria" matches "mensageria", "Fila" matches "fila".
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Whether the project's text names the requirement: the evidence the code accepts. */
export function provesRequirement(projectText: string, requirement: string) {
  return normalize(projectText).includes(normalize(requirement.trim()));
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
