const fs = require('fs');

const generated = JSON.parse(fs.readFileSync('generated_translations.json', 'utf8'));
const translationsPath = 'src/constants/translations.ts';
let content = fs.readFileSync(translationsPath, 'utf8');

// Find the last ];
const lastIndex = content.lastIndexOf('];');
if (lastIndex === -1) {
    console.error("Could not find end of array in translations.ts");
    process.exit(1);
}

let newEntries = "";
for (const item of generated) {
    newEntries += `  { key: "${item.key}", descEng: "${item.descEng.replace(/"/g, '\\"')}", descFr: "${item.descFr.replace(/"/g, '\\"')}", descAr: "${item.descAr.replace(/"/g, '\\"')}" },\n`;
}

const newContent = content.substring(0, lastIndex) + newEntries + '];\n';
fs.writeFileSync(translationsPath, newContent, 'utf8');
console.log("Successfully appended new translations to src/constants/translations.ts");
