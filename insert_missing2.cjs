const mysql = require('mysql2/promise');
const crypto = require('crypto');
require('dotenv').config();

const rows = [
  // Training page
  ['training.title',                 'My Training',                                       'Mon Entraînement',                                          'تدريبي'],
  ['training.subtitle',              'Log your workouts and daily nutrition.',             'Enregistrez vos séances et votre nutrition quotidienne.',   'سجّل تمارينك وتغذيتك اليومية.'],
  ['training.tabTraining',           'Training',                                          'Entraînement',                                              'التدريب'],
  ['training.tabFood',               'Food',                                              'Alimentation',                                              'الغذاء'],
  ['training.logWorkout',            'Log Workout',                                       'Enregistrer la Séance',                                     'تسجيل تمرين'],
  ['training.workoutName',           'Workout Name',                                      'Nom de la Séance',                                          'اسم التمرين'],
  ['training.workoutNamePlaceholder','e.g. Push Day',                                     'ex. Jour Push',                                             'مثال: يوم الدفع'],
  ['training.date',                  'Date',                                              'Date',                                                      'التاريخ'],
  ['training.exercises',             'Exercises',                                         'Exercices',                                                 'التمارين'],
  ['training.exerciseName',          'Exercise name',                                     'Nom de l\'exercice',                                        'اسم التمرين'],
  ['training.sets',                  'Sets',                                              'Séries',                                                    'مجموعات'],
  ['training.reps',                  'Reps',                                              'Répétitions',                                               'تكرارات'],
  ['training.duration',              'Duration (s)',                                      'Durée (s)',                                                  'المدة (ث)'],
  ['training.rest',                  'Rest (s)',                                          'Repos (s)',                                                  'الراحة (ث)'],
  ['training.addExercise',           'Add Exercise',                                      'Ajouter un Exercice',                                       'إضافة تمرين'],
  ['training.notesOptional',         'Notes (optional)',                                  'Notes (facultatif)',                                         'ملاحظات (اختياري)'],
  ['training.howDidItGo',            'How did it go?',                                    'Comment ça s\'est passé ?',                                  'كيف سارت الأمور؟'],
  ['training.workoutHistory',        'Workout History',                                   'Historique des Séances',                                    'سجل التمارين'],
  ['training.noWorkouts',            'No workouts logged yet',                            'Aucune séance enregistrée',                                 'لا توجد تمارين مسجلة بعد'],
  ['training.noWorkoutsHint',        'Log your first session above!',                     'Enregistrez votre première séance ci-dessus !',             'سجّل أول جلسة لك أعلاه!'],
  ['training.logMeal',               'Log Meal',                                          'Enregistrer un Repas',                                      'تسجيل وجبة'],
  ['training.mealFood',              'Meal / Food',                                       'Repas / Aliment',                                           'وجبة / طعام'],
  ['training.mealFoodPlaceholder',   'e.g. Grilled Chicken',                              'ex. Poulet Grillé',                                         'مثال: دجاج مشوي'],
  ['training.mealTime',              'Meal Time',                                         'Heure du Repas',                                            'وقت الوجبة'],
  ['training.breakfast',             'Breakfast',                                         'Petit-déjeuner',                                            'فطور'],
  ['training.lunch',                 'Lunch',                                             'Déjeuner',                                                  'غداء'],
  ['training.dinner',                'Dinner',                                            'Dîner',                                                     'عشاء'],
  ['training.snack',                 'Snack',                                             'Collation',                                                 'وجبة خفيفة'],
  ['training.calories',              'Calories',                                          'Calories',                                                  'سعرات حرارية'],
  ['training.protein',               'Protein (g)',                                       'Protéines (g)',                                             'بروتين (غ)'],
  ['training.carbs',                 'Carbs (g)',                                         'Glucides (g)',                                              'كربوهيدرات (غ)'],
  ['training.fats',                  'Fats (g)',                                          'Lipides (g)',                                               'دهون (غ)'],
  ['training.ingredientsPlaceholder','Ingredients, portions...',                          'Ingrédients, portions...',                                  'المكونات، الحصص...'],
  ['training.foodHistory',           'Food History',                                      'Historique Alimentaire',                                    'سجل الغذاء'],
  ['training.noMeals',               'No meals logged yet',                               'Aucun repas enregistré',                                    'لا توجد وجبات مسجلة بعد'],
  ['training.noMealsHint',           'Start tracking your nutrition above!',              'Commencez à suivre votre nutrition ci-dessus !',            'ابدأ تتبع تغذيتك أعلاه!'],
  ['training.workoutLogged',         'Workout logged!',                                   'Séance enregistrée !',                                      'تم تسجيل التمرين!'],
  ['training.mealLogged',            'Meal logged!',                                      'Repas enregistré !',                                        'تم تسجيل الوجبة!'],
  ['training.setsLabel',             'sets',                                              'séries',                                                    'مجموعات'],
  ['training.repsLabel',             'reps',                                              'rép.',                                                      'تكرارات'],
  ['training.restLabel',             'Rest',                                              'Repos',                                                     'راحة'],
  ['training.proteinLabel',          'protein',                                           'protéines',                                                 'بروتين'],
  ['training.carbsLabel',            'carbs',                                             'glucides',                                                  'كربوهيدرات'],
  ['training.fatsLabel',             'fats',                                              'lipides',                                                   'دهون'],
  // User profile page
  ['profile.unknown',                'Unknown',                                           'Inconnu',                                                   'غير معروف'],
  ['profile.coach',                  'Coach',                                             'Coach',                                                     'مدرب'],
  ['profile.posts',                  'Posts',                                             'Publications',                                              'المنشورات'],
  ['profile.followers',              'Followers',                                         'Abonnés',                                                   'المتابعون'],
  ['profile.followingCount',         'Following',                                         'Abonnements',                                               'المتابَعون'],
  ['profile.notFound',               'User not found.',                                   'Utilisateur introuvable.',                                  'المستخدم غير موجود.'],
  ['profile.noPostsYet',             'No posts yet.',                                     'Aucune publication.',                                       'لا توجد منشورات بعد.'],
  ['profile.postsHeader',            'Posts ({{count}})',                                 'Publications ({{count}})',                                  'المنشورات ({{count}})'],
  ['profile.followBtn',              'Follow',                                            'Suivre',                                                    'متابعة'],
  ['profile.followingBtn',           'Following',                                         'Abonné',                                                    'تتابع'],
  ['profile.chatBtn',                'Chat',                                              'Chat',                                                      'دردشة'],
  ['profile.acceptPartnerBtn',       'Accept Partner',                                    'Accepter le Partenariat',                                   'قبول الشراكة'],
  ['profile.pendingBtn',             'Pending...',                                        'En attente...',                                             'قيد الانتظار...'],
  ['profile.addPartnerBtn',          'Add Partner',                                       'Ajouter comme Partenaire',                                  'إضافة شريك'],
  ['profile.partnerRequestSent',     'Partner request sent!',                             'Demande de partenariat envoyée !',                          'تم إرسال طلب الشراكة!'],
  ['profile.partnerRequestFailed',   'Failed to send partner request',                    'Échec de l\'envoi de la demande',                           'فشل إرسال طلب الشراكة'],
  ['profile.partnerRequestAccepted', 'Partner request accepted!',                         'Demande de partenariat acceptée !',                         'تم قبول طلب الشراكة!'],
  // Partners page toasts
  ['partners.requestSent',           'Partner request sent!',                             'Demande de partenariat envoyée !',                          'تم إرسال طلب الشراكة!'],
  ['partners.requestFailed',         'Failed to send request',                            'Échec de l\'envoi de la demande',                           'فشل إرسال الطلب'],
  ['partners.done',                  'Done!',                                             'Terminé !',                                                 'تم!'],
  ['partners.removed',               'Partner removed',                                   'Partenaire supprimé',                                       'تم إزالة الشريك'],
  ['partners.added',                 'Added',                                             'Ajouté',                                                    'تمت الإضافة'],
  ['partners.add',                   'Add',                                               'Ajouter',                                                   'إضافة'],
  ['partners.partner',               'Partner',                                           'Partenaire',                                                'شريك'],
  // Post components
  ['post.uploadFailed',              'Upload failed',                                     'Échec du téléchargement',                                   'فشل الرفع'],
  ['post.created',                   'Post created!',                                     'Publication créée !',                                       'تم نشر المنشور!'],
  ['post.xpEarned',                  '+10 XP earned',                                    '+10 XP gagnés',                                             '+10 XP مكتسبة'],
  ['post.placeholder',               'Share your training update, achievements, or ask the community...', 'Partagez vos progrès, succès ou posez une question...', 'شارك تحديثاتك، إنجازاتك، أو اطرح سؤالاً...'],
  ['post.photo',                     'Photo',                                             'Photo',                                                     'صورة'],
  ['post.video',                     'Video',                                             'Vidéo',                                                     'فيديو'],
  ['post.submit',                    'Post',                                              'Publier',                                                   'نشر'],
  ['post.following',                 'Following',                                         'Abonné',                                                    'تتابع'],
  ['post.follow',                    'Follow',                                            'Suivre',                                                    'متابعة'],
  ['post.anonymous',                 'Anonymous',                                         'Anonyme',                                                   'مجهول'],
  ['post.commentPlaceholder',        'Write a comment...',                                'Écrire un commentaire...',                                  'اكتب تعليقاً...'],
  // Progress page
  ['progress.noDataYet',             'No data yet — log your first entry below.',         'Aucune donnée — enregistrez votre première entrée.',        'لا توجد بيانات — سجّل أول إدخال أدناه.'],
  ['progress.needMoreEntries',       'Log at least 2 entries to see the chart.',          'Enregistrez au moins 2 entrées pour voir le graphique.',    'سجّل إدخالين على الأقل لرؤية المخطط.'],
];

mysql.createConnection(process.env.DATABASE_URL).then(async conn => {
  const now = new Date().toISOString().slice(0,23).replace('T',' ');
  let ok = 0, skip = 0;
  for (const [key, eng, fr, ar] of rows) {
    try {
      await conn.execute(
        'INSERT INTO traduction (id, `key`, descEng, descFr, descAr, updatedAt) VALUES (?, ?, ?, ?, ?, ?)',
        [crypto.randomUUID(), key, eng, fr, ar, now]
      );
      ok++;
      console.log('✓', key);
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') { skip++; console.log('skip:', key); }
      else console.error('ERR', key, e.message);
    }
  }
  console.log('\nInserted:', ok, ' Skipped:', skip);
  await conn.end();
}).catch(e => console.error(e.message));
