import './style.css'
import { answerQuery } from './search'
import type { KnowledgeEntry, Locale } from './types'

function requiredElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector)
  if (!element) throw new Error(`Missing required element: ${selector}`)
  return element
}

const form = requiredElement<HTMLFormElement>('#guide-form')
const question = requiredElement<HTMLInputElement>('#question')
const answer = requiredElement<HTMLElement>('#answer')
const sources = requiredElement<HTMLUListElement>('#sources')
const resultSummary = requiredElement<HTMLElement>('#result-summary')
const title = requiredElement<HTMLElement>('#guide-title')
const mode = requiredElement<HTMLElement>('#mode')
const localeSelect = requiredElement<HTMLSelectElement>('#locale')

const knowledgeUrl = import.meta.env.VITE_KNOWLEDGE_URL || '/sample-knowledge.json'
const guideTitle = import.meta.env.VITE_GUIDE_TITLE || 'Sample Knowledge Guide'
const aiMode = import.meta.env.VITE_AI_MODE || 'local'
title.textContent = guideTitle
document.title = guideTitle
mode.textContent = `MODE: ${aiMode.toUpperCase()}`

let entries: KnowledgeEntry[] = []

function isEntry(value: unknown): value is KnowledgeEntry {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string'
    && (item.locale === 'ja' || item.locale === 'en')
    && typeof item.title === 'string'
    && Array.isArray(item.keywords)
    && item.keywords.every((keyword) => typeof keyword === 'string')
    && typeof item.content === 'string'
    && (item.visibility === 'public' || item.visibility === 'internal')
  )
}

async function loadKnowledge(): Promise<void> {
  if (aiMode !== 'local') throw new Error('Only local mode is available in this public template')
  const response = await fetch(knowledgeUrl, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`Knowledge request failed: HTTP ${response.status}`)
  const body: unknown = await response.json()
  if (!Array.isArray(body) || !body.every(isEntry)) throw new Error('Knowledge JSON is invalid')
  entries = body
}

function selectedLocale(): Locale {
  return localeSelect.value === 'en' ? 'en' : 'ja'
}

function render(query: string): void {
  const locale = selectedLocale()
  const result = answerQuery(entries, query, locale)
  answer.textContent = result.answer
  resultSummary.textContent = result.sources.length
    ? `${result.sources.length} public ${locale.toUpperCase()} source${result.sources.length === 1 ? '' : 's'} matched`
    : ''
  sources.replaceChildren()
  for (const entry of result.sources) {
    const item = document.createElement('li')
    item.textContent = entry.title
    sources.append(item)
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  const value = question.value.trim()
  if (value) render(value)
})

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-question]')) {
  button.addEventListener('click', () => {
    const value = button.dataset.question ?? ''
    const locale = button.dataset.locale
    if (locale === 'ja' || locale === 'en') localeSelect.value = locale
    question.value = value
    render(value)
  })
}

localeSelect.addEventListener('change', () => {
  const value = question.value.trim()
  if (value) render(value)
})

loadKnowledge().catch((error: unknown) => {
  answer.textContent = error instanceof Error
    ? `サンプルナレッジを読み込めません: ${error.message}`
    : 'サンプルナレッジを読み込めません。'
  form.querySelector('button')?.setAttribute('disabled', 'true')
})
