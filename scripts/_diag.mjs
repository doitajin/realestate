const BASE='http://127.0.0.1:3000'
const login = async (email,pw)=>{const r=await fetch(`${BASE}/api/users/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:pw})});return (await r.json()).token}
const TOKEN = await login('admin@realestate.om','Admin@12345')

// Grab a property + a pdf media id
const props = await (await fetch(`${BASE}/api/properties?depth=0&limit=3&locale=en`,{headers:{Authorization:`Bearer ${TOKEN}`}})).json()
const p = props.docs[0]
const media = await (await fetch(`${BASE}/api/media?depth=0&limit=5&where[mimeType][equals]=application/pdf`,{headers:{Authorization:`Bearer ${TOKEN}`}})).json()
const fileId = media.docs[0]?.id

console.log('property:', p.slug, '| existing docs:', JSON.stringify(p.propertyDocuments))

// Save a doc as PUBLIC (mimic admin save), using depth=0 PATCH to property
const upd = await fetch(`${BASE}/api/properties/${p.id}?locale=en`,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:`Bearer ${TOKEN}`},body:JSON.stringify({propertyDocuments:[{documentType:1,accessLevel:'public',file:fileId,required:false}]})})
console.log('PATCH status:', upd.status)

// Now fetch the property at depth=2 exactly like the frontend page does
const full = await (await fetch(`${BASE}/api/properties?depth=2&where[slug][equals]=${p.slug}&limit=1&locale=en`,{headers:{Authorization:`Bearer ${TOKEN}`}})).json()
const pd = full.docs[0]?.propertyDocuments
console.log('=== propertyDocuments as frontend sees (depth 2) ===')
console.log(JSON.stringify(pd, null, 1))
