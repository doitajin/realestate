const fs = require('fs');
const path = require('path');
const p = path.join('node_modules/payload/dist');
const uploads = path.join(p, 'uploads');
let count = 0;
function search(dir) {
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const f of entries) {
      const fp = path.join(dir, f.name);
      if (f.isDirectory()) search(fp);
      else if (fp.endsWith('.js')) {
        try {
          const c = fs.readFileSync(fp, 'utf8');
          if (c.includes('filename') && c.includes('invalid')) {
            console.log(fp);
          }
        } catch (e) {}
        count++;
        if (count > 80) return;
      }
    }
  } catch (e) {}
}
search(uploads);