#!/usr/bin/env node
/**
 * Quality Gates runner (see the quality-gates skill). No dependencies; runs from any path.
 * Author: Dozer
 *
 *   node run-gates.mjs [dir] [--plan] [--base <ref>] [--all] [--build] [--e2e] [--audit]
 *                      [--qa [--mutation]] [--allow-real-db] [--skip <gate,...>] [--timeout <min>]
 *
 * Always on, every stack (static, read the git diff only — they execute nothing):
 *   secrets    added lines: private keys, live API keys, tokens, DB URLs with a password; a committable .env file
 *   migration  added lines of *.sql / Laravel / TypeORM / Knex migrations: drop, rename, type change (hard), FK/index/NOT NULL (warn)
 * Stack detection (per directory, several can apply at once, e.g. Laravel + Vite):
 *   node    package.json      test · tsc · syntax · lint · lint:ds · audit · build · e2e · qa
 *   php     composer.json     php-lint (Pint) · php-audit · php-test (PHPUnit)
 *   dotnet  *.sln / *.csproj  dotnet-build · dotnet-test · dotnet-format
 *   swift   Package.swift     swift-build · swift-test
 *   flutter pubspec.yaml      flutter-analyze · flutter-test
 * A directory with no manifest of its own (dnpeople, dntech, pacarent, Asnoor-Halo …) is searched up to
 * 3 levels deep and the gates run once per sub-package found.
 *
 * --plan prints the commands that WOULD run and executes nothing (use it to ask permission first).
 * tsc / lint errors are split into NEW (files changed vs --base, default working tree vs HEAD + untracked)
 * and PRE-EXISTING. Only new errors fail. A missing local toolchain is reported n/a, never as a pass.
 * Test-quality smells (--qa) count ADDED lines only; old `as any` in a touched test file is listed, never failed.
 * Every command is killed after --timeout minutes (default 30) and reported as a hang, not as a pass.
 * Ends with `REPORT: …` and exits 1 if any gate failed (2 if nothing could be gated).
 * Pure logic lives in gate-logic.mjs (shared with Entro.ly) and dozer-logic.mjs; both have node:test suites.
 */
import { execSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as L from './gate-logic.mjs'
import * as D from './dozer-logic.mjs'

const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
const VALUE_OPTS = ['--base', '--skip', '--timeout']
const positional = args.filter((a, i) => !a.startsWith('--') && !VALUE_OPTS.includes(args[i - 1]))
const skip = new Set((opt('--skip') ?? '').split(',').filter(Boolean))
// --static: only the diff-reading gates (secrets, migration, backend, arch); executes nothing; exit 1 on a fail (for CI)
const staticOnly = flag('--static')
const plan = flag('--plan') || staticOnly
const timeoutMin = Number(opt('--timeout') ?? 30) || 30
const q = (s) => JSON.stringify(s)

// ── Stack roots ──────────────────────────────────────────────────────────────
const IGNORE = new Set(['node_modules', '.git', '.next', '.nuxt', '.output', 'dist', 'build', 'vendor', '.pnpm-store', 'bin', 'obj',
  'storage', 'public', 'coverage', '.turbo', '.tmp-pdf-lib', 'claude-skills-main', 'Pods', '.build', 'DerivedData'])
const MANIFEST_FILES = ['package.json', 'composer.json', 'pubspec.yaml', 'Package.swift']
const isStackRoot = (d) => {
  try { return readdirSync(d).some((n) => MANIFEST_FILES.includes(n) || n.endsWith('.sln') || n.endsWith('.csproj')) } catch { return false }
}
function discover(root, maxDepth = 3) {
  const out = []
  const walk = (d, depth) => {
    if (isStackRoot(d)) { out.push(d); return }
    if (depth >= maxDepth) return
    let entries = []
    try { entries = readdirSync(d, { withFileTypes: true }) } catch { return }
    for (const e of entries) if (e.isDirectory() && !IGNORE.has(e.name) && !e.name.startsWith('.')) walk(join(d, e.name), depth + 1)
  }
  walk(root, 0)
  return out
}

const dir = resolve(positional[0] ?? process.cwd())
if (!existsSync(dir)) { console.error(`No such directory: ${dir}`); process.exit(2) }

if (!isStackRoot(dir)) {
  const subs = discover(dir)
  if (!subs.length) {
    console.error(`No gate-able stack in ${dir} (looked 3 levels deep for package.json, composer.json, *.sln, *.csproj, Package.swift, pubspec.yaml).`)
    console.error('Docs-only folder? There are no code gates; check the author-line rule instead.')
    process.exit(2)
  }
  if (subs.length > 12) {
    console.error(`${subs.length} sub-packages found under ${dir}; pass one explicitly:\n${subs.map((s) => `  ${s}`).join('\n')}`)
    process.exit(2)
  }
  const self = fileURLToPath(import.meta.url)
  const forwarded = args.filter((a) => a !== positional[0])
  const summary = []
  for (const sub of subs) {
    console.log(`\n══════ ${relative(process.cwd(), sub) || sub} ══════`)
    const r = spawnSync(process.execPath, [self, sub, ...forwarded], { stdio: 'inherit' })
    summary.push(`${relative(dir, sub)} ${r.status === 0 ? '✅' : r.status === 2 ? 'n/a' : '❌'}`)
    if (r.status === 1) process.exitCode = 1
  }
  console.log(`\nSUB-PACKAGES: ${summary.join(' · ')}`)
  process.exit(process.exitCode ?? 0)
}

// ── Single stack root ────────────────────────────────────────────────────────
const has_ = (f) => existsSync(join(dir, f))
const listDir = readdirSync(dir)
const pkg = has_('package.json') ? JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) : null
const composer = has_('composer.json') ? JSON.parse(readFileSync(join(dir, 'composer.json'), 'utf8')) : null
const dotnetTarget = listDir.find((n) => n.endsWith('.sln')) ?? listDir.find((n) => n.endsWith('.csproj'))
const stacks = new Set([
  pkg && 'node', composer && 'php', dotnetTarget && 'dotnet', has_('Package.swift') && 'swift', has_('pubspec.yaml') && 'flutter',
].filter(Boolean))
const multi = stacks.size > 1

const scripts = pkg?.scripts ?? {}
const has = (s) => typeof scripts[s] === 'string'
const planned = new Set()
const sh = (cmd, opts = {}) => {
  if (plan) { planned.add(cmd); return { status: 0, stdout: '', stderr: '' } }
  // `exec` replaces the shell, so the timeout signal reaches npm/jest itself instead of orphaning it under sh.
  // Only for a single plain command (not `VAR=x cmd`, loops, &&, pipes).
  const single = /^[\w./-]+(\s|$)/.test(cmd) && !/&&|\|\s|;|\bfor\b/.test(cmd)
  const r = spawnSync(single ? `exec ${cmd}` : cmd, { cwd: dir, shell: true, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: timeoutMin * 60_000, ...opts })
  if (D.isTimedOut(r)) {
    r.timedOut = true
    r.status = 124
    r.stderr = `${r.stderr ?? ''}\n[quality-gates] TIMED OUT after ${timeoutMin} min — a hang (open handle, waiting on a network/DB) or the machine slept; NOT a pass. Raise with --timeout <min>.`
  }
  return r
}
const timedOutSummary = () => `timed out after ${timeoutMin} min (hang? machine slept?) — NOT verified`
const git = (cmd) => { try { return execSync(`git ${cmd}`, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return '' } }
const haveBin = (bin) => spawnSync(`command -v ${bin}`, { shell: true, encoding: 'utf8' }).status === 0
const out_ = (r) => `${r.stdout ?? ''}${r.stderr ?? ''}`

const gitRoot = git('rev-parse --show-toplevel')
const base = opt('--base')
// git root-relative → this-dir-relative (diff --name-only and ls-files --full-name both print root-relative paths)
const toDir = (p) => relative(dir, join(gitRoot || dir, p))
const inDir = (p) => !!p && !p.startsWith('..')
const untracked = gitRoot ? git('ls-files --others --exclude-standard --full-name').split('\n').filter(Boolean).map(toDir).filter(inDir) : []
const changed = new Set(
  (gitRoot
    ? [
        ...(base ? git(`diff --name-only ${base}...HEAD`) : '').split('\n'),
        ...git('diff --name-only HEAD').split('\n'),
      ].filter(Boolean).map(toDir)
    : []
  ).concat(untracked).filter(inDir),
)
const changedBy = (re) => [...changed].filter((p) => re.test(p) && existsSync(join(dir, p)))
const changedCode = changedBy(/\.(ts|tsx|js|jsx|mjs|cjs)$/)

// Added lines (what this change actually wrote): `git diff -U0 --relative` is scoped to this dir and prints
// dir-relative paths; every line of an untracked text file counts as added.
const readText = (p, max = 1_000_000) => {
  try { const f = join(dir, p); return statSync(f).size <= max ? readFileSync(f, 'utf8') : '' } catch { return '' }
}
const added = !gitRoot ? [] : [
  ...(base ? L.addedLines(git(`diff -U0 --no-color --relative ${base}...HEAD`)) : []),
  ...L.addedLines(git('diff -U0 --no-color --relative HEAD')),
  ...untracked.flatMap((file) => {
    const src = readText(file)
    return src.includes('\0') ? [] : src.split('\n').map((text, i) => ({ file, line: i + 1, text }))
  }),
]
const addedMap = D.addedByFile(added)
const untrackedSet = new Set(untracked)

const results = []
// secrets / migration only read the diff, so --plan shows their result too
const STATIC_GATES = new Set(['secrets', 'migration', 'backend', 'arch'])
const record = (gate, status, summary, detail = '') => {
  if (plan && !STATIC_GATES.has(gate)) return
  results.push({ gate, status, summary })
  const icon = status === 'pass' ? '✅' : status === 'fail' ? '❌' : '➖'
  console.log(`\n${icon} ${gate}: ${summary}`)
  if (detail) console.log(detail.trimEnd().split('\n').slice(0, 40).map((l) => `   ${l}`).join('\n'))
}
const gateCmd = (gate, cmd, { okSummary, parse, failDetail = (o) => o.slice(-3000) } = {}) => {
  if (skip.has(gate)) return record(gate, 'na', 'skipped (--skip)')
  const r = sh(cmd)
  const o = out_(r)
  const ok = r.status === 0
  // okSummary is only true on success; a failure must never be labelled "clean".
  const missing = /command not found|not recognized as an internal|could not determine executable/i.test(o)
  const failSummary = r.timedOut ? timedOutSummary() : missing ? `exit ${r.status} — tool missing (is it in devDependencies?)` : `exit ${r.status}`
  record(gate, ok ? 'pass' : 'fail', (r.timedOut ? failSummary : parse && parse(o)) || (ok ? okSummary : failSummary) || `exit ${r.status}`, ok ? '' : failDetail(o))
}
const noTool = (gates, tool, note) => gates.forEach((g) => record(g, 'na', `${tool} not installed locally — ${note}; NOT verified`))

const rel = relative(process.cwd(), dir)
console.log(`Quality gates · ${rel.startsWith('..') ? dir : rel || '.'} · ${pkg?.name ?? composer?.name ?? ''} · stacks: ${[...stacks].join(', ')}`)
console.log(`Changed files considered: ${changed.size}${base ? ` (vs ${base})` : ' (working tree vs HEAD + untracked)'} · ${added.length} added line(s)`)
if (!gitRoot) {
  console.log('⚠️  Not a git repository: there is no diff, so every file counts as "unchanged". tsc/lint errors all look pre-existing,')
  console.log('   secrets/migration/qa have nothing to scan (n/a, NOT verified). `git init` + a first commit makes the gates real.')
}

// ═══ STATIC (every stack) ═══════════════════════════════════════════════════
// secrets — never print the secret: file:line, rule and a redacted preview only
if (skip.has('secrets')) record('secrets', 'na', 'skipped (--skip)')
else if (!gitRoot) record('secrets', 'na', 'not a git repo — no diff to scan; NOT verified')
else {
  const hits = L.scanSecrets(added)
  const envFiles = [...changed].filter(D.isEnvFile)
  const detail = [
    ...hits.map((h) => `${h.file}:${h.line} — ${h.rule} (${h.preview})`),
    ...envFiles.map((f) => `${f} — .env file is not git-ignored and would be committed (add it to .gitignore; rotate anything already pushed)`),
  ]
  record('secrets', detail.length ? 'fail' : 'pass',
    detail.length ? `${hits.length} secret(s) on added lines · ${envFiles.length} committable .env file(s)` : `clean (${added.length} added line(s) scanned)`,
    detail.length ? `${detail.join('\n')}\nMove it to env/secret storage. If it was ever pushed, rotate it — deleting the line does not un-leak it.` : '')
}

// migration — destructive / locking schema changes on added lines
if (skip.has('migration')) record('migration', 'na', 'skipped (--skip)')
else if (!gitRoot) record('migration', 'na', 'not a git repo — no diff to scan; NOT verified')
else {
  const sql = L.migrationFindings(added)
  const code = D.codeMigrationFindings(added, (f) => readText(f))
  const hard = [...sql.hard, ...code.hard]
  const warn = [...sql.warn, ...code.warn]
  const touched = new Set(added.map((a) => a.file).filter((f) => /(^|\/)migrations?\/.*\.sql$/i.test(f) || D.isCodeMigration(f)))
  if (!touched.size) record('migration', 'na', 'no migration changed')
  else record('migration', hard.length ? 'fail' : 'pass',
    `${touched.size} migration file(s) · ${hard.length} destructive · ${warn.length} locking warning(s)`,
    [...hard.map((h) => `❌ ${h}`), ...warn.map((w) => `⚠️  ${w}`),
      ...(hard.length ? ['Destructive on purpose? Get Dozer\'s OK, back up first, and deploy the code that stops using the column BEFORE this runs.'] : [])].join('\n'))
}

// backend — senior-backend security lens (OWASP) on added non-test lines + CLAUDE.md "plan first" paths
if (skip.has('backend')) record('backend', 'na', 'skipped (--skip)')
else if (!gitRoot) record('backend', 'na', 'not a git repo — no diff to scan; NOT verified')
else {
  const f = D.backendFindings(added)
  const sensitive = D.sensitivePaths([...changed])
  if (!added.length) record('backend', 'na', 'no added lines')
  else record('backend', f.hard.length ? 'fail' : 'pass',
    `${f.hard.length} security issue(s) · ${f.warn.length} warning(s) · ${sensitive.length} money/auth/schema file(s) touched`,
    [...f.hard.map((h) => `❌ ${h}`), ...f.warn.slice(0, 20).map((w) => `⚠️  ${w}`),
      ...(sensitive.length ? [`🔒 money/auth/Prisma-schema files changed (${sensitive.slice(0, 6).join(', ')}${sensitive.length > 6 ? ' …' : ''}) — CLAUDE.md: plan + Dozer's OK first; tests need idempotency/ownership/401-403 cases (§5)`] : [])].join('\n'))
}

// arch — senior-architect + strict-api: imports that don't resolve (fabricated/moved), unknown packages, DB access in
// controllers/routes/UI. Reads files only.
if (skip.has('arch')) record('arch', 'na', 'skipped (--skip)')
else if (!gitRoot) record('arch', 'na', 'not a git repo — no diff to scan; NOT verified')
else {
  const ups = ['', '..', '../..', '../../..'].map((u) => join(dir, u))
  const depNames = new Set()
  for (const u of ups) {
    try {
      const p = JSON.parse(readFileSync(join(u, 'package.json'), 'utf8'))
      for (const k of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) Object.keys(p[k] ?? {}).forEach((n) => depNames.add(n))
      if (p.name) depNames.add(p.name)
    } catch { /* no package.json at this level */ }
  }
  const tsText = readText('tsconfig.json') + readText('tsconfig.base.json') + readText('jsconfig.json')
  const aliases = [...tsText.matchAll(/"([^"*]+?)\/?\*?"\s*:\s*\[/g)].map((m) => m[1]).filter((a) => !/^(compilerOptions|paths|include|exclude|lib|types|references|extends|files)$/.test(a))
  const baseUrl = /"baseUrl"\s*:\s*"([^"]+)"/.exec(tsText)?.[1]
  const { builtinModules } = await import('node:module')
  const f = D.archFindings(added, {
    exists: (p) => existsSync(join(dir, p)),
    hasPackage: (n) => depNames.has(n) || ups.some((u) => existsSync(join(u, 'node_modules', n))) || (!!baseUrl && existsSync(join(dir, baseUrl, n))),
    builtins: builtinModules,
    aliases,
  })
  const codeTouched = added.some((a) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(a.file))
  // god files: changed non-test source over 800 lines
  const big = changedCode.filter((p) => !D.isTestPath(p)).map((p) => [p, readText(p).split('\n').length]).filter(([, n]) => n > 800)
  const warn = [...f.warn, ...big.map(([p, n]) => `${p} — ${n} lines; split by responsibility before it grows further`)]
  if (!codeTouched) record('arch', 'na', 'no JS/TS lines added')
  else record('arch', f.hard.length ? 'fail' : 'pass', `${f.hard.length} unresolved import(s) · ${warn.length} warning(s)`,
    [...f.hard.map((h) => `❌ ${h}`), ...warn.slice(0, 20).map((w) => `⚠️  ${w}`)].join('\n'))
}

// ═══ NODE ═══════════════════════════════════════════════════════════════════
if (stacks.has('node')) {
  // 1. test
  if (skip.has('test')) record('test', 'na', 'skipped (--skip)')
  else if (!has('test') || /no test specified/.test(scripts.test)) {
    record('test', multi ? 'na' : 'fail', multi ? 'no npm "test" script (tests live in the other stack)' : 'no real "test" script — set up the repo test runner first')
  } else {
    const r = sh('npm test --silent 2>&1')
    const out = out_(r)
    const jest = /Tests:\s+(.*)/.exec(out)?.[1]
    const vitest = /^\s*Tests\s+(\d.*)$/m.exec(out)?.[1]
    const nodePass = /# pass (\d+)/.exec(out)?.[1]
    const nodeFail = /# fail (\d+)/.exec(out)?.[1]
    const counted = jest ? jest.trim() : vitest ? vitest.trim() : nodePass !== undefined ? `${nodePass} passed, ${nodeFail ?? 0} failed` : `exit ${r.status}`
    // A red test file this change did not touch is pre-existing or depends on time/env (dnFinance demo-seed went red a
    // month after it was written because it read the real clock). Still a fail — but say which kind it is.
    const failFiles = r.status === 0 ? [] : D.failingTestFiles(out)
    const untouched = failFiles.filter((f) => ![...changed].some((c) => c === f || c.endsWith(`/${f}`) || f.endsWith(`/${c}`)))
    const summary = r.timedOut ? timedOutSummary()
      : `${counted}${untouched.length ? ` · ${untouched.length} failing file(s) NOT touched by this change (pre-existing or time/env-dependent — time bomb?)` : ''}`
    // Keep the actual error under each failing test (Jest "● suite › name" block), not just the name:
    // a flaky failure that can't be reproduced later is only diagnosable from this first output.
    const lines = out.split('\n')
    const blocks = []
    lines.forEach((l, i) => {
      if (/●/.test(l) && !/● Console/.test(l)) {
        const end = lines.findIndex((m, j) => j > i && /^\s*●/.test(m))
        blocks.push(lines.slice(i, Math.min(end === -1 ? lines.length : end, i + 25)).join('\n'))
      } else if (/✕|×|FAIL |not ok |# fail [1-9]/.test(l)) blocks.push(l)
    })
    const failing = [...new Set(blocks)].join('\n')
    let logNote = ''
    if (r.status !== 0) {
      try {
        const logPath = join(tmpdir(), `quality-gates-test-${Date.now()}.log`)
        writeFileSync(logPath, out)
        logNote = `\n(full test output: ${logPath})`
      } catch { /* logging is best-effort */ }
    }
    const untouchedNote = untouched.length ? `\nNot touched by this change: ${untouched.join(', ')} — check for Date.now()/new Date() without a pinned clock, network, or shared DB state.` : ''
    record('test', r.status === 0 ? 'pass' : 'fail', summary, r.status === 0 ? '' : (failing || out.slice(-3000)).slice(0, 6000) + untouchedNote + logNote)
  }

  // 2. tsc (workspace `typecheck` script if present, else bare tsc)
  if (skip.has('tsc')) record('tsc', 'na', 'skipped (--skip)')
  else if (!has('typecheck') && !has_('tsconfig.json')) record('tsc', 'na', 'no typecheck script / tsconfig.json')
  else {
    const r = sh(has('typecheck') ? 'npm run typecheck --silent 2>&1' : 'npx --no-install tsc --noEmit --pretty false 2>&1')
    const all = out_(r).split('\n')
    const errors = all.filter((l) => /error TS\d+/.test(l))
    const fileOf = (l) => /^(?:.*?\s)?([^\s()]+)\(\d+,\d+\): error TS/.exec(l)?.[1] ?? ''
    const isNew = (l) => {
      const f = fileOf(l)
      return !!f && [...changed].some((c) => c === f || c.endsWith(`/${f}`) || f.endsWith(`/${c}`))
    }
    const fresh = errors.filter(isNew)
    const old = errors.filter((l) => !isNew(l))
    const stalePrisma = old.some((l) => /does not exist on type 'PrismaClient|ScalarFieldEnum|WhereInput/.test(l))
    // failed but printed no parseable error (crash, missing binary, bad tsconfig) → never report green
    if (r.status !== 0 && errors.length === 0) record('tsc', 'fail', `typecheck exited ${r.status} without parseable errors`, all.slice(-40).join('\n'))
    else record(
      'tsc',
      fresh.length === 0 ? 'pass' : 'fail',
      `${fresh.length} new error(s) in changed files · ${old.length} pre-existing elsewhere${stalePrisma ? ' (looks like a stale Prisma client → npx prisma generate)' : ''}`,
      [...fresh, ...(fresh.length ? [] : old.slice(0, 5).map((l) => `(pre-existing) ${l}`))].join('\n'),
    )
  }

  // 2b. syntax — plain-JS projects have no tsc; `node --check` catches a parse error before the browser does.
  // Changed .js/.mjs/.cjs files; in a non-git folder without tsc, every JS file (capped).
  if (skip.has('syntax')) record('syntax', 'na', 'skipped (--skip)')
  else {
    const hasTsc = has('typecheck') || has_('tsconfig.json')
    let files = changedBy(/\.(js|mjs|cjs)$/)
    let scope = `${files.length} changed JS file(s)`
    if (!gitRoot && !hasTsc) {
      const all = []
      const walk = (d) => {
        for (const e of readdirSync(join(dir, d), { withFileTypes: true })) {
          if (all.length >= 300) return
          const p = d ? `${d}/${e.name}` : e.name
          if (e.isDirectory()) { if (!IGNORE.has(e.name) && !e.name.startsWith('.')) walk(p) }
          else if (/\.(js|mjs|cjs)$/.test(e.name) && !/\.min\.js$/.test(e.name)) all.push(p)
        }
      }
      try { walk('') } catch { /* unreadable dir: leave the list as is */ }
      files = all
      scope = `all ${all.length} JS file(s) (no git, no tsc)${all.length >= 300 ? ' — capped at 300' : ''}`
    }
    if (!files.length) record('syntax', 'na', hasTsc ? 'no changed plain-JS files (TS is covered by tsc)' : 'no changed JS files')
    else {
      const r = sh(`for f in ${files.map(q).join(' ')}; do node --check "$f" 2>&1 || echo "SYNTAX_FAIL $f"; done`)
      const bad = (r.stdout ?? '').split('\n').filter((l) => l.startsWith('SYNTAX_FAIL ')).map((l) => l.slice(12))
      record('syntax', r.timedOut ? 'fail' : bad.length ? 'fail' : 'pass',
        r.timedOut ? timedOutSummary() : bad.length ? `${bad.length} file(s) do not parse — ${scope}` : `parses — ${scope}`,
        bad.length ? (r.stdout ?? '').slice(0, 4000) : '')
    }
  }

  // 3. lint
  if (skip.has('lint')) record('lint', 'na', 'skipped (--skip)')
  else {
    const flat = ['eslint.config.js', 'eslint.config.mjs', 'eslint.config.cjs', 'eslint.config.ts'].some(has_)
    const legacy = ['.eslintrc.json', '.eslintrc.js', '.eslintrc.cjs', '.eslintrc'].some(has_) || !!pkg.eslintConfig
    if (!flat && !legacy) {
      if (has('lint') && !/^npm run typecheck\b/.test(scripts.lint)) gateCmd('lint', 'npm run lint --silent 2>&1', { okSummary: '`npm run lint` clean' })
      else record('lint', 'na', has('lint') ? '`lint` script is only typecheck (already covered by tsc)' : 'no ESLint config / lint script')
    } else if (![dir, join(dir, '..'), join(dir, '../..'), join(dir, '../../..')].some((d) => existsSync(join(d, 'node_modules/.bin/eslint')))) {
      // Config exists but eslint isn't installed (here or hoisted in a workspace root): a real fail, not "? errors".
      record('lint', 'fail', 'ESLint config present but eslint is not installed — add it to devDependencies and npm install')
    } else {
      const env = legacy && !flat ? 'ESLINT_USE_FLAT_CONFIG=false ' : ''
      if (!flag('--all') && changedCode.length > 0) {
        const r = sh(`${env}npx --no-install eslint --no-warn-ignored ${changedCode.map(q).join(' ')} 2>&1`)
        const out = r.stdout ?? ''
        const errs = Number(/(\d+) errors?/.exec(out)?.[1] ?? (r.status === 0 ? 0 : NaN))
        const warns = Number(/(\d+) warnings?/.exec(out)?.[1] ?? 0)
        record('lint', r.status === 0 ? 'pass' : 'fail', `${Number.isNaN(errs) ? 'eslint failed to run' : `${errs} error(s)`}, ${warns} warning(s) in ${changedCode.length} changed file(s)`, r.status === 0 ? '' : out.slice(-4000))
      } else {
        // straight through eslint (`next lint` is gone in Next 16, so `npm run lint` can't be trusted)
        const r = sh(`${env}npx --no-install eslint . 2>&1`)
        const out = out_(r)
        const errs = /(\d+) errors?/.exec(out)?.[1] ?? (r.status === 0 ? '0' : '?')
        const warns = /(\d+) warnings?/.exec(out)?.[1] ?? '0'
        record('lint', r.status === 0 ? 'pass' : 'fail', `${errs} error(s), ${warns} warning(s) — whole repo (${flag('--all') ? '--all' : 'no changed code files'})`, r.status === 0 ? '' : out.slice(-4000))
      }
    }
  }

  // 4. lint:ds
  if (skip.has('lint:ds')) record('lint:ds', 'na', 'skipped (--skip)')
  else if (!has('lint:ds')) record('lint:ds', 'na', 'repo has no lint:ds')
  else {
    const r = sh(`npm run lint:ds --silent ${flag('--all') ? '-- --all ' : ''}2>&1`)
    record('lint:ds', r.status === 0 ? 'pass' : 'fail', r.status === 0 ? 'clean on added lines' : 'raw hex / px / off-system font on added lines', r.status === 0 ? '' : out_(r).slice(-3000))
  }

  // 4b. audit — runs when package.json dependencies changed (or --audit / --all). npm audit needs the network.
  // High/critical advisories on a dependency this change added/bumped fail; the rest are listed. A new dependency
  // with a copyleft/source-available license (GPL, AGPL, SSPL, BUSL …) fails too: closed SaaS needs sign-off.
  if (skip.has('audit')) record('audit', 'na', 'skipped (--skip)')
  else {
    let before = {}
    try { before = gitRoot ? JSON.parse(git('show HEAD:./package.json') || '{}') : {} } catch { before = {} }
    const deps = gitRoot ? L.dependencyChanges(before, pkg) : { added: [], changed: [], removed: [] }
    const touchedDeps = [...deps.added, ...deps.changed].map((d) => d.name)
    const lock = ['package-lock.json', 'npm-shrinkwrap.json'].find(has_) ??
      [join('..', 'package-lock.json'), join('..', '..', 'package-lock.json')].find(has_)
    if (!touchedDeps.length && !flag('--audit') && !flag('--all')) record('audit', 'na', 'dependencies unchanged (pass --audit to audit anyway)')
    else if (!lock) record('audit', 'na', `no package-lock.json (pnpm/yarn?) — run the package manager's own audit; NOT verified${touchedDeps.length ? ` · changed: ${touchedDeps.join(', ')}` : ''}`)
    else {
      const r = sh('npm audit --json 2>/dev/null')
      let json = null
      try { json = JSON.parse(r.stdout || 'null') } catch { json = null }
      const licenseBad = deps.added
        .map((d) => { try { return { ...d, license: JSON.parse(readFileSync(join(dir, 'node_modules', d.name, 'package.json'), 'utf8')).license } } catch { return { ...d, license: undefined } } })
        .filter((d) => L.licenseVerdict(d.license) === 'deny')
        .map((d) => `${d.name} — license ${typeof d.license === 'string' ? d.license : d.license?.type} (copyleft/source-available: needs Dozer's sign-off)`)
      const depLines = [...deps.added.map((d) => `+ ${d.name}@${d.range}`), ...deps.changed.map((d) => `~ ${d.name} ${d.from} → ${d.range}`), ...deps.removed.map((n) => `- ${n}`)]
      if (plan) record('audit', 'na', 'plan')
      else if (r.timedOut) record('audit', 'na', timedOutSummary())
      else if (!json || json.error) record('audit', 'na', `npm audit could not run (offline / registry unreachable?) — NOT verified`, [json?.error?.summary ?? out_(r).slice(-300), ...licenseBad].join('\n'))
      else {
        const f = L.auditFindings(json, touchedDeps)
        const hard = [...f.hard, ...licenseBad]
        record('audit', hard.length ? 'fail' : 'pass',
          `${f.hard.length} high/critical on changed deps · ${licenseBad.length} license issue(s) · ${f.other.length} other high/critical (pre-existing)`,
          [...hard.map((h) => `❌ ${h}`), ...f.other.slice(0, 10).map((o) => `⚠️  ${o}`), ...depLines.map((d) => `📦 ${d}`)].join('\n'))
      }
    }
  }

  // 5. build — explicit, because it is slow and sometimes needs env; required for CSS/JS/bundler/config changes
  if (skip.has('build')) record('build', 'na', 'skipped (--skip)')
  else if (!has('build')) record('build', 'na', 'no build script')
  else if (!flag('--build') && !flag('--all')) record('build', 'na', 'not run (pass --build; required for CSS/JS/Vite/bundler/config changes)')
  else gateCmd('build', 'npm run build --silent 2>&1', { okSummary: 'build succeeded' })

  // 6. e2e
  if (skip.has('e2e')) record('e2e', 'na', 'skipped (--skip)')
  else if (!has('test:e2e')) record('e2e', 'na', 'repo has no test:e2e (Playwright not set up — first install is a new dependency, get approval first)')
  else if (!flag('--e2e')) record('e2e', 'na', 'not run (pass --e2e; required when a critical flow changed)')
  else {
    const r = sh('npm run test:e2e --silent 2>&1')
    const out = out_(r)
    record('e2e', r.status === 0 ? 'pass' : 'fail', /(\d+) passed/.exec(out)?.[0] ?? `exit ${r.status}`, r.status === 0 ? '' : out.slice(-3000))
  }

  // 7. qa (test quality) — only with --qa
  // Static smell scan of changed test files, 3x flakiness rerun, coverage of changed source files,
  // optional mutation run. Fails only on hard rules (green-washing, assertion-free test, flaky/failing changed
  // tests); smells and low coverage are warnings.
  if (skip.has('qa')) record('qa', 'na', 'skipped (--skip)')
  else if (!flag('--qa')) record('qa', 'na', 'not run (pass --qa for test-quality review)')
  else {
    const isTest = D.isTestPath
    const testFiles = changedCode.filter(isTest)
    const srcFiles = changedCode.filter((p) => !isTest(p) && /\.(ts|tsx|js|jsx|mjs)$/.test(p) && !/\.d\.ts$/.test(p))
    const hard = []
    const warn = []
    const prior = []

    // Smells judged on ADDED lines only (untracked file = all new). Old `as any` in a file you touched is listed
    // as pre-existing and does not fail this change; clean it up in its own commit.
    if (!gitRoot) warn.push('not a git repo — cannot tell new lines from old; smell scan skipped')
    else for (const f of testFiles) {
      const r = D.smellFindings(f, readText(f), untrackedSet.has(f) ? null : addedMap.get(f) ?? new Set())
      hard.push(...r.hard)
      warn.push(...r.warn)
      prior.push(...r.old)
    }
    // senior-qa: changed source with no matching test anywhere in the repo (by base name)
    if (srcFiles.length) {
      const allTests = gitRoot ? (git('ls-files --full-name') ?? '').split('\n').filter((p) => D.isTestPath(p)) : []
      const untested = D.untestedSources(srcFiles, [...allTests, ...testFiles])
      if (untested.length) warn.push(`no test file found for ${untested.length} changed source file(s): ${untested.slice(0, 8).join(', ')}${untested.length > 8 ? ' …' : ''} — feature/bugfix needs tests (refactor: say so)`)
    }

    // flakiness: rerun the changed tests 3x
    const testScripts = `${scripts.test ?? ''} ${scripts['test:unit'] ?? ''}`
    const usesJest = /\bjest\b/.test(testScripts)
    const usesVitest = !usesJest && /\bvitest\b/.test(testScripts)
    const nodePrefix = !usesJest && !usesVitest && /\bnode\b.*--test\b/.test(scripts.test ?? '') ? scripts.test.split('--test')[0].trim() : null
    const runner = usesJest
      ? (files) => `npx --no-install jest --silent ${files}`
      : usesVitest ? (files) => `npx --no-install vitest run ${files}`
        : nodePrefix ? (files) => `${nodePrefix} --test ${files}` : null
    const runnable = testFiles.filter((p) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(p))
    if (runnable.length && runner) {
      const files = runnable.map(q).join(' ')
      const runs = [1, 2, 3].map(() => sh(`${runner(files)} 2>&1`).status)
      const ok = runs.filter((s) => s === 0).length
      if (ok === 0) hard.push(`changed tests fail (3/3 runs red): ${runner(files)}`)
      else if (ok < 3) hard.push(`FLAKY: changed tests passed ${ok}/3 runs`)
    } else if (runnable.length) warn.push('flakiness rerun skipped: unknown test runner')

    // coverage of changed source files (warn < 80% lines)
    const covLines = []
    if (srcFiles.length && testFiles.length && usesJest) {
      const tmp = join(dir, 'node_modules', '.cache', 'quality-gates-coverage')
      const from = srcFiles.map((f) => `--collectCoverageFrom=${q(f)}`).join(' ')
      sh(`npx --no-install jest --silent --coverage --coverageReporters=json-summary --coverageDirectory=${q(tmp)} ${from} ${testFiles.map(q).join(' ')} 2>&1`)
      const summaryPath = join(tmp, 'coverage-summary.json')
      if (existsSync(summaryPath)) {
        const summary = JSON.parse(readFileSync(summaryPath, 'utf8'))
        for (const [file, m] of Object.entries(summary)) {
          if (file === 'total') continue
          const pct = m.lines?.pct ?? 0
          covLines.push(`${relative(dir, file)}: lines ${pct}% · branches ${m.branches?.pct ?? 0}%`)
          if (pct < 80) warn.push(`coverage ${pct}% lines < 80% — ${relative(dir, file)} (only these tests counted)`)
        }
      } else if (!plan) warn.push('coverage not produced (jest --coverage failed)')
    } else if (srcFiles.length && testFiles.length && nodePrefix) {
      const r = sh(`${nodePrefix} --experimental-test-coverage --test ${testFiles.map(q).join(' ')} 2>&1`)
      for (const f of srcFiles) {
        const row = (r.stdout ?? '').split('\n').find((l) => l.includes(f.split('/').pop()) && /\|/.test(l))
        if (row) covLines.push(row.replace(/^#\s*/, '').trim())
      }
    } else if (srcFiles.length && testFiles.length && usesVitest) warn.push('coverage not measured for Vitest here — run the repo\'s own `test:coverage` if it has one')

    // mutation (Stryker) — only when installed AND --mutation
    const strykerInstalled = existsSync(join(dir, 'node_modules', '@stryker-mutator', 'core'))
    let mutation = 'mutation n/a (Stryker not installed — first install is a new dependency, get approval first)'
    if (strykerInstalled && flag('--mutation') && srcFiles.length) {
      const r = sh(`npx --no-install stryker run --mutate ${srcFiles.map(q).join(',')} 2>&1`)
      const score = /Mutation score[^\d]*([\d.]+)/i.exec(r.stdout ?? '')?.[1]
      mutation = `mutation score ${score ?? '?'}%`
      if (score !== undefined && Number(score) < 60) warn.push(`mutation score ${score}% < 60% — tests do not constrain the code (closed AI loop?)`)
    } else if (strykerInstalled) mutation = 'mutation not run (pass --mutation)'

    const detail = [...hard.map((h) => `❌ ${h}`), ...warn.map((w) => `⚠️  ${w}`), ...covLines.map((c) => `📊 ${c}`),
      ...prior.slice(0, 10).map((p) => `ℹ️  pre-existing, not counted: ${p}`)].join('\n')
    record('qa', hard.length ? 'fail' : 'pass', `${testFiles.length} changed test file(s) · ${hard.length} hard issue(s) · ${warn.length} warning(s) · ${prior.length} pre-existing · ${mutation}`, detail)
  }
} else if (flag('--qa') && !skip.has('qa')) {
  record('qa', 'na', 'test-quality scan only understands JS/TS test runners (Jest, Vitest, node:test) — review PHP/.NET tests by hand with the smell buckets in SKILL.md §7')
}

// ═══ PHP / LARAVEL ══════════════════════════════════════════════════════════
if (stacks.has('php')) {
  const cs = composer.scripts ?? {}
  const phpGates = ['php-lint', 'php-audit', 'php-test']
  if (!haveBin('php') || !haveBin('composer')) noTool(phpGates, 'php/composer', 'run the gates on the server or in CI')
  else {
    const phpFiles = changedBy(/\.php$/).filter((p) => !p.startsWith('vendor/'))
    const pint = has_('vendor/bin/pint')

    // php-lint — Pint (code style), scoped to changed files unless --all
    if (skip.has('php-lint')) record('php-lint', 'na', 'skipped (--skip)')
    else if (pint) {
      const scoped = !flag('--all') && phpFiles.length > 0
      gateCmd('php-lint', `vendor/bin/pint --test ${scoped ? phpFiles.map(q).join(' ') : ''} 2>&1`.trim(), {
        okSummary: scoped ? `Pint clean in ${phpFiles.length} changed file(s)` : 'Pint clean — whole repo',
      })
    } else if (cs.lint) gateCmd('php-lint', 'composer lint 2>&1', { okSummary: '`composer lint` clean' })
    else record('php-lint', 'na', 'no Pint (vendor/bin/pint) and no composer "lint" script')

    // php-audit — known-CVE check (needs network)
    if (skip.has('php-audit')) record('php-audit', 'na', 'skipped (--skip)')
    else {
      const r = sh('composer audit --no-interaction 2>&1')
      const o = out_(r)
      if (r.status !== 0 && /curl error|could not resolve|network|timed out/i.test(o)) record('php-audit', 'na', 'could not reach Packagist (offline) — NOT verified', o.slice(-500))
      else record('php-audit', r.status === 0 ? 'pass' : 'fail', r.status === 0 ? 'no advisories' : 'security advisories found', r.status === 0 ? '' : o.slice(-3000))
    }

    // php-test — PHPUnit / Laravel. Refuse to run against a real database.
    if (skip.has('php-test')) record('php-test', 'na', 'skipped (--skip)')
    else {
      const cfgName = ['phpunit.xml', 'phpunit.xml.dist'].find(has_)
      const cfg = cfgName ? readFileSync(join(dir, cfgName), 'utf8') : ''
      const safeDb = /name="DB_DATABASE"\s+value=":memory:"/.test(cfg) || /name="DB_CONNECTION"\s+value="(array|null)"/.test(cfg) || /DB_DATABASE"\s+value="[^"]*test/i.test(cfg)
      if (cfgName && !safeDb && !flag('--allow-real-db')) {
        record('php-test', 'na', `refusing to run: ${cfgName} does not force an in-memory/test database — add DB_DATABASE=:memory: or pass --allow-real-db`)
      } else {
        const cmd = cs.test ? 'composer test 2>&1' : has_('artisan') ? 'php artisan test 2>&1' : has_('vendor/bin/phpunit') ? 'vendor/bin/phpunit 2>&1' : null
        if (!cmd) record('php-test', 'fail', 'no test entry point (composer "test" script, artisan, or vendor/bin/phpunit)')
        else {
          const r = sh(cmd)
          const o = out_(r)
          const summary = /Tests:\s+([^\n]*)/.exec(o)?.[1]?.trim() ?? /OK \((\d+ tests?[^)]*)\)/.exec(o)?.[1] ?? `exit ${r.status}`
          const failing = o.split('\n').filter((l) => /FAIL|✘|⨯|Failed asserting|Error/.test(l)).join('\n')
          record('php-test', r.status === 0 ? 'pass' : 'fail', summary, r.status === 0 ? '' : failing || o.slice(-3000))
        }
      }
    }
  }
}

// ═══ .NET ═══════════════════════════════════════════════════════════════════
if (stacks.has('dotnet')) {
  const dnGates = ['dotnet-build', 'dotnet-test', 'dotnet-format']
  if (!haveBin('dotnet')) noTool(dnGates, 'dotnet SDK', 'workspace rule: do not install toolchains locally; Dozer builds/tests')
  else {
    const csFiles = changedBy(/\.cs$/)
    gateCmd('dotnet-build', `dotnet build ${q(dotnetTarget)} --nologo -v q 2>&1`, {
      okSummary: 'build succeeded',
      parse: (o) => { const n = (o.match(/error [A-Z]+\d+/g) ?? []).length; return n ? `${n} build error(s)` : /Build succeeded/.test(o) ? 'build succeeded' : '' },
      failDetail: (o) => o.split('\n').filter((l) => /error [A-Z]+\d+/.test(l)).slice(0, 30).join('\n') || o.slice(-3000),
    })
    if (skip.has('dotnet-test')) record('dotnet-test', 'na', 'skipped (--skip)')
    else {
      const r = sh(`dotnet test ${q(dotnetTarget)} --nologo -v q 2>&1`)
      const o = out_(r)
      const m = /(?:Passed|Failed)!\s+-\s+Failed:\s*(\d+),\s*Passed:\s*(\d+)/.exec(o)
      if (/No test is available/i.test(o) && r.status === 0) record('dotnet-test', 'na', 'no test projects in this target')
      else record('dotnet-test', r.status === 0 ? 'pass' : 'fail', m ? `${m[2]} passed, ${m[1]} failed` : `exit ${r.status}`, r.status === 0 ? '' : o.split('\n').filter((l) => /\[FAIL\]|Failed |error /.test(l)).slice(0, 30).join('\n') || o.slice(-3000))
    }
    if (skip.has('dotnet-format')) record('dotnet-format', 'na', 'skipped (--skip)')
    else if (!flag('--all') && !csFiles.length) record('dotnet-format', 'na', 'no changed .cs files (pass --all for the whole solution)')
    else gateCmd('dotnet-format', `dotnet format ${q(dotnetTarget)} --verify-no-changes --no-restore ${flag('--all') ? '' : `--include ${csFiles.map(q).join(' ')}`} 2>&1`.trim(), { okSummary: 'formatting clean' })
  }
}

// ═══ SWIFT ══════════════════════════════════════════════════════════════════
if (stacks.has('swift')) {
  if (!haveBin('swift')) noTool(['swift-build', 'swift-test'], 'swift', 'install Xcode command line tools')
  else {
    gateCmd('swift-build', 'swift build 2>&1', { okSummary: 'build succeeded' })
    if (has_('Tests')) gateCmd('swift-test', 'swift test 2>&1', { parse: (o) => /Executed (\d+ tests?, with \d+ failures?)/.exec(o)?.[1] })
    else record('swift-test', 'na', 'no Tests/ directory')
  }
}

// ═══ FLUTTER ════════════════════════════════════════════════════════════════
if (stacks.has('flutter')) {
  if (!haveBin('flutter')) noTool(['flutter-analyze', 'flutter-test'], 'flutter', 'install the Flutter SDK yourself')
  else {
    gateCmd('flutter-analyze', 'flutter analyze 2>&1', { okSummary: 'no issues' })
    if (has_('test')) gateCmd('flutter-test', 'flutter test 2>&1')
    else record('flutter-test', 'na', 'no test/ directory')
  }
}

// ── Report ───────────────────────────────────────────────────────────────────
if (staticOnly) {
  const failed = results.filter((r) => r.status === 'fail')
  console.log(`\nREPORT (static): ${results.map((r) => `${r.gate} ${r.status === 'pass' ? '✅' : r.status === 'fail' ? '❌' : 'n/a'}`).join(' · ')}`)
  process.exit(failed.length ? 1 : 0)
}
if (plan) {
  console.log('\nPLAN — nothing was executed. These commands would run (cwd = this directory):')
  for (const c of planned) console.log(`  $ ${c}`)
  if (!planned.size) console.log('  (no commands — every gate is n/a for this directory)')
  process.exit(0)
}
const icon = (s) => (s === 'pass' ? '✅' : s === 'fail' ? '❌' : 'n/a')
const short = {
  test: (r) => r.summary.split(',')[0] + (/NOT touched/.test(r.summary) ? ' (some failing files untouched — time bomb?)' : ''),
  tsc: (r) => r.summary.split(' · ')[0],
  lint: (r) => r.summary.split(' in ')[0],
  secrets: (r) => (r.status === 'pass' ? 'clean' : r.summary),
  migration: (r) => r.summary.split(' · ').slice(1).join(', '),
  syntax: (r) => r.summary.split(' — ')[0],
  audit: (r) => r.summary.split(' · ').slice(0, 2).join(', '),
  backend: (r) => r.summary.split(' · ').filter((s) => !/^0 /.test(s)).join(', ') || 'clean',
  arch: (r) => r.summary.split(' · ').filter((s) => !/^0 /.test(s)).join(', ') || 'clean',
  qa: (r) => r.summary.split(' · ').slice(1, 3).join(', '),
}
const line = results
  .map((r) => `${r.gate} ${icon(r.status)}${r.status === 'na' ? '' : ` ${(short[r.gate] ?? ((x) => x.summary.split(' · ')[0].slice(0, 48)))(r)}`}`.trim())
  .join(' · ')
console.log(`\nREPORT: ${line}`)
process.exit(results.some((r) => r.status === 'fail') ? 1 : 0)
