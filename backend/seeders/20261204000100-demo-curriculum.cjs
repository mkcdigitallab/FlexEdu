'use strict'

const { randomUUID } = require('node:crypto')
const bcrypt = require('bcryptjs')

const curriculum = [
  {
    title: 'Introduction à JavaScript moderne', slug: 'javascript-moderne-flexedu', category: 'Dev', level: 'beginner',
    description: 'Construisez des bases solides en JavaScript, du premier script à une petite application asynchrone.',
    modules: [
      ['Premiers pas', ['Qu’est-ce que JavaScript ?', 'Installer son environnement', 'Variables et types', 'Opérateurs et expressions']],
      ['Contrôler le flux', ['Conditions', 'Boucles', 'Fonctions', 'Portée et closures']],
      ['Données et DOM', ['Tableaux et objets', 'Méthodes de tableaux : map, filter et reduce', 'Manipuler le DOM', 'Gérer les événements']],
      ['Asynchrone et projet', ['Callbacks et promesses', 'async/await et fetch', 'Gérer les erreurs', 'Mini-projet : application météo']],
    ],
  },
  {
    title: 'HTML et CSS : créer un site responsive', slug: 'html-css-site-responsive-flexedu', category: 'Dev', level: 'beginner',
    description: 'Apprenez à structurer des pages accessibles et à créer des interfaces adaptées aux mobiles.',
    modules: [
      ['Structure HTML', ['Anatomie d’une page', 'Texte, liens et images', 'Listes et tableaux', 'Formulaires accessibles']],
      ['Styliser avec CSS', ['Sélecteurs et cascade', 'Modèle de boîte', 'Couleurs et typographie', 'Pseudo-classes et transitions']],
      ['Mise en page', ['Flexbox', 'CSS Grid', 'Positionnement', 'Unités relatives']],
      ['Responsive et mise en ligne', ['Media queries', 'Approche mobile-first', 'Images adaptatives', 'Publier son site']],
    ],
  },
  {
    title: 'Analyse de données avec Python', slug: 'analyse-donnees-python-flexedu', category: 'Data', level: 'intermediate',
    description: 'Explorez, nettoyez et présentez des jeux de données avec Python et ses bibliothèques.',
    modules: [
      ['Bases de Python', ['Installer Python et Jupyter', 'Types et structures', 'Fonctions et modules', 'Lire et écrire des fichiers']],
      ['Pandas', ['Séries et DataFrames', 'Sélection et filtrage', 'Nettoyage des données', 'Regroupements et agrégations']],
      ['Visualisation', ['Principes de la dataviz', 'Matplotlib', 'Graphiques avec Seaborn', 'Raconter une histoire avec les données']],
      ['Projet d’analyse', ['Choisir et comprendre un jeu de données', 'Exploration', 'Conclusions et recommandations', 'Présenter ses résultats']],
    ],
  },
  {
    title: 'Excel pour la gestion et la productivité', slug: 'excel-gestion-productivite-flexedu', category: 'other', level: 'beginner',
    description: 'Organisez des données, automatisez des calculs et créez un tableau de bord utile.',
    modules: [
      ['Prise en main', ['Interface et classeurs', 'Saisie et mise en forme', 'Références relatives et absolues', 'Tri et filtres']],
      ['Formules essentielles', ['SOMME, MOYENNE et NB', 'SI et conditions imbriquées', 'RECHERCHEX', 'Dates et textes']],
      ['Analyse', ['Tableaux croisés dynamiques', 'Graphiques', 'Mise en forme conditionnelle', 'Validation de données']],
      ['Automatiser', ['Tableaux structurés', 'Power Query : introduction', 'Modèles réutilisables', 'Tableau de bord final']],
    ],
  },
  {
    title: 'Lancer et gérer son activité en ligne', slug: 'gerer-activite-en-ligne-flexedu', category: 'other', level: 'beginner',
    description: 'Transformez une idée en activité structurée, trouvez vos clients et suivez vos résultats.',
    modules: [
      ['De l’idée au projet', ['Trouver et valider une idée', 'Étude du marché', 'Proposition de valeur', 'Business Model Canvas']],
      ['Marketing digital', ['Définir sa cible', 'Réseaux sociaux', 'Contenu et e-mailing', 'Mesurer ses résultats']],
      ['Vendre et encaisser', ['Fixer ses prix', 'Paiements mobiles et en ligne', 'Relation client', 'Logistique de base']],
      ['Gérer et croître', ['Suivi financier simple', 'Cadre juridique et formalités', 'Équipe et organisation', 'Plan d’action à 90 jours']],
    ],
  },
]

function slugify(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function lessonContent(courseTitle, moduleTitle, lessonTitle, index) {
  return [
    '# ' + lessonTitle,
    '',
    '## Objectif pédagogique',
    'À la fin de cette leçon, vous saurez expliquer « ' + lessonTitle + ' » et l’utiliser dans une situation concrète liée à « ' + courseTitle + ' ».',
    '',
    '## Introduction',
    'Cette notion s’inscrit dans le module « ' + moduleTitle + ' ». Commencez par identifier le problème qu’elle permet de résoudre, puis reliez-la à ce que vous avez déjà appris.',
    '',
    '## Explication',
    'Procédez étape par étape : observez un exemple simple, repérez les éléments importants, puis modifiez une seule chose à la fois. Notez le résultat obtenu et expliquez pourquoi il change.',
    '',
    '### Exemple guidé',
    '1. Décrivez une situation réelle dans laquelle cette notion est utile.',
    '2. Réalisez une première version volontairement simple.',
    '3. Testez un autre cas et comparez les résultats.',
    '',
    '## À retenir',
    '- Comprendre le besoin avant de choisir une méthode.',
    '- Vérifier le résultat avec un exemple concret.',
    '- Garder une trace des erreurs et de leur correction.',
    '',
    '## Exercice pratique',
    'Créez un petit exemple personnel autour de « ' + lessonTitle + ' ». Expliquez les étapes, testez au moins deux cas et rédigez en quelques lignes ce que vous avez compris.',
  ].join('\n')
}

function questionSet(moduleTitle) {
  return [
    { type: 'single', prompt: 'Quel est le premier réflexe utile pour aborder « ' + moduleTitle + ' » ?', options: [['Comprendre le besoin et le contexte', true], ['Copier une solution sans la lire', false], ['Ignorer les résultats', false], ['Éviter les tests', false]], explanation: 'Il faut d’abord comprendre le problème et le contexte.' },
    { type: 'multiple', prompt: 'Quelles pratiques aident à progresser dans « ' + moduleTitle + ' » ?', options: [['Pratiquer sur un exemple concret', true], ['Vérifier plusieurs cas', true], ['Ne jamais relire son travail', false], ['Masquer les erreurs', false]], explanation: 'La pratique et la vérification consolident la compréhension.' },
    { type: 'single', prompt: 'Pourquoi faut-il vérifier le résultat d’un exercice ?', options: [['Pour confirmer que la solution répond au besoin', true], ['Pour éviter de comprendre', false], ['Pour supprimer les explications', false], ['Pour rendre le résultat aléatoire', false]], explanation: 'Un résultat doit être confronté à l’objectif initial.' },
    { type: 'true_false', prompt: 'Une erreur peut servir à mieux comprendre une notion si on l’analyse.', options: [['Vrai', true], ['Faux', false]], explanation: 'Analyser une erreur permet d’identifier la cause et de progresser.' },
    { type: 'single', prompt: 'Quelle trace est la plus utile après une activité ?', options: [['Une synthèse avec les étapes et les points appris', true], ['Un résultat sans explication', false], ['Une liste de fichiers sans contexte', false], ['Aucune note', false]], explanation: 'Une synthèse facilite la mémorisation et la réutilisation.' },
  ]
}

module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV === 'production') throw new Error('Les seeders de démonstration sont interdits en production.')
    const password = process.env.SEED_DEFAULT_PASSWORD
    if (!password || password.length < 12) throw new Error('SEED_DEFAULT_PASSWORD (12 caractères minimum) est obligatoire.')
    const now = new Date()
    const passwordHash = await bcrypt.hash(password, 12)

    const [users] = await queryInterface.sequelize.query('SELECT id, email, role FROM users WHERE email IN (:emails)', {
      replacements: { emails: ['teacher@flexedu.test', 'admin@flexedu.test', 'learner@flexedu.test', 'teacher2@flexedu.test', 'learner2@flexedu.test', 'learner3@flexedu.test', 'learner4@flexedu.test'] },
    })
    const userByEmail = new Map(users.map((user) => [user.email, user]))
    const ensureUser = async (email, name, role) => {
      if (userByEmail.has(email)) return userByEmail.get(email).id
      const id = randomUUID()
      await queryInterface.bulkInsert('users', [{ id, name, email, password_hash: passwordHash, role, is_active: true, email_verified_at: now, auth_version: 1, failed_login_attempts: 0, locked_until: null, last_login_at: null, password_changed_at: null, created_at: now, updated_at: now }])
      userByEmail.set(email, { id, email, role })
      return id
    }
    const admin = await ensureUser('admin@flexedu.test', 'Administrateur Démo', 'admin')
    const teacher1 = await ensureUser('teacher@flexedu.test', 'Formateur Démo 1', 'teacher')
    const teacher2 = await ensureUser('teacher2@flexedu.test', 'Formateur Démo 2', 'teacher')
    const learners = []
    for (const [email, name] of [['learner@cours-alygne.test', 'Apprenant Démo 1'], ['learner2@flexedu.test', 'Apprenant Démo 2'], ['learner3@flexedu.test', 'Apprenant Démo 3'], ['learner4@flexedu.test', 'Apprenant Démo 4']]) {
      learners.push(await ensureUser(email, name, 'learner'))
    }

    const [categories] = await queryInterface.sequelize.query('SELECT id, slug FROM categories')
    const categoryIds = new Map(categories.map((category) => [category.slug, category.id]))
    const [existingCourses] = await queryInterface.sequelize.query('SELECT id, slug FROM courses WHERE slug IN (:slugs)', {
      replacements: { slugs: curriculum.map((course) => course.slug) },
    })
    const courseIds = new Map(existingCourses.map((course) => [course.slug, course.id]))
    for (let courseIndex = 0; courseIndex < curriculum.length; courseIndex++) {
      const spec = curriculum[courseIndex]
      let courseId = courseIds.get(spec.slug)
      if (!courseId) {
        courseId = randomUUID()
        const teacherId = courseIndex < 2 ? teacher1 : teacher2
        await queryInterface.bulkInsert('courses', [{
          id: courseId, teacher_id: teacherId, title: spec.title, slug: spec.slug, description: spec.description,
          category: spec.category, category_id: categoryIds.get(spec.category === 'Dev' ? 'dev' : spec.category === 'Data' ? 'data' : 'other'),
          level: spec.level, language: 'fr', cover_image_key: null, estimated_duration_minutes: 720,
          learning_objectives: JSON.stringify(['Comprendre les notions fondamentales', 'Mettre en pratique les acquis', 'Réaliser un exercice guidé']),
          prerequisites: null, price_cents: 0, currency: 'XOF', status: 'published', published_at: now, created_at: now, updated_at: now,
        }])
        courseIds.set(spec.slug, courseId)
      }

      const [existingModules] = await queryInterface.sequelize.query('SELECT id, title, position FROM course_modules WHERE course_id = :courseId', { replacements: { courseId } })
      const moduleByTitle = new Map(existingModules.map((item) => [item.title, item]))
      let globalLessonPosition = 0
      for (let moduleIndex = 0; moduleIndex < spec.modules.length; moduleIndex++) {
        const [moduleTitle, lessonTitles] = spec.modules[moduleIndex]
        let module = moduleByTitle.get(moduleTitle)
        if (!module) {
          const id = randomUUID()
          await queryInterface.bulkInsert('course_modules', [{ id, course_id: courseId, title: moduleTitle, description: 'Objectifs et activités du module « ' + moduleTitle + ' ».', position: moduleIndex + 1, is_published: true, created_at: now, updated_at: now }])
          module = { id, title: moduleTitle, position: moduleIndex + 1 }
          moduleByTitle.set(moduleTitle, module)
        }
        const [existingLessons] = await queryInterface.sequelize.query('SELECT id, slug, position FROM lessons WHERE course_id = :courseId AND module_id = :moduleId', { replacements: { courseId, moduleId: module.id } })
        const existingLessonSlugs = new Set(existingLessons.map((lesson) => lesson.slug))
        globalLessonPosition = moduleIndex * 4
        for (let lessonIndex = 0; lessonIndex < lessonTitles.length; lessonIndex++) {
          const title = lessonTitles[lessonIndex]
          const slug = slugify(title) + '-' + String(lessonIndex + 1)
          globalLessonPosition++
          if (existingLessonSlugs.has(slug)) continue
          const lessonId = randomUUID()
          await queryInterface.bulkInsert('lessons', [{
            id: lessonId, course_id: courseId, module_id: module.id, module_title: moduleTitle,
            title, slug, lesson_type: 'text', content_format: 'markdown',
            description: 'Leçon pratique : ' + title + '.', content: lessonContent(spec.title, moduleTitle, title, lessonIndex),
            video_url: null, duration_minutes: 15 + lessonIndex * 5, position: globalLessonPosition,
            is_published: true, is_preview: moduleIndex === 0 && lessonIndex === 0, created_at: now, updated_at: now,
          }])
        }

        const [existingQuizzes] = await queryInterface.sequelize.query('SELECT id FROM quizzes WHERE course_id = :courseId AND module_id = :moduleId LIMIT 1', { replacements: { courseId, moduleId: module.id } })
        if (!existingQuizzes.length) {
          const quizId = randomUUID()
          await queryInterface.bulkInsert('quizzes', [{ id: quizId, course_id: courseId, module_id: module.id, lesson_id: null, title: 'Évaluation — ' + moduleTitle, passing_score: 70, max_attempts: 3, time_limit_minutes: 20, shuffle_questions: true, is_published: true, created_at: now, updated_at: now }])
          const questions = questionSet(moduleTitle)
          for (let questionIndex = 0; questionIndex < questions.length; questionIndex++) {
            const question = questions[questionIndex]
            const questionId = randomUUID()
            await queryInterface.bulkInsert('quiz_questions', [{ id: questionId, quiz_id: quizId, type: question.type, prompt: question.prompt, explanation: question.explanation, points: 1, position: questionIndex + 1, created_at: now, updated_at: now }])
            await queryInterface.bulkInsert('quiz_options', question.options.map(([label, isCorrect], optionIndex) => ({ id: randomUUID(), question_id: questionId, label, is_correct: isCorrect, position: optionIndex + 1, created_at: now, updated_at: now })))
          }
        }
      }
    }

    // Ressources fictives clairement identifiées : elles servent uniquement à peupler l’interface de démonstration.
    const [resourceLessons] = await queryInterface.sequelize.query(
      'SELECT l.id, c.slug AS course_slug, m.position AS module_position FROM lessons l JOIN courses c ON c.id = l.course_id JOIN course_modules m ON m.id = l.module_id WHERE c.slug IN (:slugs) AND l.position = (SELECT MIN(l2.position) FROM lessons l2 WHERE l2.module_id = l.module_id)',
      { replacements: { slugs: curriculum.map((course) => course.slug) } },
    )
    for (const lesson of resourceLessons) {
      const fileKey = 'demo/' + lesson.course_slug + '/module-' + lesson.module_position + '/support-demo.pdf'
      const [existingResource] = await queryInterface.sequelize.query('SELECT id FROM lesson_resources WHERE file_key = :fileKey', { replacements: { fileKey } })
      if (!existingResource.length) await queryInterface.bulkInsert('lesson_resources', [{ id: randomUUID(), lesson_id: lesson.id, title: 'Support fictif — démonstration uniquement', file_key: fileKey, mime_type: 'application/pdf', size_bytes: 12345, created_at: now, updated_at: now }])
    }

    // Progressions variées et données de certificat cohérentes avec les quiz réussis.
    const [seedCourses] = await queryInterface.sequelize.query('SELECT id, slug FROM courses WHERE slug IN (:slugs)', { replacements: { slugs: curriculum.map((course) => course.slug) } })
    const [allModules] = await queryInterface.sequelize.query('SELECT id, course_id, position FROM course_modules WHERE course_id IN (:ids) ORDER BY course_id, position', { replacements: { ids: seedCourses.map((course) => course.id) } })
    const [allLessons] = await queryInterface.sequelize.query('SELECT id, course_id, module_id, position FROM lessons WHERE course_id IN (:ids) AND is_published = 1 ORDER BY course_id, position', { replacements: { ids: seedCourses.map((course) => course.id) } })
    const [allQuizzes] = await queryInterface.sequelize.query('SELECT id, course_id, module_id FROM quizzes WHERE course_id IN (:ids) AND is_published = 1', { replacements: { ids: seedCourses.map((course) => course.id) } })
    const learnerAssignments = [
      { learner: learners[0], courseIndex: 0, completed: 16 },
      { learner: learners[1], courseIndex: 1, completed: 5 },
      { learner: learners[2], courseIndex: 2, completed: 0 },
      { learner: learners[3], courseIndex: 3, completed: 8 },
    ]
    const courseIdBySlug = new Map(seedCourses.map((course) => [course.slug, course.id]))
    for (const assignment of learnerAssignments) {
      const courseId = courseIdBySlug.get(curriculum[assignment.courseIndex].slug)
      const lessons = allLessons.filter((lesson) => lesson.course_id === courseId)
      const completedLessons = lessons.slice(0, assignment.completed)
      const completed = assignment.completed === lessons.length
      const [existingEnrollment] = await queryInterface.sequelize.query('SELECT id FROM enrollments WHERE user_id = :userId AND course_id = :courseId', { replacements: { userId: assignment.learner, courseId } })
      let enrollmentId = existingEnrollment[0]?.id
      if (!enrollmentId) {
        enrollmentId = randomUUID()
        await queryInterface.bulkInsert('enrollments', [{ id: enrollmentId, user_id: assignment.learner, course_id: courseId, status: completed ? 'completed' : 'active', completed_at: completed ? now : null, created_at: now, updated_at: now }])
      }
      for (const lesson of completedLessons) {
        const [existingProgress] = await queryInterface.sequelize.query('SELECT id FROM lesson_progress WHERE enrollment_id = :enrollmentId AND lesson_id = :lessonId', { replacements: { enrollmentId, lessonId: lesson.id } })
        if (!existingProgress.length) await queryInterface.bulkInsert('lesson_progress', [{ id: randomUUID(), enrollment_id: enrollmentId, lesson_id: lesson.id, completed: true, completed_at: now, created_at: now, updated_at: now }])
      }
      const moduleIds = new Set(completedLessons.map((lesson) => lesson.module_id))
      for (const moduleId of moduleIds) {
        const moduleLessons = lessons.filter((lesson) => lesson.module_id === moduleId)
        if (moduleLessons.every((lesson) => completedLessons.some((done) => done.id === lesson.id))) {
          const quiz = allQuizzes.find((item) => item.course_id === courseId && item.module_id === moduleId)
          if (quiz) {
            const [existingAttempt] = await queryInterface.sequelize.query('SELECT id FROM quiz_attempts WHERE enrollment_id = :enrollmentId AND quiz_id = :quizId LIMIT 1', { replacements: { enrollmentId, quizId: quiz.id } })
            if (!existingAttempt.length) await queryInterface.bulkInsert('quiz_attempts', [{ id: randomUUID(), quiz_id: quiz.id, enrollment_id: enrollmentId, score: 100, passed: true, started_at: now, submitted_at: now, created_at: now, updated_at: now }])
          }
        }
      }
      const [existingReview] = await queryInterface.sequelize.query('SELECT id FROM course_reviews WHERE course_id = :courseId AND user_id = :userId', { replacements: { courseId, userId: assignment.learner } })
      if (!existingReview.length) await queryInterface.bulkInsert('course_reviews', [{ id: randomUUID(), course_id: courseId, user_id: assignment.learner, rating: completed ? 5 : 4, comment: completed ? 'Formation claire et très pratique.' : 'Les explications sont progressives et faciles à suivre.', is_approved: true, created_at: now, updated_at: now }])
      if (completed) {
        const [existingCertificate] = await queryInterface.sequelize.query('SELECT id FROM certificates WHERE enrollment_id = :enrollmentId', { replacements: { enrollmentId } })
        if (!existingCertificate.length) await queryInterface.bulkInsert('certificates', [{ id: randomUUID(), enrollment_id: enrollmentId, user_id: assignment.learner, course_id: courseId, code: 'DEMO-' + randomUUID().replace(/-/g, '').slice(0, 24).toUpperCase(), issued_at: now, created_at: now, updated_at: now }])
      }
    }
  },

  async down(queryInterface) {
    const slugs = curriculum.map((course) => course.slug)
    const [courses] = await queryInterface.sequelize.query('SELECT id FROM courses WHERE slug IN (:slugs)', { replacements: { slugs } })
    if (!courses.length) return
    const courseIds = courses.map((course) => course.id)
    const [lessons] = await queryInterface.sequelize.query('SELECT id FROM lessons WHERE course_id IN (:courseIds)', { replacements: { courseIds } })
    const lessonIds = lessons.map((lesson) => lesson.id)
    const [quizzes] = await queryInterface.sequelize.query('SELECT id FROM quizzes WHERE course_id IN (:courseIds)', { replacements: { courseIds } })
    const quizIds = quizzes.map((quiz) => quiz.id)
    const [attempts] = quizIds.length ? await queryInterface.sequelize.query('SELECT id FROM quiz_attempts WHERE quiz_id IN (:quizIds)', { replacements: { quizIds } }) : [[]]
    const attemptIds = attempts.map((attempt) => attempt.id)
    const [questions] = quizIds.length ? await queryInterface.sequelize.query('SELECT id FROM quiz_questions WHERE quiz_id IN (:quizIds)', { replacements: { quizIds } }) : [[]]
    const questionIds = questions.map((question) => question.id)
    if (attemptIds.length) await queryInterface.bulkDelete('quiz_attempt_answers', { attempt_id: attemptIds })
    if (quizIds.length) await queryInterface.bulkDelete('quiz_attempts', { quiz_id: quizIds })
    if (questionIds.length) await queryInterface.bulkDelete('quiz_options', { question_id: questionIds })
    if (quizIds.length) await queryInterface.bulkDelete('quiz_questions', { quiz_id: quizIds })
    if (quizIds.length) await queryInterface.bulkDelete('quizzes', { id: quizIds })
    if (lessonIds.length) {
      await queryInterface.bulkDelete('lesson_resources', { lesson_id: lessonIds })
      await queryInterface.bulkDelete('lesson_progress', { lesson_id: lessonIds })
    }
    await queryInterface.bulkDelete('course_reviews', { course_id: courseIds })
    await queryInterface.bulkDelete('certificates', { course_id: courseIds })
    await queryInterface.bulkDelete('enrollments', { course_id: courseIds })
    if (lessonIds.length) await queryInterface.bulkDelete('lessons', { id: lessonIds })
    await queryInterface.bulkDelete('course_modules', { course_id: courseIds })
    await queryInterface.bulkDelete('courses', { id: courseIds })
  },
}
