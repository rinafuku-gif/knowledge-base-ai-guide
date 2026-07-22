import { describe, expect, it } from 'vitest'
import { answerQuery, rankEntries } from './search'
import type { KnowledgeEntry } from './types'

const entries: KnowledgeEntry[] = [
  {
    id: 'arrival',
    locale: 'ja',
    title: 'チェックイン',
    keywords: ['到着', '入口'],
    content: '15時以降に到着してください。',
    visibility: 'public',
  },
  {
    id: 'quiet',
    locale: 'ja',
    title: '静かな時間',
    keywords: ['夜', '騒音'],
    content: '夜は音量を控えてください。',
    visibility: 'public',
  },
  {
    id: 'hidden',
    locale: 'ja',
    title: '内部メモ',
    keywords: ['到着'],
    content: '公開してはいけない例。',
    visibility: 'internal',
  },
  {
    id: 'arrival-en',
    locale: 'en',
    title: 'Arrival',
    keywords: ['check-in'],
    content: 'Arrive after 3 p.m.',
    visibility: 'public',
  },
]

describe('knowledge ranking', () => {
  it('returns the most relevant public entry', () => {
    const ranked = rankEntries(entries, '到着とチェックイン')
    expect(ranked[0]?.entry.id).toBe('arrival')
  })

  it('never returns internal entries', () => {
    const ranked = rankEntries(entries, '内部 到着')
    expect(ranked.some((item) => item.entry.visibility !== 'public')).toBe(false)
  })

  it('filters by locale', () => {
    const ranked = rankEntries(entries, 'Arrival', 'en')
    expect(ranked.map((item) => item.entry.id)).toEqual(['arrival-en'])
  })

  it('prefers an exact title phrase over partial token matches', () => {
    const ranked = rankEntries(entries, '静かな時間')
    expect(ranked[0]?.entry.id).toBe('quiet')
  })

  it('provides a safe fallback', () => {
    const result = answerQuery(entries, '該当しない質問')
    expect(result.sources).toEqual([])
    expect(result.answer).toContain('該当する案内がありません')
  })
})
