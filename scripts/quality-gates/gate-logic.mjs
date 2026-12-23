/**
 * Pure logic for run-gates.mjs (no I/O, no git) so it can be unit-tested:
 *   node --test scripts/gate-logic.test.mjs
 *
 * - docs-only detection (Jim's gate.yml `changes` job rule)
 * - tsc per-(file, code) baseline: any error beyond the frozen count fails, in ANY file
 * - .gate-quarantine parser/validator (same format as admin-sso .github/gate/quarantine.py)
 * - added-line diff parser
 * - secret scan on added lines (fallback when gitleaks is not installed); values always redacted
 * - architecture lens (senior-architect + CLAUDE.md Hard Financial / Architecture Rules)
 * - backend lens (senior-backend + api-design-reviewer: API route matrix, idempotency, error shape)
 * - import-cycle detection (file level)
 * - failure fingerprint (ai-bug-triage: normalize → stable anchors → hash)
 */
import { createHash } from 'node:crypto'

// ── docs-only ───────────────────────────────────────────────────────────────
export const isDocFile = (p) => /\.md$|^docs\/|(^|\/)LICENSE$/.test(p)
export const isDocsOnly = (files) => files.length > 0 && files.every(isDocFile)

// ── tsc baseline ────────────────────────────────────────────────────────────
/** `src/a.ts(12,5): error TS2339: …` → { file, code, text } */
export function parseTscErrors(out) {
  return out
    .split('\n')
    .map((l) => /^(.+?)\(\d+,\d+\): error (TS\d+):/.exec(l.trim()))
    .filter(Boolean)
    .map((m) => ({ file: m[1], code: m[2], text: m.input }))
}

export const tscCounts = (errors) => {
  const m = {}
  for (const e of errors) m[`${e.file}|${e.code}`] = (m[`${e.file}|${e.code}`] ?? 0) + 1
  return m
}

/**
 * Errors beyond the frozen per-(file, code) count are new, wherever they are — an edit in a.ts that
 * breaks unchanged b.ts is caught. Also reports keys whose count went down (baseline can be tightened).
 */
export function tscDelta(errors, baseline) {
  const seen = {}
  const fresh = []
  for (const e of errors) {
    const k = `${e.file}|${e.code}`
    seen[k] = (seen[k] ?? 0) + 1
    if (seen[k] > (baseline[k] ?? 0)) fresh.push(e)
  }
  const improved = Object.keys(baseline).filter((k) => (seen[k] ?? 0) < baseline[k])
  return { fresh, improved }
}

// ── quarantine (.gate-quarantine) ───────────────────────────────────────────
const Q_KINDS = new Set(['test', 'lint', 'typecheck', 'h5'])
/** `kind | target | @owner | YYYY-MM-DD | reason` — expired / malformed entries are problems. */
export function parseQuarantine(text, today) {
  const entries = []
  const problems = []
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim()
    if (!line || line.startsWith('#')) return
    const n = i + 1
    const p = line.split(' | ').map((s) => s.trim())
    if (p.length !== 5) return problems.push(`line ${n}: needs 5 fields \`kind | target | owner | expires | reason\`, got ${p.length}`)
    const [kind, target, owner, expires, reason] = p
    const before = problems.length
    if (!Q_KINDS.has(kind)) problems.push(`line ${n}: unknown kind '${kind}'`)
    if (!/^@[\w-]+$/.test(owner)) problems.push(`line ${n}: owner must be a GitHub handle, got '${owner}'`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expires)) problems.push(`line ${n}: expires must be YYYY-MM-DD, got '${expires}'`)
    else if (expires < today) problems.push(`line ${n}: EXPIRED ${expires} — ${target} (fix it, or renew with a new reason)`)
    if (!reason) problems.push(`line ${n}: needs a reason`)
    if (problems.length === before) entries.push({ kind, target, owner, expires, reason })
  })
  return { entries, problems, live: (kind) => entries.filter((e) => e.kind === kind).map((e) => e.target) }
}

/**
 * Innermost failing test names from Jest (`✕ name (12 ms)`) and node:test TAP (`not ok 3 - name`).
 * A TAP `not ok` that follows a deeper-indented `not ok` is a parent (describe / file) and is dropped.
 */
export function failingTestNames(out) {
  const names = []
  let prevIndent = -1
  for (const l of out.split('\n')) {
    const jest = /^\s*✕\s+(.+?)(?:\s+\(\d+(?:\.\d+)?\s*m?s\))?\s*$/.exec(l)
    if (jest) { names.push(jest[1].trim()); continue }
    const tap = /^(\s*)not ok \d+ - (.+?)\s*(?:#.*)?$/.exec(l)
    if (tap) {
      const indent = tap[1].length
      if (!(prevIndent > indent)) names.push(tap[2].trim())
      prevIndent = indent
    }
  }
  return names
}

export const uncoveredFailures = (names, quarantined) => names.filter((n) => !quarantined.includes(n))

// ── added lines from `git diff -U0` ─────────────────────────────────────────
export function addedLines(diff) {
  const out = []
  let file = null
  let line = 0
  for (const l of diff.split('\n')) {
    if (l.startsWith('+++ ')) { file = l.slice(4) === '/dev/null' ? null : l.slice(4).replace(/^b\//, ''); continue }
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l)
    if (h) { line = Number(h[1]); continue }
    if (file && l.startsWith('+') && !l.startsWith('+++')) out.push({ file, line: line++, text: l.slice(1) })
  }
  return out
}

// ── secrets ─────────────────────────────────────────────────────────────────
const SECRET_RULES = [
  { id: 'private-key', re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/ },
  { id: 'aws-access-key', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { id: 'stripe-live-key', re: /\b(?:sk|rk)_live_[0-9a-zA-Z]{16,}\b/ },
  { id: 'xendit-live-key', re: /\bxnd_production_[0-9a-zA-Z_-]{16,}\b/ },
  { id: 'github-token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[0-9A-Za-z]{30,}\b|\bgithub_pat_[0-9A-Za-z_]{40,}\b/ },
  { id: 'slack-token', re: /\bxox[abposr]-[0-9A-Za-z-]{10,}\b/ },
  { id: 'jwt', re: /\beyJ[0-9A-Za-z_-]{10,}\.eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}\b/ },
  { id: 'db-url-with-password', re: /\b(?:postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?):\/\/[^:\s/'"]+:[^@\s'"]{6,}@/ },
  { id: 'hardcoded-credential', re: /\b(?:secret|password|passwd|api[_-]?key|client[_-]?secret|access[_-]?token)\b["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i },
]
const SECRET_SKIP_FILE = /(^|\/)(package-lock\.json|\.env\.example|\.env\.sample)$|\.(md|snap)$/
const PLACEHOLDER = /process\.env|<[^>]+>|\$\{|xxx|changeme|example|dummy|placeholder|your[_-]|\*{4,}/i

export const redact = (s) => (s.length <= 8 ? '****' : `${s.slice(0, 4)}…(${s.length} chars)`)

/** Never returns the secret itself — only file:line, rule id and a redacted preview. */
export function scanSecrets(added) {
  const hits = []
  for (const a of added) {
    if (SECRET_SKIP_FILE.test(a.file)) continue
    for (const r of SECRET_RULES) {
      const m = r.re.exec(a.text)
      if (!m) continue
      if (r.id === 'hardcoded-credential' && PLACEHOLDER.test(m[0])) continue
      if (r.id === 'db-url-with-password' && PLACEHOLDER.test(a.text)) continue
      hits.push({ file: a.file, line: a.line, rule: r.id, preview: redact(m[0]) })
      break
    }
  }
  return hits
}

// ── architecture lens (senior-architect + CLAUDE.md rules) ──────────────────
const isTestPath = (p) => /(^|\/)__tests__\/|\.(test|spec)\.[cm]?[jt]sx?$/.test(p)
const isCode = (p) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(p)
const MONEY_FIELD = /^\s*(\w*(?:amount|balance|price|fee|payout|gmv|usd|idr|cost|commission|reward)\w*)\s+(Float|Int|BigInt)\b/i

/** Rules on ADDED lines only. hard = violates a non-negotiable rule; warn = review it. */
export function archFindings(added) {
  const hard = []
  const warn = []
  for (const a of added) {
    const at = `${a.file}:${a.line}`
    if (/(^|\/)schema\.prisma$/.test(a.file)) {
      const m = MONEY_FIELD.exec(a.text)
      if (m) hard.push(`${at} — money column \`${m[1]}\` is ${m[2]}; Hard Financial Rule 1 needs Decimal @db.Decimal(18, 4)`)
      if (/\bDecimal\b/.test(a.text) && !/@db\.Decimal\(\s*18\s*,\s*4\s*\)/.test(a.text) && /^\s*\w+\s+Decimal\b/.test(a.text)) warn.push(`${at} — Decimal without @db.Decimal(18, 4) — money columns need DECIMAL(18,4)`)
      continue
    }
    if (!isCode(a.file) || isTestPath(a.file)) continue
    if (/\$(?:queryRaw|executeRaw)(?:Unsafe)?\b/.test(a.text)) hard.push(`${at} — raw SQL via Prisma ($queryRaw/$executeRaw); architecture rule: Prisma query API only`)
    if (/\.unifiedLedger\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\b/.test(a.text) && !/unified-?ledger/i.test(a.file)) hard.push(`${at} — writes UnifiedLedger outside UnifiedLedgerService (Hard Financial Rule 5)`)
    if (/console\.(?:log|info|warn|error|debug)\(.*\b(?:access_?token|refresh_?token|password|secret|api_?key|authorization)\b/i.test(a.text)) hard.push(`${at} — logs a token/secret (never log TikTok tokens, balances or PII)`)
    if (/(^|\/)app\/api\/.+\/route\.[jt]s$/.test(a.file) && /from\s+['"][^'"]*\/(?:prisma|db)['"]|new PrismaClient\(/.test(a.text)) warn.push(`${at} — route imports Prisma directly; module shape is controller → service → repository`)
    if (/parseFloat\(|\bNumber\(/.test(a.text) && /amount|balance|payout|price|fee/i.test(a.text)) warn.push(`${at} — float parse on a money value; use integer minor units / Prisma.Decimal (Hard Financial Rule 2)`)
    if (/\bnew Date\(\)\.(?:getHours|getDate|getMonth|getFullYear|getDay)\(\)/.test(a.text)) warn.push(`${at} — local-time getter; store/compare in UTC (getUTC*) and convert only at display (Hard Financial Rule 3)`)
  }
  return { hard, warn }
}

// ── backend lens (senior-backend + api-design-reviewer) ─────────────────────
export const isRouteFile = (p) => /(^|\/)app\/api\/.+\/route\.[jt]s$/.test(p) || /(^|\/)pages\/api\/.+\.[jt]s$/.test(p)
export const isFinancialPath = (p) => /wallet|withdraw|payout|ledger|fastpay|advance|payment|xendit|stripe|refund|cashout|balance/i.test(p)

/** Static review of one route file's source + the test sources that reference it. */
export function routeFindings(file, src, testSrcs) {
  const hard = []
  const warn = []
  const methods = [...src.matchAll(/export\s+(?:async\s+)?(?:function|const)\s+(GET|POST|PUT|PATCH|DELETE)\b/g)].map((m) => m[1])
  const mutating = methods.some((m) => m !== 'GET')
  if (isFinancialPath(file) && mutating && !/idempot/i.test(src)) {
    const msg = `${file} — financial mutation (${methods.filter((m) => m !== 'GET').join('/')}) with no idempotency key handling (Hard Financial Rule 6)`
    ;/webhook|callback/i.test(file) ? warn.push(`${msg} — webhook: confirm provider event-id dedupe`) : hard.push(msg)
  }
  if (/NextResponse\.json\(\s*\{\s*error\s*:\s*['"`]/.test(src) || /Response\.json\(\s*\{\s*error\s*:\s*['"`]/.test(src)) warn.push(`${file} — error body is a string; standard is { error: { code, message } }`)
  if (!testSrcs.length) {
    hard.push(`${file} — changed API route has no test referencing it (matrix: success · 400 · 401/403 · 429 · 5xx)`)
    return { hard, warn, methods }
  }
  const t = testSrcs.join('\n')
  const want = [
    ['success', /\b20[01]\b/],
    ['400 validation', /\b400\b|\b422\b/],
    ['401/403 auth/role', /\b40[13]\b/],
    ['429 rate limit', /\b429\b/],
    ['5xx dependency failure', /\b50[0-4]\b/],
  ]
  const missing = want.filter(([, re]) => !re.test(t)).map(([n]) => n)
  if (missing.length) warn.push(`${file} — route matrix missing in its tests: ${missing.join(', ')} (429: only if the route is rate limited)`)
  return { hard, warn, methods }
}

// ── import cycles (file level) ──────────────────────────────────────────────
/** graph: { file: [importedFile, …] }. Returns cycles (as file arrays) that pass through any of `start`. */
export function findCycles(graph, start) {
  const cycles = []
  const seenKey = new Set()
  for (const s of start) {
    const stack = [[s, [s]]]
    const visited = new Set()
    while (stack.length) {
      const [node, path] = stack.pop()
      for (const next of graph[node] ?? []) {
        if (next === s) {
          const key = [...path].sort().join('>')
          if (!seenKey.has(key)) { seenKey.add(key); cycles.push([...path, s]) }
        } else if (!visited.has(next) && path.length < 12) {
          visited.add(next)
          stack.push([next, [...path, next]])
        }
      }
    }
  }
  return cycles
}

/** Static import specifiers of a JS/TS source (type-only imports excluded: they vanish at runtime). */
export const importSpecifiers = (src) =>
  [...src.matchAll(/^\s*(?:import(?!\s+type\b)[^'"]*?from\s*|import\s*|export\s+(?:\*|\{[^}]*\})\s*from\s*)['"]([^'"]+)['"]|\brequire\(\s*['"]([^'"]+)['"]\s*\)/gm)].map((m) => m[1] ?? m[2])

// ── failure fingerprint (ai-bug-triage steps 1–3) ───────────────────────────
/** Normalize volatile parts so the same failure on another run / machine gets the same hash. */
export function normalizeFailure(text) {
  return text
    .replace(/\x1b\[[0-9;]*m/g, '')
    .replace(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?/g, '<TS>')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<UUID>')
    .replace(/\b0x[0-9a-f]+\b|\b[0-9a-f]{12,}\b/gi, '<HEX>')
    .replace(/(?:\/[\w.@-]+)+\/(node_modules|src|app|lib|tests?|__tests__|scripts)\//g, '$1/')
    .replace(/:\d+:\d+\b/g, ':<L>')
    .replace(/\(\d+(?:\.\d+)?\s*m?s\)/g, '(<T>)')
    .replace(/\b\d+\b/g, '<N>')
}

/** Stable anchors: first error line + top 3 project stack frames (no node_modules / node: internals). */
export function fingerprint(text) {
  const norm = normalizeFailure(text)
  const lines = norm.split('\n').map((l) => l.trim()).filter(Boolean)
  const err = lines.find((l) => /Error\b|AssertionError|expect\(|Expected|not ok|✕|●/.test(l)) ?? lines[0] ?? ''
  const frames = lines.filter((l) => /^at\s/.test(l) && !/node_modules|node:internal|\(node:/.test(l)).slice(0, 3)
  const canonical = [err, ...frames].join('\n')
  return { hash: createHash('sha1').update(canonical).digest('hex').slice(0, 12), anchor: err.slice(0, 160) }
}

// ── migration safety (strong-migrations / squawk / pgfence lens, Postgres) ───────────────────────
const MIG_HARD = [
  [/\bDROP\s+TABLE\b/i, 'DROP TABLE — data loss'],
  [/\bDROP\s+COLUMN\b/i, 'DROP COLUMN — data loss; deploy code that stops reading it first (expand → contract)'],
  [/\bTRUNCATE\b/i, 'TRUNCATE — data loss'],
  [/\bDELETE\s+FROM\b(?![^;]*\bWHERE\b)/i, 'DELETE without WHERE — data loss'],
  [/\bALTER\s+COLUMN\s+\S+\s+(SET\s+DATA\s+)?TYPE\b/i, 'column type change — rewrites the table under an ACCESS EXCLUSIVE lock, may lose precision'],
  [/\bRENAME\s+(COLUMN|TO)\b/i, 'RENAME — breaks the running app version during deploy (add new + backfill + drop later)'],
  [/\bDROP\s+TYPE\b|\bALTER\s+TYPE\s+\S+\s+(DROP|RENAME)\s+VALUE\b/i, 'enum value / type dropped — rows using it break'],
]
const MIG_WARN = [
  [/\bSET\s+NOT\s+NULL\b/i, 'SET NOT NULL — full-table scan under lock; backfill first'],
  [/\bADD\s+COLUMN\b(?=[^;]*\bNOT\s+NULL\b)(?![^;]*\bDEFAULT\b)/i, 'ADD COLUMN NOT NULL without DEFAULT — fails on a non-empty table'],
  [/\bCREATE\s+(UNIQUE\s+)?INDEX\b(?![^;]*\bCONCURRENTLY\b)/i, 'CREATE INDEX without CONCURRENTLY — blocks writes on big tables'],
  [/\bFOREIGN\s+KEY\b(?![^;]*\bNOT\s+VALID\b)/i, 'FOREIGN KEY without NOT VALID — validates every row under lock'],
  [/\bDROP\s+(INDEX|CONSTRAINT)\b/i, 'drops an index/constraint — check queries and uniqueness rely on it'],
]
/** Added lines of *.sql files under a migrations/ folder → destructive (hard) and locking (warn) statements. */
export function migrationFindings(added) {
  const hard = []
  const warn = []
  for (const { file, line, text } of added) {
    if (!/(^|\/)migrations\/.*\.sql$/i.test(file) || /^\s*--/.test(text)) continue
    for (const [re, msg] of MIG_HARD) if (re.test(text)) hard.push(`${file}:${line} — ${msg}`)
    for (const [re, msg] of MIG_WARN) if (re.test(text)) warn.push(`${file}:${line} — ${msg}`)
  }
  return { hard, warn }
}

// ── dependencies (npm audit / dependency-review / license policy lens) ───────────────────────────
const DEP_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']
/** package.json before/after (objects) → added / changed / removed dependency names with ranges. */
export function dependencyChanges(before = {}, after = {}) {
  const flat = (p) => Object.assign({}, ...DEP_FIELDS.map((f) => p?.[f] ?? {}))
  const a = flat(before)
  const b = flat(after)
  return {
    added: Object.keys(b).filter((n) => !(n in a)).map((n) => ({ name: n, range: b[n] })),
    changed: Object.keys(b).filter((n) => n in a && a[n] !== b[n]).map((n) => ({ name: n, from: a[n], range: b[n] })),
    removed: Object.keys(a).filter((n) => !(n in b)),
  }
}
// strong copyleft / non-OSI source-available licenses: not allowed in a closed SaaS without legal sign-off
const DENY_LICENSE = /\b(A?GPL|SSPL|BUSL|Commons-Clause|CC-BY-NC|EUPL|OSL)\b/i
const ALLOW_LGPL = /\bLGPL\b/i
/** A package.json `license` field → 'ok' | 'deny' | 'unknown'. */
export function licenseVerdict(license) {
  const l = typeof license === 'string' ? license : license?.type ?? ''
  if (!l || /UNLICENSED|SEE LICENSE/i.test(l)) return 'unknown'
  if (/\bOR\b/i.test(l) && l.split(/\s+OR\s+/i).some((x) => !DENY_LICENSE.test(x) || ALLOW_LGPL.test(x))) return 'ok'
  if (DENY_LICENSE.test(l) && !ALLOW_LGPL.test(l)) return 'deny'
  return 'ok'
}
/** `npm audit --json` → high/critical advisories, split into those hitting touched deps (hard) and the rest. */
export function auditFindings(json, touched) {
  const vulns = json?.vulnerabilities ?? {}
  const hard = []
  const other = []
  for (const [name, v] of Object.entries(vulns)) {
    if (!['high', 'critical'].includes(v.severity)) continue
    const via = (v.via ?? []).map((x) => (typeof x === 'string' ? x : x.name))
    const hit = touched.includes(name) || via.some((x) => touched.includes(x)) || (v.effects ?? []).some((x) => touched.includes(x))
    ;(hit ? hard : other).push(`${name} (${v.severity})${v.fixAvailable ? ' — fix available' : ''}`)
  }
  return { hard, other }
}

// ── GitHub workflow hardening (OpenSSF Scorecard: Dangerous-Workflow, Token-Permissions, Pinned-Dependencies) ─
export function workflowFindings(workflows) {
  const hard = []
  const warn = []
  for (const { file, content } of workflows) {
    if (/\bpull_request_target\b/.test(content) && /github\.event\.pull_request\.head\.(sha|ref)|github\.head_ref/.test(content))
      hard.push(`${file}: pull_request_target checks out the PR head — untrusted code runs with secrets (Scorecard Dangerous-Workflow)`)
    if (/\$\{\{\s*github\.event\.(pull_request\.(title|body)|issue\.(title|body)|comment\.body|head_commit\.message)[^}]*\}\}/.test(content) && /^\s*-?\s*run:/m.test(content))
      hard.push(`${file}: untrusted event text interpolated into a run: script — script injection; pass it via env:`)
    if (!/^permissions:/m.test(content)) warn.push(`${file}: no top-level permissions: — token defaults to broad write; set permissions: contents: read`)
    for (const m of content.matchAll(/uses:\s*([\w.-]+\/[\w./-]+)@([\w.-]+)/g)) {
      if (!/^(actions|github)\//.test(m[1]) && !/^[0-9a-f]{40}$/.test(m[2])) warn.push(`${file}: third-party action ${m[1]}@${m[2]} not pinned to a commit sha`)
    }
  }
  return { hard, warn }
}

// ── review-size and duplication on new code (Sonar way: duplication ≤ 3% when ≥ 20 new lines) ────
const NOISE = /(^|\/)(package-lock\.json|.*\.lock|.*\.snap|.*\.min\.js|generated\/|migrations\/.*\.sql$)/
export function changeSize(added) {
  const code = added.filter((a) => !NOISE.test(a.file) && !/\.(md|json|ya?ml|svg|csv)$/.test(a.file))
  return { lines: code.length, files: new Set(code.map((a) => a.file)).size }
}
/** Identical blocks of `win` consecutive non-trivial added lines that appear more than once → duplicated ratio. */
export function duplication(added, win = 6) {
  const byFile = {}
  for (const a of added) {
    if (NOISE.test(a.file) || /\.(md|json|ya?ml|svg|csv|snap)$/.test(a.file)) continue
    const t = a.text.trim()
    if (t.length < 4 || /^[{}()[\];,]+$|^(import|export \{|\/\/|\*|\/\*)/.test(t)) continue
    ;(byFile[a.file] ??= []).push({ line: a.line, t: t.replace(/\s+/g, ' ') })
  }
  const seen = new Map()
  const dupLines = new Set()
  const blocks = []
  for (const [file, rows] of Object.entries(byFile)) {
    for (let i = 0; i + win <= rows.length; i++) {
      const key = rows.slice(i, i + win).map((r) => r.t).join('\n')
      const at = `${file}:${rows[i].line}`
      if (seen.has(key)) {
        if (!blocks.some((b) => b.first === seen.get(key))) blocks.push({ first: seen.get(key), again: at })
        rows.slice(i, i + win).forEach((r) => dupLines.add(`${file}:${r.line}`))
      } else seen.set(key, at)
    }
  }
  const total = Object.values(byFile).reduce((n, r) => n + r.length, 0)
  return { total, duplicated: dupLines.size, pct: total ? Math.round((dupLines.size / total) * 1000) / 10 : 0, blocks }
}
