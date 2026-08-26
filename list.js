const fs = require('fs');
const p = fs.readdirSync('node_modules/payload/dist');
p.forEach(f => console.log(f));