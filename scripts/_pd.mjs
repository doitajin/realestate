const BASE = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
async function login(e,p){const r=await fetch(`${BASE}/api/users/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:e,password:p})});const m=(r.headers.get('set-cookie')||'').match(/payload-token=([^;]+)/);return m?m[1]:null}
const main = async () => {
  const tok = await login('ajin@bitzburg.com','Admin@12345')
  console.log('login token?', !!tok)
  const list = await fetch(`${BASE}/api/notification-templates?limit=5`,{headers:{Cookie:`payload-token=${tok}`}})
  console.log('GET list ->', list.status)
  const create = await fetch(`${BASE}/api/notification-templates`,{method:'POST',headers:{'Content-Type':'application/json',Cookie:`payload-token=${tok}`},body:JSON.stringify({key:'enquiry_received_demo',name:'Enquiry Received (Demo)',category:'enquiry',channel:'both',enabled:true,subject:'Sub {{customerName}}',body:'Body {{propertyTitle}}',variables:[{token:'customerName'},{token:'propertyTitle'}],sampleData:{customerName:'Ajin',propertyTitle:'Marina Heights'}})})
  console.log('POST ->', create.status)
  const created = await create.json().catch(()=>({}))
  const cid = created?.id || created?.doc?.id
  console.log('id:', cid ?? JSON.stringify(created?.errors||'').slice(0,200))
  const page = await fetch(`${BASE}/dashboard/admin/notification-templates`,{headers:{Cookie:`payload-token=${tok}`},redirect:'manual'})
  console.log('page ->', page.status)
  if(cid){const del=await fetch(`${BASE}/api/notification-templates/${cid}`,{method:'DELETE',headers:{Cookie:`payload-token=${tok}`}});console.log('cleanup ->', del.status)}
  const admin = await fetch(`${BASE}/dashboard/admin`,{headers:{Cookie:`payload-token=${tok}`},redirect:'manual'})
  const rep = await fetch(`${BASE}/dashboard/admin/reports`,{headers:{Cookie:`payload-token=${tok}`},redirect:'manual'})
  console.log('/dashboard/admin ->', admin.status, '| /dashboard/admin/reports ->', rep.status)
  const un = await fetch(`${BASE}/dashboard/admin/notification-templates`,{redirect:'manual'})
  console.log('unauth ->', un.status, un.headers.get('location')||'')
}
main().catch(e=>{console.error('ERR',e.message);process.exit(1)})
