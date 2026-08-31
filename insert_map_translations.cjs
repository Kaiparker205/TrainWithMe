/**
 * insert_map_translations.cjs
 * Seed script for Map page localization.
 * Run with: node insert_map_translations.cjs
 */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const translations = [
  // Categories
  { key: 'map.category.gym', en: 'Gym', ar: 'صالة ألعاب رياضية', fr: 'Salle de sport' },
  { key: 'map.category.park', en: 'Park', ar: 'منتزه', fr: 'Parc' },
  { key: 'map.category.court', en: 'Court', ar: 'ملعب', fr: 'Terrain' },
  { key: 'map.category.pool', en: 'Pool', ar: 'مسبح', fr: 'Piscine' },
  { key: 'map.category.track', en: 'Track', ar: 'مضمار', fr: 'Piste' },
  { key: 'map.category.studio', en: 'Studio', ar: 'استوديو', fr: 'Studio' },

  // Header & Dialog
  { key: 'map.title', en: 'Training Map', ar: 'خريطة التدريب', fr: 'Carte d\'entraînement' },
  { key: 'map.subtitle', en: 'Find gyms, parks, courts, and training partners near you', ar: 'ابحث عن الصالات، المنتزهات، الملاعب وشركاء التدريب بالقرب منك', fr: 'Trouvez des salles, parcs, terrains et partenaires d\'entraînement près de chez vous' },
  { key: 'map.addLocation', en: 'Add Location', ar: 'إضافة موقع', fr: 'Ajouter un lieu' },
  { key: 'map.addTrainingLocation', en: 'Add Training Location', ar: 'إضافة موقع تدريب', fr: 'Ajouter un lieu d\'entraînement' },
  { key: 'map.nameLabel', en: 'Name *', ar: 'الاسم *', fr: 'Nom *' },
  { key: 'map.namePlaceholder', en: 'e.g., Central Park Running Track', ar: 'مثال: مضمار سنترال بارك', fr: 'ex: Piste de course du Parc Central' },
  { key: 'map.categoryLabel', en: 'Category', ar: 'الفئة', fr: 'Catégorie' },
  { key: 'map.descriptionLabel', en: 'Description', ar: 'الوصف', fr: 'Description' },
  { key: 'map.descriptionPlaceholder', en: 'Describe the location...', ar: 'صف الموقع...', fr: 'Décrivez le lieu...' },
  { key: 'map.addressLabel', en: 'Address', ar: 'العنوان', fr: 'Adresse' },
  { key: 'map.addressPlaceholder', en: 'Full address', ar: 'العنوان بالكامل', fr: 'Adresse complète' },
  { key: 'map.latitudeLabel', en: 'Latitude *', ar: 'خط العرض *', fr: 'Latitude *' },
  { key: 'map.longitudeLabel', en: 'Longitude *', ar: 'خط الطول *', fr: 'Longitude *' },
  { key: 'map.useCurrentLocation', en: 'Use My Current Location', ar: 'استخدم موقعي الحالي', fr: 'Utiliser ma position actuelle' },

  // Tabs & Filters
  { key: 'map.tabLocations', en: 'Locations', ar: 'المواقع', fr: 'Lieux' },
  { key: 'map.tabCoaches', en: 'Coaches', ar: 'المدربون', fr: 'Entraîneurs' },
  { key: 'map.tabPartners', en: 'Partners', ar: 'الشركاء', fr: 'Partenaires' },
  { key: 'map.filterAll', en: 'All', ar: 'الكل', fr: 'Tous' },

  // Messages & Errors
  { key: 'map.loading', en: 'Loading...', ar: 'جاري التحميل...', fr: 'Chargement...' },
  { key: 'map.noLocations', en: 'No locations found. Be the first to add one!', ar: 'لم يتم العثور على مواقع. كن أول من يضيف واحداً!', fr: 'Aucun lieu trouvé. Soyez le premier à en ajouter un !' },
  { key: 'map.noCoachesInfo', en: 'No coaches with location info yet', ar: 'لا يوجد مدربون بمعلومات الموقع بعد', fr: 'Aucun entraîneur avec info de localisation pour l\'instant' },
  { key: 'map.partnerMatchingComingSoon', en: 'Training partner matching based on location coming soon!', ar: 'مطابقة شركاء التدريب بناءً على الموقع قريباً!', fr: 'Mise en relation de partenaires d\'entraînement par localisation bientôt disponible !' },
  { key: 'map.missingInfoTitle', en: 'Missing information', ar: 'معلومات ناقصة', fr: 'Informations manquantes' },
  { key: 'map.missingInfoDesc', en: 'Please fill in all required fields', ar: 'يرجى ملء جميع الحقول المطلوبة', fr: 'Veuillez remplir tous les champs obligatoires' },
  { key: 'map.locationAddedTitle', en: 'Location added!', ar: 'تم إضافة الموقع!', fr: 'Lieu ajouté !' },
  { key: 'map.locationAddedDesc', en: 'Thanks for contributing to the community', ar: 'شكراً لمساهمتك في المجتمع', fr: 'Merci de contribuer à la communauté' },
  { key: 'map.locationDetectedTitle', en: 'Location detected', ar: 'تم تحديد الموقع', fr: 'Position détectée' },
  { key: 'map.locationDetectedDesc', en: 'Your current location has been set', ar: 'تم تحديد موقعك الحالي', fr: 'Votre position actuelle a été définie' },
];

async function main() {
  console.log('--- Starting Map Localization Seed ---');
  for (const t of translations) {
    await prisma.traduction.upsert({
      where: { key: t.key },
      update: {
        descEng: t.en,
        descAr: t.ar,
        descFr: t.fr,
      },
      create: {
        key: t.key,
        descEng: t.en,
        descAr: t.ar,
        descFr: t.fr,
      },
    });
    console.log(`Upserted: ${t.key}`);
  }
  console.log('--- Map Localization Seed Completed ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
