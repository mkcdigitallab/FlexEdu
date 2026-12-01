'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('quizzes', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      course_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'CASCADE' },
      module_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'course_modules', key: 'id' }, onDelete: 'SET NULL' },
      lesson_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'lessons', key: 'id' }, onDelete: 'SET NULL' },
      title: { type: Sequelize.STRING(160), allowNull: false },
      passing_score: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 70 },
      max_attempts: { type: Sequelize.INTEGER, allowNull: true },
      time_limit_minutes: { type: Sequelize.INTEGER, allowNull: true },
      shuffle_questions: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_published: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.createTable('quiz_questions', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      quiz_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'quizzes', key: 'id' }, onDelete: 'CASCADE' },
      type: { type: Sequelize.ENUM('single', 'multiple', 'true_false'), allowNull: false },
      prompt: { type: Sequelize.TEXT, allowNull: false },
      explanation: { type: Sequelize.TEXT, allowNull: true },
      points: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      position: { type: Sequelize.INTEGER, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.createTable('quiz_options', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      question_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'quiz_questions', key: 'id' }, onDelete: 'CASCADE' },
      label: { type: Sequelize.STRING(500), allowNull: false },
      is_correct: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      position: { type: Sequelize.INTEGER, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.createTable('quiz_attempts', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      quiz_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'quizzes', key: 'id' }, onDelete: 'RESTRICT' },
      enrollment_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'enrollments', key: 'id' }, onDelete: 'RESTRICT' },
      score: { type: Sequelize.INTEGER, allowNull: true },
      passed: { type: Sequelize.BOOLEAN, allowNull: true },
      started_at: { type: Sequelize.DATE, allowNull: false },
      submitted_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.createTable('quiz_attempt_answers', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      attempt_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'quiz_attempts', key: 'id' }, onDelete: 'CASCADE' },
      question_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'quiz_questions', key: 'id' }, onDelete: 'RESTRICT' },
      selected_option_ids: { type: Sequelize.JSON, allowNull: false },
      is_correct: { type: Sequelize.BOOLEAN, allowNull: false },
      points_awarded: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addConstraint('quiz_questions', { fields: ['quiz_id', 'position'], type: 'unique', name: 'quiz_questions_position_uq' })
    await queryInterface.addConstraint('quiz_options', { fields: ['question_id', 'position'], type: 'unique', name: 'quiz_options_position_uq' })
    await queryInterface.addConstraint('quiz_attempt_answers', { fields: ['attempt_id', 'question_id'], type: 'unique', name: 'quiz_attempt_answers_question_uq' })
    await queryInterface.addIndex('quizzes', ['course_id', 'is_published'], { name: 'quizzes_course_published_idx' })
    await queryInterface.addIndex('quiz_attempts', ['enrollment_id', 'quiz_id'], { name: 'quiz_attempts_enrollment_idx' })
  },
  async down(queryInterface) {
    await queryInterface.removeIndex('quiz_attempts', 'quiz_attempts_enrollment_idx')
    await queryInterface.removeIndex('quizzes', 'quizzes_course_published_idx')
    await queryInterface.dropTable('quiz_attempt_answers')
    await queryInterface.dropTable('quiz_attempts')
    await queryInterface.dropTable('quiz_options')
    await queryInterface.dropTable('quiz_questions')
    await queryInterface.dropTable('quizzes')
  },
}
