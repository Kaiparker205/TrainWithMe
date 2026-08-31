const fs = require('fs');

const content = fs.readFileSync('src/actions/translations.ts', 'utf8');
const match = content.match(/const initialTranslations = (\[[\s\S]*?\]);/);

if (match) {
  const translationsArray = match[1];
  const fileContent = `export const initialTranslations = ${translationsArray};\n`;
  if (!fs.existsSync('src/constants')) {
    fs.mkdirSync('src/constants', { recursive: true });
  }
  fs.writeFileSync('src/constants/translations.ts', fileContent);
  console.log("Successfully extracted initialTranslations to src/constants/translations.ts");

  // Create prisma/seedConfig.ts
  const seedConfigContent = `export const seedConfig = {
  seedTranslations: true,
  seedSports: true,
  seedAdmin: true,
};
`;
  fs.writeFileSync('prisma/seedConfig.ts', seedConfigContent);
  console.log("Successfully created prisma/seedConfig.ts");
} else {
  console.error("Could not find initialTranslations in src/actions/translations.ts");
}
