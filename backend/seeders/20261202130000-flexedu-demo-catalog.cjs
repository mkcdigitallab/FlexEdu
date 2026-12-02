'use strict'

const { randomUUID } = require('node:crypto')

const catalog = [
  {
    title: 'Introduction à JavaScript moderne',
    description: 'Maîtrisez JavaScript de ses bases jusqu’à la création d’une application météo interactive.',
    category: 'Dev',
    level: 'beginner',
    modules: [
      ['Premiers pas', ['Qu’est-ce que JavaScript ?', 'Installer son environnement', 'Variables et types']],
      ['Contrôler le flux', ['Conditions', 'Boucles', 'Fonctions']],
      ['Données et DOM', ['Tableaux et objets', 'Manipuler le DOM', 'Gérer les événements']],
      ['Asynchrone et projet', ['Promesses', 'async/await et fetch', 'Mini-projet météo']],
    ],
  },
  {
    title: 'HTML et CSS : créer un site responsive',
    description: 'Construisez une page accessible, élégante et adaptée à tous les écrans.',
    category: 'Dev',
    level: 'beginner',
    modules: [
      ['Structure HTML', ['Anatomie d’une page', 'Textes, liens et images', 'Formulaires accessibles']],
      ['Styliser avec CSS', ['Sélecteurs et cascade', 'Modèle de boîte', 'Couleurs et typographie']],
      ['Mise en page', ['Flexbox', 'CSS Grid', 'Positionnement']],
      ['Responsive', ['Media queries', 'Approche mobile-first', 'Publier son site']],
    ],
  },
  {
    title: 'Analyse de données avec Python',
    description: 'Explorez, nettoyez et visualisez des données avec Python, Pandas et des graphiques clairs.',
    category: 'Data',
    level: 'intermediate',
    modules: [
      ['Bases de Python', ['Installer Python et Jupyter', 'Types et structures', 'Fonctions et modules']],
      ['Pandas', ['Séries et DataFrames', 'Sélection et filtrage', 'Nettoyage des données']],
      ['Visualisation', ['Principes de dataviz', 'Matplotlib', 'Graphiques avec Seaborn']],
      ['Projet d’analyse', ['Comprendre un jeu de données', 'Explorer les données', 'Présenter ses résultats']],
    ],
  },
  {
    title: 'Excel pour la gestion et la productivité',
    description: 'Gagnez du temps avec les formules, les tableaux croisés dynamiques et les automatisations.',
    category: 'other',
    level: 'beginner',
    modules: [
      ['Prise en main', ['Interface et classeurs', 'Mise en forme', 'Tri et filtres']],
      ['Formules essentielles', ['SOMME et MOYENNE', 'Fonction SI', 'RECHERCHEX']],
      ['Analyse', ['Tableaux croisés dynamiques', 'Graphiques', 'Mise en forme conditionnelle']],
      ['Automatiser', ['Tableaux structurés', 'Power Query', 'Tableau de bord final']],
    ],
  },
  {
    title: 'Lancer et gérer son activité en ligne',
    description: 'Validez une idée, trouvez vos clients et mettez en place une activité durable.',
    category: 'other',
    level: 'beginner',
    modules: [
      ['De l’idée au projet', ['Trouver une idée', 'Étude du marché', 'Proposition de valeur']],
      ['Marketing digital', ['Définir sa cible', 'Réseaux sociaux', 'Contenu et e-mailing']],
      ['Vendre et encaisser', ['Fixer ses prix', 'Paiements en ligne', 'Relation client']],
      ['Gérer et croître', ['Suivi financier', 'Cadre juridique', 'Plan d’action à 90 jours']],
    ],
  },
]

function lessonContent(courseTitle, moduleTitle, lessonTitle) {
  return `# ${lessonTitle}\n\n## Introduction\n\nDans **${courseTitle}**, cette leçon vous montre comment appliquer concrètement « ${lessonTitle} » dans le contexte de « ${moduleTitle} ».\n\n## Explication\n\nCommencez par identifier l’objectif, puis suivez un exemple simple. Reproduisez l’exemple dans votre environnement avant de modifier les paramètres.\n\n## Exemple pratique\n\n1. Préparez un exemple minimal.\n2. Appliquez progressivement la notion.\n3. Vérifiez le résultat avec un cas réel.\n\n## À retenir\n\n- Comprenez le problème avant la solution.\n- Testez une petite modification à la fois.\n- Conservez une trace claire de vos essais.\n\n## Exercice\n\nExpliquez avec vos mots ce que vous avez appris, puis créez une mini-production liée à « ${lessonTitle} ».`
}

module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Les seeders de démonstration sont interdits en production.')
    }

    const now = new Date()
    const titles = catalog.map((course) => course.title)
    const [existingCourses] = await queryInterface.sequelize.query(
      'SELECT id, title FROM courses WHERE title IN (:titles)',
      { replacements: { titles } },
    )
    const existingByTitle = new Map(existingCourses.map((course) => [course.title, course]))

    const [teachers] = await queryInterface.sequelize.query(
      "SELECT id FROM users WHERE role = 'teacher' AND is_active = true ORDER BY created_at ASC LIMIT 1",
    )
    if (!teachers.length) {
      throw new Error('Créez d’abord un formateur avec le seeder des utilisateurs.')
    }

    for (const courseData of catalog) {
      let course = existingByTitle.get(courseData.title)
      if (!course) {
        const id = randomUUID()
        await queryInterface.bulkInsert('courses', [{
          id,
          teacher_id: teachers[0].id,
          title: courseData.title,
          description: courseData.description,
          level: courseData.level,
          category: courseData.category,
          status: 'published',
          published_at: now,
          created_at: now,
          updated_at: now,
        }])
        course = { id, title: courseData.title }
      }

      let position = 1
      for (const [moduleIndex, [moduleTitle, lessonTitles]] of courseData.modules.entries()) {
        for (const lessonTitle of lessonTitles) {
          const [existingLessons] = await queryInterface.sequelize.query(
            'SELECT id FROM lessons WHERE course_id = :courseId AND title = :title LIMIT 1',
            { replacements: { courseId: course.id, title: lessonTitle } },
          )
          if (!existingLessons.length) {
            await queryInterface.bulkInsert('lessons', [{
              id: randomUUID(),
              course_id: course.id,
              title: lessonTitle,
              description: `Objectif : comprendre et pratiquer « ${lessonTitle} ».`,
              content: lessonContent(courseData.title, moduleTitle, lessonTitle),
              video_url: null,
              duration_minutes: 12 + ((position + moduleIndex) % 10),
              module_title: moduleTitle,
              position,
              is_published: true,
              is_preview: position === 1,
              created_at: now,
              updated_at: now,
            }])
          }
          position += 1
        }
      }

      const quizTitle = `Évaluation — ${courseData.title}`
      const [existingQuizzes] = await queryInterface.sequelize.query(
        'SELECT id FROM quizzes WHERE course_id = :courseId AND title = :title LIMIT 1',
        { replacements: { courseId: course.id, title: quizTitle } },
      )
      if (!existingQuizzes.length) {
        const questions = [
          {
            id: randomUUID(),
            prompt: `Quel est le premier objectif du cours « ${courseData.title} » ?`,
            type: 'single_choice',
            options: [
              { id: randomUUID(), label: 'Comprendre les notions essentielles', is_correct: true },
              { id: randomUUID(), label: 'Ignorer les prérequis', is_correct: false },
              { id: randomUUID(), label: 'Mémoriser sans pratiquer', is_correct: false },
            ],
            explanation: 'Une progression efficace combine compréhension, pratique et vérification.',
          },
          {
            id: randomUUID(),
            prompt: 'Sélectionnez les bonnes habitudes de travail.',
            type: 'multiple_choice',
            options: [
              { id: randomUUID(), label: 'Tester régulièrement', is_correct: true },
              { id: randomUUID(), label: 'Reprendre les exemples', is_correct: true },
              { id: randomUUID(), label: 'Éviter toute vérification', is_correct: false },
            ],
            explanation: 'Les tests fréquents et la reprise des exemples renforcent l’apprentissage.',
          },
          {
            id: randomUUID(),
            prompt: 'Une bonne pratique consiste à faire des petites étapes vérifiables.',
            type: 'true_false',
            options: [
              { id: randomUUID(), label: 'Vrai', is_correct: true },
              { id: randomUUID(), label: 'Faux', is_correct: false },
            ],
            explanation: 'Les étapes courtes rendent les erreurs plus faciles à identifier.',
          },
          {
            id: randomUUID(),
            prompt: 'Que faut-il faire après avoir réalisé un exercice ?',
            type: 'single_choice',
            options: [
              { id: randomUUID(), label: 'Analyser le résultat obtenu', is_correct: true },
              { id: randomUUID(), label: 'Passer immédiatement au suivant', is_correct: false },
              { id: randomUUID(), label: 'Effacer son travail', is_correct: false },
            ],
            explanation: 'Analyser le résultat transforme une pratique en apprentissage durable.',
          },
          {
            id: randomUUID(),
            prompt: 'Pourquoi résumer une notion à retenir ?',
            type: 'single_choice',
            options: [
              { id: randomUUID(), label: 'Pour vérifier sa compréhension', is_correct: true },
              { id: randomUUID(), label: 'Pour remplacer toute pratique', is_correct: false },
              { id: randomUUID(), label: 'Pour éviter les questions', is_correct: false },
            ],
            explanation: 'Expliquer ou résumer révèle les points encore mal compris.',
          },
        ]
        await queryInterface.bulkInsert('quizzes', [{
          id: randomUUID(),
          course_id: course.id,
          title: quizTitle,
          description: 'Évaluez les fondamentaux vus dans ce parcours.',
          questions: JSON.stringify(questions),
          passing_score: 70,
          is_published: true,
          created_at: now,
          updated_at: now,
        }])
      }

      const [learners] = await queryInterface.sequelize.query(
        "SELECT id FROM users WHERE role = 'learner' AND is_active = true ORDER BY created_at ASC",
      )
      for (const learner of learners.slice(0, 3)) {
        const [existingEnrollments] = await queryInterface.sequelize.query(
          'SELECT id FROM enrollments WHERE user_id = :userId AND course_id = :courseId LIMIT 1',
          { replacements: { userId: learner.id, courseId: course.id } },
        )
        if (!existingEnrollments.length) {
          await queryInterface.bulkInsert('enrollments', [{
            id: randomUUID(),
            user_id: learner.id,
            course_id: course.id,
            status: 'active',
            completed_at: null,
            created_at: now,
            updated_at: now,
          }])
        }
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('courses', {
      title: catalog.map((course) => course.title),
    })
  },
}
