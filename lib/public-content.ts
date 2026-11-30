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
    .replace(/\b\d{1,3}(?:,\d{3})*\+?\s*waitlist\b/ig, '')
    .replace(/\s*[·•|,–—-]\s*[^·•|,–—-]*waitlist[^·•|,–—-]*/ig, '')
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

const HIDDEN_CLAIM = /cadence|waitlist|runoncadence/i

type HtmlToken =
  | { type: 'tag'; raw: string; name: string; closing: boolean; selfClosing: boolean }
  | { type: 'text'; raw: string }

function tokenizeHtml(html: string): HtmlToken[] {
  const tokens: HtmlToken[] = []
  for (const raw of html.match(/<[^>]+>|[^<]+/g) || []) {
    if (!raw.startsWith('<')) {
      tokens.push({ type: 'text', raw })
      continue
    }
    const name = (raw.match(/^<\/?\s*([a-zA-Z0-9]+)/) || [])[1]?.toLowerCase() || ''
    tokens.push({
      type: 'tag',
      raw,
      name,
      closing: /^<\//.test(raw),
      selfClosing: /\/>$/.test(raw) || /^(br|hr|img|wbr)$/.test(name),
    })
  }
  return tokens
}

/** Drop sentences that mention Cadence or a waitlist, including when inline tags split the sentence. */
function stripFlaggedSentences(html: string): string {
  const tokens = tokenizeHtml(html)
  let plain = ''
  const spans: { index: number; start: number }[] = []
  tokens.forEach((token, index) => {
    if (token.type !== 'text') return
    spans.push({ index, start: plain.length })
    plain += token.raw
  })

  const hidden: Array<[number, number]> = []
  for (const match of plain.matchAll(/[^.?!]+[.?!]?/g)) {
    if (match.index == null || !HIDDEN_CLAIM.test(match[0])) continue
    hidden.push([match.index, match.index + match[0].length])
  }
  const hiddenAt = (pos: number) => hidden.some(([start, end]) => pos >= start && pos < end)

  const next = tokens.map(token => {
    if (token.type !== 'text') return token
    const span = spans.find(item => tokens[item.index] === token)
    if (!span) return token
    let raw = ''
    for (let i = 0; i < token.raw.length; i++) {
      if (!hiddenAt(span.start + i)) raw += token.raw[i]
    }
    return { ...token, raw }
  })

  const skip = new Set<number>()
  const stack: { index: number; name: string }[] = []
  next.forEach((token, index) => {
    if (token.type !== 'tag' || token.selfClosing) return
    if (!token.closing) {
      stack.push({ index, name: token.name })
      return
    }
    const open = [...stack].reverse().find(frame => frame.name === token.name)
    if (!open) return
    while (stack.length && stack[stack.length - 1] !== open) stack.pop()
    stack.pop()
    const inner = next.slice(open.index + 1, index)
    const hasText = inner.some(item => item.type === 'text' && item.raw.trim())
    const hasAtom = inner.some(item => item.type === 'tag' && item.selfClosing)
    if (!hasText && !hasAtom) {
      for (let i = open.index; i <= index; i++) skip.add(i)
    }
  })

  return next.filter((_, index) => !skip.has(index)).map(token => token.raw).join('')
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

  if (!HIDDEN_CLAIM.test(next)) return tidyPublicCopy(next)

  return tidyPublicCopy(stripFlaggedSentences(next))
}

export function publicEssayHtml(html?: string | null): string {
  return stripHiddenClaims(html)
}
