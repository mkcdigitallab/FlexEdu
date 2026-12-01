'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('lessons', 'lesson_type', { type: Sequelize.ENUM('video', 'text', 'document', 'quiz', 'external_link'), allowNull: false, defaultValue: 'text' })
    await queryInterface.addColumn('lessons', 'content_format', { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'markdown' })
    await queryInterface.addColumn('lessons', 'slug', { type: Sequelize.STRING(180), allowNull: true })
    const [lessons] = await queryInterface.sequelize.query('SELECT id, course_id, title FROM lessons')
    for (const lesson of lessons) {
      const base = String(lesson.title).normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 150) || 'lecon'
      await queryInterface.sequelize.query('UPDATE lessons SET slug = :slug WHERE id = :id', { replacements: { slug: base + '-' + String(lesson.id).slice(0, 8), id: lesson.id } })
    }
    await queryInterface.changeColumn('lessons', 'slug', { type: Sequelize.STRING(180), allowNull: false })
    await queryInterface.addIndex('lessons', ['course_id', 'slug'], { unique: true, name: 'lessons_course_slug_uq' })
  },
  async down(queryInterface) {
    await queryInterface.removeIndex('lessons', 'lessons_course_slug_uq')
    await queryInterface.removeColumn('lessons', 'slug')
    await queryInterface.removeColumn('lessons', 'content_format')
    await queryInterface.removeColumn('lessons', 'lesson_type')
  },
}
