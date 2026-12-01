'use strict';

const { randomUUID } = require('crypto');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    if (process.env.NODE_ENV === 'production') throw new Error('Les seeders de démonstration sont interdits en production.')
    const [users] = await queryInterface.sequelize.query(
      'SELECT id FROM users LIMIT 1;'
    );

    if (!users || users.length === 0) {
      throw new Error(
        'Aucun utilisateur trouvé dans la table users. Exécutez d’abord le seeder des utilisateurs.'
      );
    }

    const teacherId = users[0].id;
    const [categories] = await queryInterface.sequelize.query('SELECT id, slug FROM categories;');
    const categoryIds = new Map(categories.map(({ id, slug }) => [slug, id]));
    const now = new Date();

    const demoCourses = [
      {
        id: randomUUID(),
        teacher_id: teacherId,
        title: 'Introduction à TypeScript et Node.js',
        slug: 'introduction-typescript-nodejs-demo',
        description:
          'Apprenez les bases du typage statique et construisez votre première API REST.',
        category: 'Dev',
        level: 'beginner',
        status: 'published',
        published_at: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000), // Il y a 3 jours
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        teacher_id: teacherId,
        title: 'Architecture Express et Sequelize avancé',
        slug: 'architecture-express-sequelize-demo',
        description:
          'Maîtrisez les migrations, les transactions, les index et l’injection de dépendances.',
        category: 'Dev',
        level: 'intermediate',
        status: 'published',
        published_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // Il y a 2 jours
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        teacher_id: teacherId,
        title: 'Sécurité des API et authentification JWT',
        slug: 'securite-api-authentification-jwt-demo',
        description:
          'Protégez vos routes avec des jetons d’accès, des refresh tokens et une gestion fine des rôles.',
        category: 'other',
        level: 'advanced',
        status: 'published',
        published_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000), // Hier
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        teacher_id: teacherId,
        title: 'Cours en préparation (Brouillon)',
        slug: 'cours-en-preparation-brouillon-demo',
        description:
          'Ce cours ne doit pas apparaître dans la liste publique tant qu’il est en brouillon.',
        category: 'Data',
        level: 'beginner',
        status: 'draft',
        published_at: null,
        created_at: now,
        updated_at: now,
      },
    ]
    for (const course of demoCourses) {
      const slug = course.category === 'Dev' ? 'dev' : course.category === 'Data' ? 'data' : 'other';
      course.category_id = categoryIds.get(slug);
    }
    const titles = demoCourses.map(({ title }) => title)
    const [existingCourses] = await queryInterface.sequelize.query(
      'SELECT title FROM courses WHERE title IN (:titles)',
      { replacements: { titles } },
    )
    const existingTitles = new Set(existingCourses.map(({ title }) => title))
    const missingCourses = demoCourses.filter(({ title }) => !existingTitles.has(title))

    if (missingCourses.length > 0) {
      await queryInterface.bulkInsert('courses', missingCourses)
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('courses', {
      title: [
        'Introduction à TypeScript et Node.js',
        'Architecture Express et Sequelize avancé',
        'Sécurité des API et authentification JWT',
        'Cours en préparation (Brouillon)',
      ],
    });
  },
};
