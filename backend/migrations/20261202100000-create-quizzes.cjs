'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('quizzes', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      course_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'courses', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      title: { type: Sequelize.STRING(160), allowNull: false },
      description: { type: Sequelize.STRING(500), allowNull: true, defaultValue: null },
      questions: { type: Sequelize.JSON, allowNull: false },
      passing_score: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 70 },
      is_published: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('quizzes', ['course_id', 'is_published'], { name: 'quizzes_course_published_idx' })

    await queryInterface.createTable('quiz_attempts', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      quiz_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'quizzes', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      answers: { type: Sequelize.JSON, allowNull: false },
      score: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: false },
      passed: { type: Sequelize.BOOLEAN, allowNull: false },
      correct_answers: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: false },
      total_questions: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: false },
      submitted_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('quiz_attempts', ['quiz_id', 'user_id', 'submitted_at'], { name: 'quiz_attempts_user_history_idx' })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('quiz_attempts')
    await queryInterface.dropTable('quizzes')
  },
}
