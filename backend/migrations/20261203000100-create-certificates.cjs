'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('certificates', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      enrollment_id: { type: Sequelize.UUID, allowNull: false, unique: true, references: { model: 'enrollments', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'RESTRICT' },
      user_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'RESTRICT' },
      course_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'RESTRICT' },
      code: { type: Sequelize.STRING(48), allowNull: false, unique: true },
      issued_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('certificates', ['user_id', 'issued_at'], { name: 'certificates_user_issued_idx' })
    await queryInterface.addIndex('certificates', ['course_id'], { name: 'certificates_course_idx' })
  },
  async down(queryInterface) {
    await queryInterface.removeIndex('certificates', 'certificates_course_idx')
    await queryInterface.removeIndex('certificates', 'certificates_user_issued_idx')
    await queryInterface.dropTable('certificates')
  },
}
