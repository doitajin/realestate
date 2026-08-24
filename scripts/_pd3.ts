import 'dotenv/config'
const BASE = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
async function login(e:string,p:string){const r=await fetch(`${BASE}/api/users/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:e,password:p})});const m=(r.headers.get('set-cookie')||'').match(/payload-token=([^;]+)/);return m?m[1]:null}
async function main(){
  for(let i=0;i<25;i++){const c=await fetch(`${BASE}/`,{redirect:'manual'}).then(r=>r.status).catch(()=>0);if(c)break;await new Promise(r=>setTimeout(r,2000))}
  const tok=await login('ajin@bitzburg.com','Admin@12345')
  // 1) REST list (cookie)
  const list=await fetch(`${BASE}/api/notification-templates?limit=5`,{headers:{Cookie:`payload-token=${tok}`}})
  console.log('GET /api/notification-templates (cookie) ->', list.status, '(expect 200)')
  // 2) create template
  const create=await fetch(`${BASE}/api/notification-templates`,{method:'POST',headers:{'Content-Type':'application/json',Cookie:`payload-token=${tok}`},body:JSON.stringify({key:'enquiry_received_demo',name:'Enquiry Received (Demo)',category:'enquiry',channel:'both',enabled:true,subject:'New enquiry from {{customerName}}',body:'Hi {{customerName}}, enquiry re {{propertyTitle}}.',variables:[{token:'customerName'},{token:'propertyTitle'}],sampleData:{customerName:'Ajin',propertyTitle:'Marina Heights'}})})
  console.log('POST /api/notification-templates ->', create.status, '(expect 201)')
  const created=await create.json().catch(()=>({}))
  const cid=created?.id||created?.doc?.id
  console.log('  id:', cid ?? JSON.stringify(created?.errors||'').slice(0,150))
  // 3) dashboard page renders + now lists the template
  const page=await fetch(`${BASE}/dashboard/admin/notification-templates`,{headers:{Cookie:`payload-token=${tok}`},redirect:'manual'})
  console.log('/dashboard/admin/notification-templates ->', page.status, '(expect 200)')
  // 4) cleanup
  if(cid){const del=await fetch(`${BASE}/api/notification-templates/${cid}`,{method:'DELETE',headers:{Cookie:`payload-token=${tok}`}});console.log('  cleanup DELETE ->', del.status)}
  // 5) admin page (export bars) + reports (export bar) render
  const admin=await fetch(`${BASE}/dashboard/admin`,{headers:{Cookie:`payload-token=${tok}`},redirect:'manual'})
  const rep=await fetch(`${BASE}/dashboard/admin/reports`,{headers:{Cookie:`payload-token=${tok}`},redirect:'manual'})
  console.log('/dashboard/admin ->', admin.status, '| /dashboard/admin/reports ->', rep.status, '(expect 200/200)')
  // 6) unauth
  const un=await fetch(`${BASE}/dashboard/admin/notification-templates`,{redirect:'manual'})
  console.log('unauth ->', un.status, un.headers.get('location')||'','(expect 307->/login)')
}
main().catch(e=>{console.error(e);process.exit(1)})
