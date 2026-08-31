const fs = require('fs');

const missingKeys = JSON.parse(fs.readFileSync('.\\missing_keys.json', 'utf8'));

// Helper to convert camelCase to Title Case
function toTitleCase(str) {
  const result = str.replace(/([A-Z])/g, " $1");
  return result.charAt(0).toUpperCase() + result.slice(1);
}

// Generate the array
const newTranslations = [];
missingKeys.forEach(key => {
  // Extract the last part after the dot
  const parts = key.split('.');
  const lastPart = parts[parts.length - 1];
  
  const english = toTitleCase(lastPart);
  
  newTranslations.push({
    key: key,
    descEng: english,
    descFr: english + " (FR)", // Simple fallback, or we can use an API if we had one
    descAr: english + " (AR)"
  });
});

const targetPath = ".\\src\\actions\\translations.ts";
let content = fs.readFileSync(targetPath, "utf-8");

const regexContent = /const initialTranslations = \[([\s\S]*?)\];/m;

// Extract existing keys to avoid duplicates
const existingTranslations = [];
const existingMatch = content.match(regexContent);
if (existingMatch) {
  const existingBlock = existingMatch[1];
  const regexItem = /key:\s*['"]([^'"]+)['"]/g;
  let match;
  while ((match = regexItem.exec(existingBlock)) !== null) {
    existingTranslations.push(match[1]);
  }
}

let newArrayStr = "const initialTranslations = [\n";
// Insert existing back in
if (existingMatch) {
  newArrayStr += existingMatch[1].trim() + ",\n";
}

newTranslations.forEach(t => {
  if (!existingTranslations.includes(t.key)) {
    newArrayStr += `  { key: "${t.key}", descEng: "${t.descEng}", descFr: "${t.descFr}", descAr: "${t.descAr}" },\n`;
  }
});
newArrayStr += "];";

const newContent = content.replace(regexContent, newArrayStr);
fs.writeFileSync(targetPath, newContent);

console.log(`Added missing translations to translations.ts`);
