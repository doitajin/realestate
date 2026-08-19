import 'dotenv/config'
const BASE = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
async function login(e:string,p:string){const r=await fetch(`${BASE}/api/users/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:e,password:p})});const m=(r.headers.get('set-cookie')||'').match(/payload-token=([^;]+)/);return m?m[1]:null}
async function main(){
  const tok=await login('ajin@bitzburg.com','Admin@12345')
  for(let i=0;i<6;i++){
    const r=await fetch(`${BASE}/api/users?limit=1`,{headers:{Cookie:`payload-token=${tok}`}}).catch(()=>({status:0}))
    console.log(`warm #${i+1} /api/users -> ${r.status}`)
    await new Promise(res=>setTimeout(res,8000))
  }
  const admin=await fetch(`${BASE}/dashboard/admin`,{headers:{Cookie:`payload-token=${tok}`},redirect:'manual'})
  console.log('FINAL /dashboard/admin ->', admin.status, admin.headers.get('location')||'(ok)')
}
main().catch(e=>{console.error(e);process.exit(1)})
