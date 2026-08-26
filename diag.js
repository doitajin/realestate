const fs = require('fs');
const path = require('path');
// Just check the generateFileData logic for a PDF filename
// We can't fully run it without Payload context, but we can check the code paths

// Read the relevant lines from generateFileData
const gp = 'node_modules/payload/dist/uploads/generateFileData.js';
const c = fs.readFileSync(gp, 'utf8');

// Extract the filename generation section
const lines = c.split('\n');
for (let i = 185; i <= 205; i++) {
  console.log(`${i}: ${lines[i-1]}`);
}

// Also check getSafeFilename
const gsf = 'node_modules/payload/dist/uploads/getSafeFilename.js';
const c2 = fs.readFileSync(gsf, 'utf8');
const lines2 = c2.split('\n');
for (let i = 46; i <= 58; i++) {
  console.log(`${i}: ${lines2[i-1]}`);
}