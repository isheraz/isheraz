/** Cadence must stay off the public site until Sheraz says otherwise. */
export function isHiddenVenture(p: {
  slug?: string | null
  name?: string | null
  href?: string | null
  url?: string | null
  id?: string | null
}) {
  const slug = String(p.slug || p.id || '').toLowerCase()
  const name = String(p.name || '').toLowerCase()
  const href = String(p.href || p.url || '').toLowerCase()
  return slug === 'cadence' || name === 'cadence' || /\bcadence\b/.test(name) || href.includes('runoncadence.com')
}

export function isHiddenNowItem(item: { text?: string | null; tag?: string | null }) {
  return /cadence/i.test(String(item.text || '')) || /cadence/i.test(String(item.tag || ''))
}

export function toPublicNowItems<T extends { text?: string | null; tag?: string | null }>(items: T[]): T[] {
  return items
    .filter(item => !isHiddenNowItem(item))
    .map(item => ({ ...item, text: stripHiddenClaims(item.text) }))
    .filter(item => String(item.text || '').trim().length > 0)
}

/** Drop waitlist claims/numbers from a project status label. "Early access · 200+ waitlist" → "Early access". */
export function publicStatusLabel(label?: string | null, fallback = 'Early access') {
  if (!label) return label
  const cleaned = label
    .replace(/\s*[·•|,–—-]\s*[^·•|,–—-]*waitlist[^·•|,–—-]*/ig, '')
    .replace(/\b\d+\+?\s*waitlist\b/ig, '')
    .replace(/\bwaitlist\b/ig, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*[·•|,–—-]\s*$/g, '')
    .replace(/^\s*[·•|,–—-]\s*/g, '')
    .trim()
  return cleaned || fallback
}

/** Later of the given timestamps, ignoring unparsable values. Future dates lose to a date that has already happened. */
export function newerIsoDate(...values: Array<string | null | undefined>): string | null {
  const parsed = values
    .filter((value): value is string => Boolean(value))
    .map(value => ({ value, time: new Date(value).getTime() }))
    .filter(item => !Number.isNaN(item.time))

  if (!parsed.length) return null

  const now = Date.now()
  const alreadyShipped = parsed.filter(item => item.time <= now)
  const pool = alreadyShipped.length ? alreadyShipped : parsed
  return pool.reduce((best, item) => (item.time > best.time ? item : best)).value
}

type PublicProject = {
  slug?: string | null
  name?: string | null
  href?: string | null
  url?: string | null
  id?: string | null
  status_label?: string | null
  statusLabel?: string | null
  description?: string | null
  desc?: string | null
  tag?: string | null
}

export function toPublicProjects<T extends PublicProject>(projects: T[]): T[] {
  return projects.filter(project => !isHiddenVenture(project)).map(project => {
    const next = { ...project }
    if ('status_label' in project) next.status_label = publicStatusLabel(project.status_label)
    if ('statusLabel' in project) next.statusLabel = publicStatusLabel(project.statusLabel)
    if (typeof project.description === 'string') next.description = stripHiddenClaims(project.description)
    if (typeof project.desc === 'string') next.desc = stripHiddenClaims(project.desc)
    if (typeof project.tag === 'string') next.tag = stripHiddenClaims(project.tag)
    return next
  })
}

function tidyPublicCopy(value: string): string {
  return value
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/\(\s*\)/g, '')
    .replace(/<p[^>]*>\s*<\/p>/gi, '')
    .trim()
}

function dropFlaggedSentences(text: string): string {
  const pieces = text.match(/[^.?!]+[.?!]?/g) || []
  return pieces
    .filter(piece => !/cadence|waitlist|runoncadence/i.test(piece))
    .map(piece => piece.replace(/^\s+/, ''))
    .join(' ')
}

/**
 * Remove Cadence and waitlist claims from public prose or HTML.
 * Known Chasyr sentences keep their grammar: the product stays in early access, with no count.
 * Copy that does not mention either is returned unchanged.
 */
export function stripHiddenClaims(value?: string | null): string {
  if (!value || !/cadence|waitlist|runoncadence/i.test(value)) return value ?? ''

  let next = value
    .replace(/Chasyr and Cadence are in early access at \d+\+? on the waitlist;?/gi, 'Chasyr is in early access;')
    .replace(/Chasyr is in early access at \d+\+? on the waitlist;?/gi, 'Chasyr is in early access;')
    .replace(/,?\s*and building\s+(?:<strong>\s*)?Cadence(?:\s*<\/strong>)?\s+solo on weekends/gi, '')
    .replace(/<a\b[^>]*href=["'][^"']*runoncadence\.com[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, '')

  if (!/cadence|waitlist|runoncadence/i.test(next)) return tidyPublicCopy(next)

  next = next.replace(/(^|>)([^<]+)(?=<|$)/g, (_match, lead: string, text: string) => {
    return lead + dropFlaggedSentences(text)
  })

  return tidyPublicCopy(next)
}

export function publicEssayHtml(html?: string | null): string {
  return stripHiddenClaims(html)
}
