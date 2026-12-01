'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('courses', 'slug', { type: Sequelize.STRING(180), allowNull: true })
    await queryInterface.addColumn('courses', 'language', { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'fr' })
    await queryInterface.addColumn('courses', 'cover_image_key', { type: Sequelize.STRING(512), allowNull: true })
    await queryInterface.addColumn('courses', 'estimated_duration_minutes', { type: Sequelize.INTEGER, allowNull: true })
    await queryInterface.addColumn('courses', 'learning_objectives', { type: Sequelize.JSON, allowNull: true })
    await queryInterface.addColumn('courses', 'prerequisites', { type: Sequelize.TEXT, allowNull: true })
    await queryInterface.addColumn('courses', 'price_cents', { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 })
    await queryInterface.addColumn('courses', 'currency', { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'XOF' })
    const [courses] = await queryInterface.sequelize.query('SELECT id, title FROM courses ORDER BY created_at, id')
    const used = new Set()
    for (const course of courses) {
      const base = String(course.title).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 160) || 'formation'
      let slug = base
      let suffix = 2
      while (used.has(slug)) slug = base.slice(0, 155) + '-' + suffix++
      used.add(slug)
      await queryInterface.sequelize.query('UPDATE courses SET slug = :slug WHERE id = :id', { replacements: { slug, id: course.id } })
    }
    await queryInterface.changeColumn('courses', 'slug', { type: Sequelize.STRING(180), allowNull: false })
    await queryInterface.addIndex('courses', ['slug'], { unique: true, name: 'courses_slug_uq' })
    await queryInterface.addIndex('courses', ['language', 'status'], { name: 'courses_language_status_idx' })
    await queryInterface.addIndex('courses', ['price_cents', 'status'], { name: 'courses_price_status_idx' })
    await queryInterface.addIndex('courses', ['title', 'description'], { type: 'FULLTEXT', name: 'courses_title_description_ft' })
  },
  async down(queryInterface) {
    await queryInterface.removeIndex('courses', 'courses_title_description_ft')
    await queryInterface.removeIndex('courses', 'courses_price_status_idx')
    await queryInterface.removeIndex('courses', 'courses_language_status_idx')
    await queryInterface.removeIndex('courses', 'courses_slug_uq')
    for (const column of ['currency', 'price_cents', 'prerequisites', 'learning_objectives', 'estimated_duration_minutes', 'cover_image_key', 'language', 'slug']) await queryInterface.removeColumn('courses', column)
  },
}
