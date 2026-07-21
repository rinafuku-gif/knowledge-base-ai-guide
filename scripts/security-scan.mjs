import { readFile, readdir } from 'node:fs/promises'
import { extname, relative, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const ignoredDirectories = new Set([
  '.git', 'node_modules', 'dist', 'coverage', '.next',
  '__pycache__', '.pytest_cache', '.venv',
])
const binaryExtensions = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.pdf',
  '.zip', '.gz', '.mp3', '.mp4', '.woff', '.woff2',
])
const blockedNames = [
  'r' + 'yo',
  'o' + 'cmm',
  'yo' + 'chi',
  'shira' + 'tama',
  'tonari' + '2tomaru',
  'eng' + 'awa',
  'しら' + 'たま',
  'よ' + 'ち',
  'となり' + 'にとまる',
  'えん' + 'がわ',
]
const valuePatterns = [
  {
    label: 'credential-like value',
    regex: new RegExp(
      '(?:api[_-]?key|token|secret|password|webhook[_-]?url)\\s*[:=]\\s*["\\\']?(?!example|changeme|disabled)[A-Za-z0-9_./:+-]{12,}',
      'i',
    ),
  },
  { label: 'email address', regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i },
  { label: 'IP address', regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/ },
  {
    label: 'absolute user path',
    regex: new RegExp('(?:/' + 'Users/|/' + 'home/|[A-Za-z]:\\\\Users\\\\)'),
  },
  {
    label: 'UUID or service identifier',
    regex: /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/i,
  },
  {
    label: 'provider secret identifier',
    regex: new RegExp('(?:sk_' + 'live_|pk_' + 'live_|whsec_|ghp_|github_pat_|xox[baprs]-)[A-Za-z0-9_-]+', 'i'),
  },
]
const allowedHosts = new Set([
  'localhost', 'example.com', 'example.invalid', 'registry.npmjs.org',
  'github.com', 'opencollective.com', 'tidelift.com',
])
const urlRegex = /https?:\/\/[^\s"'<>]+/g

async function collect(directory) {
  const files = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) files.push(...await collect(path))
    else if (entry.isFile() && !binaryExtensions.has(extname(entry.name).toLowerCase())) files.push(path)
  }
  return files
}

const findings = []
const files = await collect(root)
for (const file of files) {
  const text = await readFile(file, 'utf8')
  const rel = relative(root, file)
  for (const { label, regex } of valuePatterns) {
    const match = regex.exec(text)
    if (match) findings.push({ file: rel, label, sample: match[0].slice(0, 80) })
  }
  if (!rel.endsWith('package-lock.json')) {
    const lower = text.toLowerCase()
    for (const blocked of blockedNames) {
      if (lower.includes(blocked.toLowerCase())) findings.push({ file: rel, label: 'private name', sample: blocked })
    }
  }
  for (const match of text.matchAll(urlRegex)) {
    if (match[0].startsWith('http://localhost') || match[0].startsWith('https://localhost')) continue
    try {
      const host = new URL(match[0]).hostname
      if (!allowedHosts.has(host)) findings.push({ file: rel, label: 'non-allowlisted domain', sample: host })
    } catch {
      findings.push({ file: rel, label: 'unparseable URL', sample: match[0].slice(0, 80) })
    }
  }
}

if (findings.length) {
  console.error(`Security scan failed with ${findings.length} finding(s):`)
  for (const item of findings) console.error(`- ${item.file}: ${item.label}: ${item.sample}`)
  process.exitCode = 1
} else {
  console.log(`Security scan passed: ${files.length} publishable text files checked; 0 findings.`)
}
