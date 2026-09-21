/**
 * Scheduled job runner — the first recurring-job infrastructure this project has.
 *
 * `docs/reference/09-known-gaps.md` lists "no scheduled job runner at all" as a
 * gap: the retention/erasure job (and the licence-expiry check) need something
 * to invoke them on a schedule. This is that something.
 *
 * Design:
 *   - Zero new dependencies. A tiny, standard 5-field cron matcher (supports
 *     `*`, `,`, `-`, step ranges, and exact values; dom/dow numeric) drives it.
 *   - Jobs are registered in `JOBS` with a schedule + the script to run. Each
 *     job is spawned via `npx tsx <script> --apply` from the project root.
 *   - Overlap guard: a job that is still running when its next tick arrives is
 *     skipped (never stacked), so a slow DB sweep can't spawn duplicates.
 *   - Two modes:
 *       default  → run forever, waking every 30s, firing due jobs.
 *       --once   → fire every registered job exactly once, then exit 0
 *                  (handy when an external cron/orchestrator wants a single
 *                  entrypoint instead of a long-lived process).
 *       --list   → print the schedule and exit.
 *
 * Deployment options (pick one):
 *   a) Long-lived sidecar:  `npm run jobs`  (keeps this process alive).
 *   b) External cron:       0 3 * * *  cd /app && npm run retention
 *      (calls the script directly; no runner process needed).
 *   c) External cron → runner: 0 3 * * *  cd /app && npm run jobs -- --once
 *
 * Usage:
 *   npx tsx scripts/job-runner.ts            # run forever
 *   npx tsx scripts/job-runner.ts --once     # run all due jobs once
 *   npx tsx scripts/job-runner.ts --list     # show schedule
 */
import { spawn } from 'node:child_process'
import path from 'node:path'

type Job = {
  name: string
  /** 5-field cron: minute hour day-of-month month day-of-week. */
  schedule: string
  script: string
  args?: string[]
}

// The registry. Each job is spawned via `npx tsx <script> <args>` from the
// project root. `licence-expiry-check.ts` sends alerts; `retention-cleanup.ts`
// erases/anonymises.
const JOBS: Job[] = [
  {
    name: 'retention',
    schedule: '0 3 * * *', // nightly 03:00 (set your TZ via TZ=Asia/Muscat)
    script: 'scripts/retention-cleanup.ts',
    args: ['--apply'],
  },
  {
    name: 'licence-expiry',
    schedule: '0 4 * * *', // nightly 04:00, after retention
    script: 'scripts/licence-expiry-check.ts',
    args: ['--apply'],
  },
]

const ONCE = process.argv.includes('--once')
const LIST = process.argv.includes('--list') || process.argv.includes('-l')

// ── cron matching ──────────────────────────────────────────────────────────
function fieldMatches(spec: string, value: number): boolean {
  if (spec === '*') return true
  for (const part of spec.split(',')) {
    if (part.includes('/')) {
      const [range, stepStr] = part.split('/')
      const step = Number(stepStr)
      if (!step) continue
      // `*/n` → every n from 0; `a-b/n` → every n within [a,b].
      const [lo, hi] = range === '*' ? [0, value] : range.split('-').map(Number)
      if (value >= lo && value <= (range === '*' ? 1000 : hi) && (value - lo) % step === 0) return true
    } else if (part.includes('-')) {
      const [lo, hi] = part.split('-').map(Number)
      if (value >= lo && value <= hi) return true
    } else if (Number(part) === value) {
      return true
    }
  }
  return false
}

function matchesCron(schedule: string, date: Date): boolean {
  const [m, h, dom, mon, dow] = schedule.trim().split(/\s+/)
  const d = date.getDay() // 0=Sun..6=Sat
  const dowOk = fieldMatches(dow, d === 0 ? 7 : d) || fieldMatches(dow, d) // accept 7 as Sunday
  return (
    fieldMatches(m, date.getMinutes()) &&
    fieldMatches(h, date.getHours()) &&
    fieldMatches(dom, date.getDate()) &&
    fieldMatches(mon, date.getMonth() + 1) &&
    dowOk
  )
}

// ── execution ────────────────────────────────────────────────────────────────
const running = new Map<string, boolean>()

function runJob(job: Job): void {
  if (running.get(job.name)) {
    console.log(`[jobs] skip ${job.name} — previous run still active`)
    return
  }
  running.set(job.name, true)
  const cwd = process.cwd()
  const file = path.join(cwd, job.script)
  console.log(`[jobs] ▶ ${job.name}  npx tsx ${job.script} ${(job.args ?? []).join(' ')}  (${new Date().toISOString()})`)
  const child = spawn('npx', ['tsx', file, ...(job.args ?? [])], { cwd, stdio: 'inherit' })
  child.on('exit', (code) => {
    running.set(job.name, false)
    console.log(`[jobs] ■ ${job.name} exited ${code ?? 'null'}  (${new Date().toISOString()})`)
  })
  child.on('error', (err) => {
    running.set(job.name, false)
    console.error(`[jobs] ✗ ${job.name} failed to spawn: ${err.message}`)
  })
}

if (LIST) {
  console.log('Registered jobs:')
  for (const j of JOBS) console.log(`  ${j.schedule.padEnd(14)} ${j.name}  → npx tsx ${j.script} ${(j.args ?? []).join(' ')}`)
  process.exit(0)
}

if (ONCE) {
  console.log(`[jobs] --once: firing ${JOBS.length} job(s)`)
  for (const j of JOBS) runJob(j)
  // Give spawned children a moment; they inherit stdio so output is visible.
  process.exit(0)
}

console.log(`[jobs] runner started with ${JOBS.length} job(s). Schedules:`)
for (const j of JOBS) console.log(`  ${j.schedule.padEnd(14)} ${j.name}`)
console.log('[jobs] ticking every 30s — Ctrl-C to stop.')

// Fire anything due at start, then on each minute boundary.
let lastMinute = -1
const tick = () => {
  const now = new Date()
  const minute = now.getMinutes()
  for (const job of JOBS) {
    if (matchesCron(job.schedule, now) && minute !== lastMinute) runJob(job)
  }
  lastMinute = minute
}
tick()
setInterval(tick, 30_000)
