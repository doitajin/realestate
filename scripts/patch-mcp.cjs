const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../node_modules/@payloadcms/plugin-mcp/dist/utils/schemaConversion/convertCollectionSchemaToZod.js');
if (fs.existsSync(filePath)) {
  let content = fs.readFileSync(filePath, 'utf8');
  content = content.replace("import * as ts from 'typescript';", "import ts from '../../../../../typescript/lib/typescript.js';");
  content = content.replace("import * as ts from \"typescript\";", "import ts from '../../../../../typescript/lib/typescript.js';");
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Successfully patched convertCollectionSchemaToZod.js with relative path');
} else {
  console.log('File not found:', filePath);
}
