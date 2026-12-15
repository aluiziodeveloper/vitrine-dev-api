// Lower case and no accents: "Mensageria" matches "mensageria", "Fila" matches "fila".
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Whether the project's text names the requirement: the evidence the code accepts. */
export function provesRequirement(projectText: string, requirement: string) {
  return normalize(projectText).includes(normalize(requirement.trim()));
}
