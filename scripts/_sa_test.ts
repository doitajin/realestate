import 'dotenv/config'
const BASE = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

async function login(e: string, p: string) {
  const r = await fetch(`${BASE}/api/users/login`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({email:e,password:p}) })
  const m = (r.headers.get('set-cookie')||'').match(/payload-token=([^;]+)/); return m? m[1]: null
}

async function main(){
  const sa = await login('ajin@bitzburg.com','Admin@12345')
  if(!sa){ console.log('SA LOGIN FAILED'); return }

  // Get the admin page and find a suspendable (non-SA) user id
  const users = await fetch(`${BASE}/api/users?limit=10&where[role][equals]=customer`, { headers:{Cookie:`payload-token=${sa}`} }).then(r=>r.json())
  const target = users.docs?.find((u:any)=>u.status==='active') || users.docs?.[0]
  if(!target){ console.log('no target user'); return }
  console.log('target user id', target.id, 'status', target.status)
  const next: 'active'|'suspended' = target.status==='active' ? 'suspended' : 'active'

  // Extract the server action ID from the rendered admin page HTML.
  const page = await fetch(`${BASE}/dashboard/admin`, { headers:{Cookie:`payload-token=${sa}`}, redirect:'manual' })
  const html = await page.text()
  // Server action IDs appear as hidden inputs or in the form action; Next embeds
  // them. We look for the action referenced by the toggle button's form.
  const ids = [...html.matchAll(/["']([0-9a-f]{40})["']/g)].map(m=>m[1])
  const actionId = ids[0]
  console.log('found action id?', actionId ? 'yes' : 'no', actionId?.slice(0,8))

  if(!actionId){
    console.log('could not extract action id (Next may inline differently); skipping direct invocation')
    return
  }

  // Invoke the server action: POST to the page route with Next-Action header.
  const body = JSON.stringify([[Number(target.id), next]])
  const res = await fetch(`${BASE}/dashboard/admin`, {
    method:'POST',
    headers: {
      'Content-Type':'text/plain;charset=UTF-8',
      'Next-Action': actionId,
      'Cookie': `payload-token=${sa}`,
    },
    body,
    redirect:'manual',
  })
  const txt = await res.text().catch(()=> '')
  console.log(`server action POST -> HTTP ${res.status}`)
  console.log('response snippet:', txt.slice(0,120))

  // confirm status changed
  const after = await fetch(`${BASE}/api/users/${target.id}`, { headers:{Cookie:`payload-token=${sa}`} }).then(r=>r.json())
  console.log(`user ${target.id} status now: ${after.status} (expected ${next})`)
}
main().catch(e=>{console.error(e);process.exit(1)})
