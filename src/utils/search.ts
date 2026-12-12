export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim()
}

export function matchesSearch(
  query: string,
  values: string[],
): boolean {
  const normalizedQuery = normalizeText(query)

  if (!normalizedQuery) return true

  const searchableText = normalizeText(
    values.join(' ')
  )

  return normalizedQuery
    .split(/\s+/)
    .every((word) => searchableText.includes(word))
}