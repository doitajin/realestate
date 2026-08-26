const BASE='http://127.0.0.1:3000'
const login = async (email,pw)=>{const r=await fetch(`${BASE}/api/users/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:pw})});return (await r.json()).token}
const TOKEN = await login('admin@realestate.om','Admin@12345')
// me endpoint to see current role
const me = await (await fetch(`${BASE}/api/users/me`,{headers:{Authorization:`Bearer ${TOKEN}`}})).json()
console.log('logged-in role:', me?.user?.role, '| email:', me?.user?.email)
// list roles present
const users = await (await fetch(`${BASE}/api/users?depth=0&limit=50&locale=en`,{headers:{Authorization:`Bearer ${TOKEN}`}})).json()
const byRole={}
for(const u of users.docs) byRole[u.role]=(byRole[u.role]||0)+1
console.log('users by role:', JSON.stringify(byRole))
