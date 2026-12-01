'use strict'

async function dropForeignKeysForColumn(queryInterface, tableName, columnName) {
  const [references] = await queryInterface.sequelize.query(
    'SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tableName AND COLUMN_NAME = :columnName AND REFERENCED_TABLE_NAME IS NOT NULL',
    { replacements: { tableName, columnName } },
  )
  for (const reference of references) {
    const constraint = String(reference.CONSTRAINT_NAME).replace(/[^a-zA-Z0-9_]/g, '')
    await queryInterface.sequelize.query(`ALTER TABLE \`${tableName}\` DROP FOREIGN KEY \`${constraint}\``)
  }
}

const { randomUUID } = require('node:crypto')

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('course_modules', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      course_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'RESTRICT' },
      title: { type: Sequelize.STRING(120), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      position: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_published: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addConstraint('course_modules', { fields: ['course_id', 'position'], type: 'unique', name: 'course_modules_course_position_uq' })
    await queryInterface.addColumn('lessons', 'module_id', { type: Sequelize.UUID, allowNull: true })

    const [lessons] = await queryInterface.sequelize.query(
      'SELECT course_id, module_title, MIN(position) AS first_position FROM lessons GROUP BY course_id, module_title ORDER BY course_id, first_position',
    )
    const now = new Date()
    const moduleIds = new Map()
    let modulePosition = new Map()
    for (const row of lessons) {
      const key = String(row.course_id) + '\\u0000' + String(row.module_title || 'Module 1')
      const position = (modulePosition.get(String(row.course_id)) || 0) + 1
      modulePosition.set(String(row.course_id), position)
      const id = randomUUID()
      moduleIds.set(key, id)
      await queryInterface.bulkInsert('course_modules', [{ id, course_id: row.course_id, title: row.module_title || 'Module 1', description: null, position, is_published: true, created_at: now, updated_at: now }])
    }
    const [allLessons] = await queryInterface.sequelize.query('SELECT id, course_id, module_title FROM lessons')
    for (const lesson of allLessons) {
      const key = String(lesson.course_id) + '\\u0000' + String(lesson.module_title || 'Module 1')
      await queryInterface.sequelize.query('UPDATE lessons SET module_id = :moduleId WHERE id = :lessonId', { replacements: { moduleId: moduleIds.get(key), lessonId: lesson.id } })
    }
    await queryInterface.changeColumn('lessons', 'module_id', { type: Sequelize.UUID, allowNull: false, references: { model: 'course_modules', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'RESTRICT' })
    await queryInterface.addIndex('lessons', ['module_id', 'position'], { name: 'lessons_module_position_idx' })
  },

  async down(queryInterface) {
    await dropForeignKeysForColumn(queryInterface, 'lessons', 'module_id')
    await queryInterface.removeIndex('lessons', 'lessons_module_position_idx')
    await queryInterface.removeColumn('lessons', 'module_id')
    await queryInterface.dropTable('course_modules')
  },
}
