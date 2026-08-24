import 'dotenv/config'
const BASE = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
const log = (...a:any[])=>{ console.log(...a); }
async function login(e:string,p:string){const r=await fetch(`${BASE}/api/users/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:e,password:p})});const m=(r.headers.get('set-cookie')||'').match(/payload-token=([^;]+)/);return m?m[1]:null}
async function main(){
  const tok=await login('ajin@bitzburg.com','Admin@12345')
  log('logged in, token?', !!tok)
  const list=await fetch(`${BASE}/api/notification-templates?limit=5`,{headers:{Cookie:`payload-token=${tok}`}})
  log('GET list ->', list.status)
  const create=await fetch(`${BASE}/api/notification-templates`,{method:'POST',headers:{'Content-Type':'application/json',Cookie:`payload-token=${tok}`},body:JSON.stringify({key:'enquiry_received_demo',name:'Enquiry Received (Demo)',category:'enquiry',channel:'both',enabled:true,subject:'Sub {{customerName}}',body:'Body {{propertyTitle}}',variables:[{token:'customerName'},{token:'propertyTitle'}],sampleData:{customerName:'Ajin',propertyTitle:'Marina Heights'}})})
  log('POST ->', create.status)
  const created=await create.json().catch(()=>({}))
  const cid:any=created?.id||created?.doc?.id
  log('id:', cid ?? JSON.stringify(created?.errors||'').slice(0,200))
  const page=await fetch(`${BASE}/dashboard/admin/notification-templates`,{headers:{Cookie:`payload-token=${tok}`},redirect:'manual'})
  log('page ->', page.status)
  if(cid){const del=await fetch(`${BASE}/api/notification-templates/${cid}`,{method:'DELETE',headers:{Cookie:`payload-token=${tok}`}});log('cleanup ->', del.status)}
}
main().catch(e=>{console.error('ERR',e?.message);process.exit(1)})
