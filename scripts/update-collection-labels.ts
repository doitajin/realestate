import * as fs from 'fs';
import * as path from 'path';

const collectionsDir = path.join('src', 'collections');
const files = fs.readdirSync(collectionsDir);

for (const file of files) {
  if (file === 'Users.ts') continue;
  const filePath = path.join(collectionsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Replace labels: labels['slug'].labels, with object
  const regex = /labels:\s*labels\['(.*)'\]\.labels,/g;
  content = content.replace(regex, 'labels: { singular: { en: labels["$1"].labels.singular.en, ar: labels["$1"].labels.singular.ar }, plural: { en: labels["$1"].labels.plural.en, ar: labels["$1"].labels.plural.ar } },');

  fs.writeFileSync(filePath, content);
  console.log(`Updated ${file}`);
}
