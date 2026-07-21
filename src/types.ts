export type Locale = 'ja' | 'en'
export type Visibility = 'public' | 'internal'

export interface KnowledgeEntry {
  id: string
  locale: Locale
  title: string
  keywords: string[]
  content: string
  visibility: Visibility
}

export interface RankedEntry {
  entry: KnowledgeEntry
  score: number
}
