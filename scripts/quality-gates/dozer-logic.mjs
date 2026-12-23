/**
 * Dozer-workspace logic for run-gates.mjs (pure: no I/O, no git), unit-tested by dozer-logic.test.mjs:
 *   node --test scripts/dozer-logic.test.mjs scripts/gate-logic.test.mjs
 * Author: Dozer
 *
 * gate-logic.mjs is copied verbatim from the Entro.ly skill (keep it in sync there); what only the dozer
 * multi-stack runner needs lives here:
 *   - code-migration safety: Laravel schema builder + TypeORM/Knex (the *.sql rules are in gate-logic)
 *   - test smells counted on ADDED lines only (old `as any` in a touched file is listed, never failed)
 *   - real-clock "time bomb" smell (dnFinance demo-seed, 2026-11: a test read Date.now and went red a month later)
 *   - failing test files from runner output, timeout detection
 */

export const isTestPath = (p) => /(^|\/)(__tests__|tests?)\/.*\.[cm]?[jt]sx?$|\.(test|spec)\.[cm]?[jt]sx?$/.test(p)

/** added lines (from gate-logic addedLines) → Map<file, Set<line>> */
export function addedByFile(added) {
  const m = new Map()
  for (const a of added) {
    if (!m.has(a.file)) m.set(a.file, new Set())
    m.get(a.file).add(a.line)
  }
  return m
}

// ── code migrations: Laravel (database/migrations/*.php) and TypeORM/Knex (migrations/*.ts|js) ──────────
// (plain *.sql migrations — dova, Prisma — are covered by gate-logic migrationFindings)
const CODE_MIG_HARD = [
  [/Schema::drop(IfExists)?\s*\(|\.dropTable\s*\(|\bDROP\s+TABLE\b/i, 'drop table — data loss'],
  [/->dropColumns?\s*\(|\.dropColumns?\s*\(|\bDROP\s+COLUMN\b/i, 'drop column — data loss; ship code that stops reading it first (expand → contract)'],
  [/->renameColumn\s*\(|Schema::rename\s*\(|\.rename(Column|Table)\s*\(|\bRENAME\s+(COLUMN|TO)\b/i, 'rename — breaks the running app version during deploy (add new + backfill + drop later)'],
  [/->change\s*\(\s*\)|\.changeColumn\s*\(|\bALTER\s+COLUMN\s+\S+\s+(SET\s+DATA\s+)?TYPE\b/i, 'column type change — rewrites the table, may lose data'],
  [/->truncate\s*\(\s*\)|\bTRUNCATE\b/i, 'truncate — data loss'],
]
const CODE_MIG_WARN = [
  [/->foreign\s*\(|->constrained\s*\(|\.createForeignKey\s*\(|\bFOREIGN\s+KEY\b/i, 'foreign key — validates every row under lock on a big table'],
  [/->unique\s*\(|\bCREATE\s+UNIQUE\s+INDEX\b/i, 'unique index — fails if duplicates exist; check the data first'],
  [/\bCREATE\s+INDEX\b(?!\s+CONCURRENTLY)|\.createIndex\s*\(/i, 'index without CONCURRENTLY — blocks writes on a big Postgres table'],
  [/\bSET\s+NOT\s+NULL\b|->nullable\s*\(\s*false\s*\)/i, 'NOT NULL on an existing column — backfill first'],
]
export const isCodeMigration = (p) => /(^|\/)database\/migrations\/.*\.php$/.test(p) || /(^|\/)migrations?\/.*\.[cm]?[jt]s$/.test(p)
/** 1-based line where down() starts (everything after it is the rollback, where dropping is the point), or Infinity. */
export function downStart(src) {
  const i = src.split('\n').findIndex((l) => /\bfunction\s+down\s*\(|^\s*(public\s+)?(async\s+)?down\s*\(|exports\.down\s*=|\bdown\s*:\s*(async\s*)?(function|\()/.test(l))
  return i === -1 ? Infinity : i + 1
}
/** Added lines of code migrations → destructive (hard) and locking (warn); lines inside down() are ignored. */
export function codeMigrationFindings(added, srcOf = () => '') {
  const hard = []
  const warn = []
  const downAt = new Map()
  for (const { file, line, text } of added) {
    if (!isCodeMigration(file) || /^\s*(\/\/|\*|#|--)/.test(text)) continue
    if (!downAt.has(file)) downAt.set(file, downStart(srcOf(file)))
    if (line >= downAt.get(file)) continue
    for (const [re, msg] of CODE_MIG_HARD) if (re.test(text)) { hard.push(`${file}:${line} — ${msg}`); break }
    for (const [re, msg] of CODE_MIG_WARN) if (re.test(text)) warn.push(`${file}:${line} — ${msg}`)
  }
  return { hard, warn }
}

// ── test smells ─────────────────────────────────────────────────────────────
export const SMELLS = [
  { re: /\b(it|test|describe)\.(skip|only)\(|\b(xit|xdescribe|fit|fdescribe)\(/, msg: 'skipped/focused test (.skip/.only)', hard: true },
  { re: /@ts-ignore|@ts-expect-error|eslint-disable|\bas any\b/, msg: 'green-washing escape (@ts-ignore / eslint-disable / as any)', hard: true },
  { re: /waitForTimeout\(|\bsleep\(|new Promise\(\s*\(?\w*\)?\s*=>\s*setTimeout\(/, msg: 'reliability: sleep-based waiting' },
  { re: /expect\([^)]*\)\.(toBeTruthy|toBeDefined|toBeFalsy)\(\)/, msg: 'diagnostic: weak assertion (toBeTruthy/toBeDefined/toBeFalsy)' },
  { re: /test@test\.com|John Doe|Lorem ipsum|foo@bar\.com/i, msg: 'AI-generated: generic test data' },
  // ai-qa-review buckets (references/smell-examples.md)
  { re: /^\s*(if|for|while)\s*\(|\.forEach\(\s*\(?\w*\)?\s*=>\s*\{?\s*expect\(/, msg: 'design: conditional/loop logic in a test body (use it.each / data provider)' },
  { re: /\b(fetch|axios\.\w+|got|request)\(\s*['"`]https?:\/\/(?!localhost|127\.0\.0\.1|0\.0\.0\.0)/, msg: 'reliability: real external HTTP call in a test (mock at the boundary)' },
  { re: /expect\([^)]*\)\.toMatchSnapshot\(\)/, msg: 'diagnostic: bare snapshot (review what it actually pins)' },
]
const REAL_CLOCK = /\bDate\.now\(\)|new Date\(\s*\)/
const CLOCK_CONTROLLED = /useFakeTimers|setSystemTime|spyOn\(\s*Date|mock\.timers|vi\.setSystemTime|Carbon::setTestNow|travelTo\(|freezeTime|TimeProvider|FakeTimeProvider/

/**
 * One test file's smells. `added` = Set of added line numbers, or null when the whole file is new/unknown.
 * Hard smells on added lines fail; hard smells on old lines are returned in `old` (list them, don't fail).
 */
export function smellFindings(file, src, added) {
  const hard = []
  const warn = []
  const old = []
  const lines = src.split('\n')
  const isNew = (n) => added === null || added.has(n)
  for (const s of SMELLS) {
    const fresh = []
    const prior = []
    lines.forEach((l, i) => { if (s.re.test(l)) (isNew(i + 1) ? fresh : prior).push(i + 1) })
    if (fresh.length) (s.hard ? hard : warn).push(`${file}:${fresh.slice(0, 5).join(',')} — ${s.msg}`)
    if (prior.length && s.hard) old.push(`${file}:${prior.slice(0, 5).join(',')}${prior.length > 5 ? ` (+${prior.length - 5})` : ''} — ${s.msg}`)
  }
  if (/\b(it|test)\(/.test(src) && !/\bexpect\(|\bassert[.(]|\bt\.assert|\$this->assert|Assert\./.test(src)) hard.push(`${file} — no assertion at all (expect/assert)`)
  const clock = lines.map((l, i) => (REAL_CLOCK.test(l) && isNew(i + 1) ? i + 1 : 0)).filter(Boolean)
  const mocks = (src.match(/\b(jest|vi)\.mock\(/g) ?? []).length
  if (mocks > 6 && (added === null || lines.some((l, i) => /\b(jest|vi)\.mock\(/.test(l) && added.has(i + 1)))) warn.push(`${file} — design: over-mocking (${mocks} module mocks; mock boundaries, not internals)`)
  if (clock.length && !CLOCK_CONTROLLED.test(src)) warn.push(`${file}:${clock.slice(0, 5).join(',')} — time bomb: test reads the real clock (Date.now / new Date()) with no fake/pinned time; it can go red on a later date`)
  return { hard, warn, old }
}

// ── backend lens (senior-backend references/backend_security_practices.md, OWASP) ─────────────────
const isCodePath = (p) => /\.(ts|tsx|js|jsx|mjs|cjs|php)$/.test(p) && !/\.d\.ts$/.test(p)
const MONEY_WORD = /amount|price|balance|total|fee|payout|saldo|harga|nominal|subtotal|tax|pajak|ppn|dpp|gaji|salary|wallet/i
const BACKEND_HARD = [
  [/\$(query|execute)RawUnsafe\s*\(\s*`[^`]*\$\{|\.query\(\s*`[^`]*\$\{|["'`]\s*(SELECT|INSERT|UPDATE|DELETE)\b[^"'`]*["'`]\s*\+\s*\w/i, 'SQL injection: query built from interpolated values (use parameters / tagged $queryRaw)'],
  [/(whereRaw|selectRaw|orderByRaw|havingRaw|DB::raw|DB::select|DB::statement)\(\s*"[^"]*\$\w/, 'SQL injection: PHP raw query with an interpolated variable (use bindings)'],
  [/\beval\s*\(|\bnew Function\s*\(/, 'code injection: eval / new Function'],
  [/\b(exec|execSync)\s*\(\s*`[^`]*\$\{|shell_exec\(|\bsystem\(\s*\$/, 'command injection: shell command built from a variable (use execFile with an args array)'],
  [/rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0|CURLOPT_SSL_VERIFYPEER\s*,\s*(false|0)/, 'TLS verification disabled'],
  [/algorithms\s*:\s*\[\s*['"]none['"]|ignoreExpiration\s*:\s*true/, 'JWT: alg none / expiry ignored'],
]
const BACKEND_WARN = [
  [/createHash\(\s*['"](md5|sha1)['"]|\bmd5\(|\bsha1\(/, 'weak hash (md5/sha1) — passwords need bcrypt/argon2, integrity needs sha256+'],
  [/origin\s*:\s*['"]\*['"]|Access-Control-Allow-Origin['"]?\s*[:,]\s*['"]\*/, 'CORS wildcard origin'],
  [/dangerouslySetInnerHTML|\.innerHTML\s*=|v-html=|\{!!\s*\$/, 'XSS: raw HTML output — sanitize or escape'],
  [/res\.(json|send|status\(\d+\)\.json)\([^)]*\b(err|error)\.(stack|message)\b|->getTraceAsString\(\)/, 'error internals (stack/message) sent to the client'],
  [/catch\s*(\(\s*\w*\s*\))?\s*\{\s*\}/, 'empty catch — the error disappears'],
]
/**
 * Added lines of non-test source code → OWASP-style findings. Money in floats (parseFloat/toFixed/Float on money
 * names) is a warning in code and HARD in a Prisma schema (DECIMAL / integer minor units only).
 */
export function backendFindings(added) {
  const hard = []
  const warn = []
  for (const { file, line, text } of added) {
    if (/^\s*(\/\/|\*|#)/.test(text)) continue
    if (/(^|\/)schema\.prisma$/.test(file)) {
      if (/^\s*(\w+)\s+Float\b/.test(text) && MONEY_WORD.test(text.split(/\s+/).filter(Boolean)[0])) hard.push(`${file}:${line} — money stored as Float (use Decimal / integer minor units)`)
      continue
    }
    if (!isCodePath(file) || isTestPath(file) || /(^|\/)(scripts|seeds?|fixtures)\//.test(file)) continue
    for (const [re, msg] of BACKEND_HARD) if (re.test(text)) { hard.push(`${file}:${line} — ${msg}`); break }
    for (const [re, msg] of BACKEND_WARN) if (re.test(text)) warn.push(`${file}:${line} — ${msg}`)
    if (/Math\.random\(\)/.test(text) && /token|secret|otp|password|nonce|salt|code|pin/i.test(text)) warn.push(`${file}:${line} — Math.random for a secret/token/OTP (use crypto.randomInt / randomBytes)`)
    if (/console\.(log|info|debug|warn|error)|logger\.\w+\(|Log::\w+\(/.test(text) && /password|passwd|token|secret|authorization|otp|\bpin\b|cvv|card_?number|nik\b/i.test(text)) warn.push(`${file}:${line} — secret/PII in a log line`)
    if (/parseFloat\(|\.toFixed\(|Math\.round\([^)]*\*\s*100/.test(text) && MONEY_WORD.test(text)) warn.push(`${file}:${line} — money handled as float (use integer minor units / Decimal)`)
  }
  return { hard, warn }
}

/** Changed paths that, per CLAUDE.md, need a plan + Dozer's OK before editing (money, Prisma schema, auth). */
export const sensitivePaths = (paths) => paths.filter((p) =>
  /wallet|ledger|payout|payment|withdraw|refund|reimburs|invoice|billing|paystack|xendit|stripe|midtrans/i.test(p) ||
  /(^|\/)schema\.prisma$|(^|\/)prisma\/migrations\//.test(p) ||
  /(^|\/)(auth|session|login|jwt|passport|guard|middleware\/auth)[^/]*(\/|\.)|oauth|sso/i.test(p))

// ── architecture lens (senior-architect + strict-api) ─────────────────────────────────────────────
const RESOLVE_EXT = ['', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.d.ts', '/index.ts', '/index.tsx', '/index.js', '/index.mjs']
/** Resolve a relative import from `file` (dir-relative) with `exists(path)`; returns the dir-relative path or null. */
export function resolveRelative(file, spec, exists) {
  const baseDir = file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : ''
  const parts = `${baseDir}/${spec}`.split('/')
  const out = []
  for (const p of parts) {
    if (!p || p === '.') continue
    if (p !== '..') out.push(p)
    else if (out.length && out[out.length - 1] !== '..') out.pop()
    else out.push('..') // leaves this package (monorepo ../../shared): keep it, exists() resolves against dir
  }
  const target = out.join('/')
  const tries = [target, target.replace(/\.(m|c)?js$/, '')] // TS ESM: './x.js' → x.ts
  for (const t of tries) for (const e of RESOLVE_EXT) if (exists(t + e)) return t + e
  return null
}
/** Bare package name of a specifier ('@a/b/c' → '@a/b', 'lodash/fp' → 'lodash'); null for relative/alias/builtin. */
export function packageOf(spec, builtins = []) {
  if (spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('node:') || /^(@\/|~\/|#|src\/|virtual:)/.test(spec)) return null
  const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
  return builtins.includes(name) || name.startsWith('bun:') ? null : name
}
const DATA_ACCESS = /from\s+['"](@prisma\/client|typeorm|knex|pg|mysql2?|mongoose|sequelize)['"]|\bnew PrismaClient\(|\bDB::(table|select|insert|update|delete)\(|getRepository\(/
/**
 * Added import lines of changed source files → unresolved relative imports (hard: fabricated/moved file), unknown
 * packages (warn: not in node_modules or package.json — hallucinated API or a missing dependency), and layering
 * (warn: controller / route / page / component touching the DB directly).
 */
export function archFindings(added, { exists, hasPackage, builtins = [], aliases = [] }) {
  const hard = []
  const warn = []
  for (const { file, line, text } of added) {
    if (!/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(file) || /\.d\.ts$/.test(file)) continue
    for (const spec of importSpecifiersLine(text)) {
      if (aliases.some((a) => spec === a || spec.startsWith(`${a}/`))) continue
      if (spec.startsWith('.')) {
        if (!resolveRelative(file, spec, exists)) hard.push(`${file}:${line} — import '${spec}' does not resolve to a file (fabricated or moved?)`)
      } else {
        const pkg = packageOf(spec, builtins)
        if (pkg && !hasPackage(pkg)) warn.push(`${file}:${line} — package '${pkg}' is not in package.json/node_modules (hallucinated API or a missing dependency → ask before installing)`)
      }
    }
    if (!isTestPath(file) && /(controller|\.route|routes?\/|\/api\/|pages\/|components?\/|\.page\.|resolver)/i.test(file) && DATA_ACCESS.test(text)) {
      warn.push(`${file}:${line} — data access in a controller/route/UI file (move it behind a service/repository)`)
    }
  }
  return { hard, warn }
}
const importSpecifiersLine = (text) =>
  [...text.matchAll(/^\s*(?:import(?!\s+type\b)[^'"]*?from\s*|import\s*|export\s+(?:\*|\{[^}]*\})\s*from\s*)['"]([^'"]+)['"]|\brequire\(\s*['"]([^'"]+)['"]\s*\)|\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1] ?? m[2] ?? m[3])

/** senior-qa: changed source files with no test file sharing their base name anywhere in `allTests`. */
export function untestedSources(srcFiles, allTests) {
  const base = (p) => p.split('/').pop().replace(/\.(test|spec)(?=\.)/, '').replace(/\.[cm]?[jt]sx?$/, '')
  const tested = new Set(allTests.map(base))
  return srcFiles.filter((f) => !tested.has(base(f)) && !/(^|\/)(index|main|types?|constants?|config)\.[cm]?[jt]sx?$|\.(module|dto|entity|d)\.ts$/.test(f))
}

// ── runner output ───────────────────────────────────────────────────────────
/** Failing test files from Jest/Vitest (`FAIL path`) and node:test (`not ok N - path.test.mjs`) output. */
export function failingTestFiles(out) {
  const files = new Set()
  for (const l of out.replace(/\x1b\[[0-9;]*m/g, '').split('\n')) {
    const m = /^\s*(?:FAIL|❯|×)\s+(\S+\.(?:test|spec)\.[cm]?[jt]sx?)\b/.exec(l) ?? /^\s*not ok \d+ - (\S+\.(?:test|spec)\.[cm]?[jt]sx?)\b/.exec(l)
    if (m) files.add(m[1])
  }
  return [...files]
}

/** A changed .env file that git would commit (ignored ones never reach the changed list). */
export const isEnvFile = (p) => /(^|\/)\.env(\.[\w-]+)?$/.test(p) && !/\.(example|sample|template|dist)$/.test(p)

/** spawnSync result killed by our --timeout */
export const isTimedOut = (r) => r?.error?.code === 'ETIMEDOUT' || (r?.status === null && r?.signal === 'SIGTERM')
