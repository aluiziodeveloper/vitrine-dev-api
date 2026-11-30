export function slugify(title: string): string {
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'projeto';
}

export function uniqueSlug(slug: string, taken: string[]): string {
  if (!taken.includes(slug)) {
    return slug;
  }
  let suffix = 2;
  while (taken.includes(`${slug}-${suffix}`)) {
    suffix++;
  }
  return `${slug}-${suffix}`;
}
