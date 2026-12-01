'use strict'

const { randomUUID } = require('crypto')

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV === 'production') throw new Error('Les seeders de démonstration sont interdits en production.')
    const [courses] = await queryInterface.sequelize.query(
      "SELECT id, title FROM courses WHERE status = 'published' ORDER BY created_at ASC LIMIT 2;",
    )

    if (!courses.length) return

    const now = new Date()
    const examples = [
      {
        title: 'Comprendre les fondamentaux',
        slug: 'comprendre-les-fondamentaux',
        lesson_type: 'text',
        content_format: 'markdown',
        description: 'Les notions essentielles avant de passer à la pratique.',
        content: '# Objectifs\n\n- Comprendre les concepts clés\n- Identifier les outils nécessaires\n\n## À retenir\n\nPrenez le temps de pratiquer chaque notion.',
        position: 1,
      },
      {
        title: 'Passer à la pratique',
        slug: 'passer-a-la-pratique',
        lesson_type: 'text',
        content_format: 'markdown',
        description: 'Un premier exercice guidé pour appliquer les notions.',
        content: '# Mise en pratique\n\nReproduisez les exemples du cours, puis modifiez-les pour vérifier votre compréhension.',
        position: 2,
      },
    ]

    for (const course of courses) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM lessons WHERE course_id = :courseId LIMIT 1;',
        { replacements: { courseId: course.id } },
      )
      if (existing.length) continue

      const [modules] = await queryInterface.sequelize.query(
        'SELECT id FROM course_modules WHERE course_id = :courseId AND title = :title LIMIT 1;',
        { replacements: { courseId: course.id, title: 'Module 1' } },
      )
      let moduleId = modules[0]?.id
      if (!moduleId) {
        moduleId = randomUUID()
        await queryInterface.bulkInsert('course_modules', [{ id: moduleId, course_id: course.id, title: 'Module 1', description: null, position: 1, is_published: true, created_at: now, updated_at: now }])
      }
      await queryInterface.bulkInsert('lessons', examples.map((lesson) => ({
        id: randomUUID(),
        course_id: course.id,
        module_id: moduleId,
        module_title: 'Module 1',
        ...lesson,
        content: lesson.content,
        video_url: null,
        duration_minutes: lesson.position === 1 ? 12 : 20,
        is_published: true,
        created_at: now,
        updated_at: now,
      })))
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('lessons', {
      title: ['Comprendre les fondamentaux', 'Passer à la pratique'],
    })
  },
}
