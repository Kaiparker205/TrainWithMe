const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        let dirPath = path.join(dir, f);
        let isDirectory = fs.statSync(dirPath).isDirectory();
        isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
    });
}

const keysInCode = new Set();
const srcDir = path.join(process.cwd(), 'src');

walkDir(srcDir, (filePath) => {
    if (filePath.endsWith('.ts') || filePath.endsWith('.tsx') || filePath.endsWith('.js') || filePath.endsWith('.jsx')) {
        const content = fs.readFileSync(filePath, 'utf8');
        const matches = content.matchAll(/\bt\(['"]([^'"]+)['"]\)/g);
        for (const match of matches) {
            keysInCode.add(match[1]);
        }
    }
});

console.log(`Found ${keysInCode.size} unique keys in code.`);

const translationsPath = path.join(process.cwd(), 'src', 'constants', 'translations.ts');
const translationsContent = fs.readFileSync(translationsPath, 'utf8');

// Simple regex to find keys in initialTranslations. This might be brittle if keys have special characters, 
// but for standard keys it should work.
const keysInTranslations = new Set();
const translationMatches = translationsContent.matchAll(/key:\s*['"]([^'"]+)['"]/g);
for (const match of translationMatches) {
    keysInTranslations.add(match[1]);
}

console.log(`Found ${keysInTranslations.size} keys in src/constants/translations.ts.`);

const missingKeys = [];
for (const key of keysInCode) {
    if (!keysInTranslations.has(key)) {
        missingKeys.push(key);
    }
}

console.log(`Found ${missingKeys.size} missing keys.`);
fs.writeFileSync('missing_keys_found.json', JSON.stringify(missingKeys, null, 2));
console.log('Missing keys written to missing_keys_found.json');
