interface IndexedProject {
  title: string;
  summary: string | null;
  description: string | null;
  technologies: { name: string }[];
}

/** What the search reads of a project: the text that becomes its vector. */
export function projectText(project: IndexedProject): string {
  const technologies = project.technologies.map((t) => t.name).join(', ');
  return [
    `${project.title}.`,
    project.summary,
    project.description,
    `Tecnologias: ${technologies}.`,
  ]
    .filter(Boolean)
    .join(' ');
}
