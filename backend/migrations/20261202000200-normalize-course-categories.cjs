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
    await queryInterface.createTable('categories', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      name: { type: Sequelize.STRING(80), allowNull: false },
      slug: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      description: { type: Sequelize.STRING(500), allowNull: true },
      position: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    const now = new Date()
    const seeds = [
      { name: 'Développement', slug: 'dev', description: 'Programmation, web et mobile.', position: 1 },
      { name: 'Data', slug: 'data', description: 'Analyse, science des données et intelligence artificielle.', position: 2 },
      { name: 'Autres', slug: 'other', description: 'Autres domaines de formation.', position: 3 },
    ].map((item) => ({ ...item, id: randomUUID(), is_active: true, created_at: now, updated_at: now }))
    await queryInterface.bulkInsert('categories', seeds)
    await queryInterface.addColumn('courses', 'category_id', { type: Sequelize.UUID, allowNull: true })
    for (const item of seeds) {
      const legacy = item.slug === 'dev' ? 'Dev' : item.slug === 'data' ? 'Data' : 'other'
      await queryInterface.sequelize.query('UPDATE courses SET category_id = :id WHERE category = :legacy', { replacements: { id: item.id, legacy } })
    }
    await queryInterface.changeColumn('courses', 'category_id', { type: Sequelize.UUID, allowNull: false, references: { model: 'categories', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'RESTRICT' })
    await queryInterface.addIndex('courses', ['category_id', 'status'], { name: 'courses_category_status_idx' })
  },
  async down(queryInterface) {
    await dropForeignKeysForColumn(queryInterface, 'courses', 'category_id')
    await queryInterface.removeIndex('courses', 'courses_category_status_idx')
    await queryInterface.removeColumn('courses', 'category_id')
    await queryInterface.dropTable('categories')
  },
}
