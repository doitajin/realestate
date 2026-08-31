import 'dotenv/config'
import { execSync } from 'node:child_process'
import { getPayload } from 'payload'
import config from '../src/payload.config'

function netConns() {
  try {
    const out = execSync('netstat -ano -p TCP', { encoding: 'utf8' })
    return out.split('\n').filter((l) => /ESTABLISHED|SYN_SENT|CLOSE_WAIT/.test(l))
      .map((l) => l.trim())
  } catch { return [] }
}

async function main() {
  const pid = process.pid
  console.log('probe pid =', pid)
  const p = await getPayload({ config: await config })
  console.log('getPayload init OK')

  const hung = p.findGlobal({ slug: 'site-settings' as any })
    .then((r: any) => console.log('findGlobal RESOLVED, hasData=', !!r))
    .catch((e: any) => console.log('findGlobal REJECTED:', e.message))

  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 1000))
    const conns = netConns().filter((l) => l.includes(String(pid)))
    if (conns.length) {
      console.log(`[${i}s] pid=${pid} connections:`)
      conns.forEach((c) => console.log('   ', c))
    } else {
      console.log(`[${i}s] pid=${pid} no active TCP connections`)
    }
  }
  await hung
  process.exit(0)
}

main().catch((e) => { console.error('PROBE ERROR', e); process.exit(1) })
