export function generateSlug(name = 'birthday') {
  const base =
    String(name)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30) || 'birthday'

  const unique =
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

  return `${base}-${unique}`
}
