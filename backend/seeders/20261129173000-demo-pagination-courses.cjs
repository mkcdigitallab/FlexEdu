'use strict';

function slugify(value) { return value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }\n\nconst demoCourses = [
  {
    id: '00000000-0000-4000-8000-000000000201',
    title: 'Créer une API REST avec Express',
    description:
      'Structurez une API Node.js, validez les requêtes et organisez vos routes proprement.',
    category: 'Dev',
    level: 'beginner',
  },
  {
    id: '00000000-0000-4000-8000-000000000202',
    title: 'Concevoir une interface React responsive',
    description:
      'Construisez des interfaces adaptées aux mobiles et aux écrans de bureau avec React.',
    category: 'Dev',
    level: 'intermediate',
  },
  {
    id: '00000000-0000-4000-8000-000000000203',
    title: 'Maîtriser les hooks React',
    description:
      'Utilisez les hooks pour gérer les effets, les formulaires et les états de vos composants.',
    category: 'Dev',
    level: 'intermediate',
  },
  {
    id: '00000000-0000-4000-8000-000000000204',
    title: 'Tests automatisés avec Vitest',
    description:
      'Écrivez des tests fiables pour vos fonctions, composants et comportements utilisateur.',
    category: 'Dev',
    level: 'advanced',
  },
  {
    id: '00000000-0000-4000-8000-000000000205',
    title: 'Bases de données relationnelles et SQL',
    description:
      'Modélisez des données et interrogez une base relationnelle avec des requêtes SQL.',
    category: 'Data',
    level: 'beginner',
  },
  {
    id: '00000000-0000-4000-8000-000000000206',
    title: 'Créer des tableaux de bord avec SQL',
    description:
      'Transformez des données brutes en indicateurs utiles pour suivre une activité.',
    category: 'Data',
    level: 'intermediate',
  },
  {
    id: '00000000-0000-4000-8000-000000000207',
    title: 'Introduction à la cybersécurité',
    description:
      'Identifiez les risques courants et adoptez les bons réflexes pour protéger vos comptes.',
    category: 'other',
    level: 'beginner',
  },
  {
    id: '00000000-0000-4000-8000-000000000208',
    title: 'Comprendre l’accessibilité web',
    description:
      'Rendez vos pages plus faciles à utiliser au clavier et avec les technologies d’assistance.',
    category: 'other',
    level: 'intermediate',
  },
  {
    id: '00000000-0000-4000-8000-000000000209',
    title: 'Les fondamentaux de l’expérience utilisateur',
    description:
      'Apprenez à observer les besoins des utilisateurs et à concevoir des parcours clairs.',
    category: 'other',
    level: 'beginner',
  },
  {
    id: '00000000-0000-4000-8000-000000000210',
    title: 'Gérer un projet avec Scrum',
    description:
      'Découvrez les rôles, les rituels et les outils essentiels d’une équipe agile.',
    category: 'other',
    level: 'intermediate',
  },
  {
    id: '00000000-0000-4000-8000-000000000211',
    title: 'Déployer une application Node.js',
    description:
      'Préparez la configuration de production et mettez en ligne une application web.',
    category: 'Dev',
    level: 'intermediate',
  },
  {
    id: '00000000-0000-4000-8000-000000000212',
    title: 'Docker pour les développeurs',
    description:
      'Conteneurisez une application et simplifiez son lancement en local.',
    category: 'Dev',
    level: 'advanced',
  },
  {
    id: '00000000-0000-4000-8000-000000000213',
    title: 'Découvrir la visualisation de données',
    description:
      'Choisissez des graphiques lisibles pour raconter une histoire à partir de données.',
    category: 'Data',
    level: 'beginner',
  },
  {
    id: '00000000-0000-4000-8000-000000000214',
    title: 'Nettoyer et préparer ses données',
    description:
      'Repérez les valeurs manquantes, corrigez les formats et préparez un jeu de données.',
    category: 'Data',
    level: 'intermediate',
  },
  {
    id: '00000000-0000-4000-8000-000000000215',
    title: 'Les bases de la gestion financière',
    description:
      'Comprenez un budget, suivez vos dépenses et planifiez vos objectifs financiers.',
    category: 'other',
    level: 'beginner',
  },
  {
    id: '00000000-0000-4000-8000-000000000216',
    title: 'Écrire pour le web et le référencement',
    description:
      'Rédigez des contenus structurés, utiles et faciles à trouver dans les moteurs de recherche.',
    category: 'other',
    level: 'intermediate',
  },
  {
    id: '00000000-0000-4000-8000-000000000217',
    title: 'Automatiser son travail avec l’intelligence artificielle',
    description:
      'Identifiez des tâches répétitives et concevez des usages responsables d’outils IA.',
    category: 'other',
    level: 'beginner',
  },
  {
    id: '00000000-0000-4000-8000-000000000218',
    title: 'Prendre la parole en public',
    description:
      'Préparez un message clair et gagnez en aisance lors de vos présentations.',
    category: 'other',
    level: 'advanced',
  },
];

module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV === 'production') throw new Error('Les seeders de démonstration sont interdits en production.')
    const [teachers] = await queryInterface.sequelize.query(
      "SELECT id FROM users WHERE role = 'teacher' ORDER BY created_at ASC LIMIT 1;"
    );

    if (!teachers || teachers.length === 0) {
      throw new Error(
        'Aucun formateur trouvé. Exécutez d’abord le seeder des utilisateurs.'
      );
    }

    const [categories] = await queryInterface.sequelize.query('SELECT id, slug FROM categories;');
    const categoryIds = new Map(categories.map(({ id, slug }) => [slug, id]));
    const now = new Date();
    const courses = demoCourses.map((course, index) => ({
      category_id: categoryIds.get(course.category === 'Dev' ? 'dev' : course.category === 'Data' ? 'data' : 'other'),
      slug: slugify(course.title) + '-demo',
      language: 'fr',
      price_cents: 0,
      currency: 'XOF',
      learning_objectives: JSON.stringify([]),
      ...course,
      teacher_id: teachers[0].id,
      status: 'published',
      published_at: new Date(now.getTime() - index * 60 * 1000),
      created_at: now,
      updated_at: now,
    }));
    const titles = courses.map(({ title }) => title);
    const [existingCourses] = await queryInterface.sequelize.query(
      'SELECT title FROM courses WHERE title IN (:titles)',
      { replacements: { titles } }
    );
    const existingTitles = new Set(existingCourses.map(({ title }) => title));
    const missingCourses = courses.filter(
      ({ title }) => !existingTitles.has(title)
    );

    if (missingCourses.length > 0) {
      await queryInterface.bulkInsert('courses', missingCourses);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('courses', {
      id: demoCourses.map(({ id }) => id),
    });
  },
};
