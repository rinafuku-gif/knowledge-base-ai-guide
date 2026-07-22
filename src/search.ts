import type { KnowledgeEntry, Locale, RankedEntry } from './types'

function normalize(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
}

function tokens(value: string): string[] {
  const normalized = normalize(value)
  const words = normalized.match(/[a-z0-9]+|[ぁ-んァ-ヶ一-龯々ー]+/g) ?? []
  const output = new Set(words)
  for (const word of words) {
    if (/^[ぁ-んァ-ヶ一-龯々ー]+$/.test(word) && word.length > 2) {
      for (let index = 0; index < word.length - 1; index += 1) {
        output.add(word.slice(index, index + 2))
      }
    }
  }
  return [...output].filter((token) => token.length > 1)
}

function scoreEntry(entry: KnowledgeEntry, query: string, queryTokens: string[]): number {
  const title = normalize(entry.title)
  const keywords = entry.keywords.map(normalize)
  const content = normalize(entry.content)
  let score = 0
  if (query.length > 1 && title.includes(query)) score += 12
  if (query.length > 1 && keywords.some((keyword) => keyword.includes(query))) score += 8
  for (const token of queryTokens) {
    if (title.includes(token)) score += 6
    if (keywords.some((keyword) => keyword.includes(token) || token.includes(keyword))) score += 4
    if (content.includes(token)) score += 1
  }
  return score
}

export function rankEntries(
  entries: KnowledgeEntry[],
  query: string,
  locale: Locale = 'ja',
  limit = 3,
): RankedEntry[] {
  const queryTokens = tokens(query)
  if (!queryTokens.length) return []
  return entries
    .filter((entry) => entry.visibility === 'public' && entry.locale === locale)
    .map((entry) => ({ entry, score: scoreEntry(entry, normalize(query), queryTokens) }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score || left.entry.title.localeCompare(right.entry.title))
    .slice(0, limit)
}

export function answerQuery(entries: KnowledgeEntry[], query: string, locale: Locale = 'ja'): {
  answer: string
  sources: KnowledgeEntry[]
} {
  const ranked = rankEntries(entries, query, locale)
  if (!ranked.length) {
    return {
      answer: locale === 'ja'
        ? 'サンプルナレッジに該当する案内がありません。現地の公開案内をご確認ください。'
        : 'No matching public sample guidance was found.',
      sources: [],
    }
  }
  const sources = ranked.map((item) => item.entry)
  return {
    answer: sources.map((entry) => entry.content).join('\n\n'),
    sources,
  }
}
