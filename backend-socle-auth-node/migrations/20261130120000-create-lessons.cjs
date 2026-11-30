'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('lessons', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      course_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'courses', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'RESTRICT',
      },
      title: {
        type: Sequelize.STRING(160),
        allowNull: false,
      },
      description: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      content: {
        type: Sequelize.TEXT('long'),
        allowNull: false,
      },
      video_url: {
        type: Sequelize.STRING(2048),
        allowNull: true,
      },
      duration_minutes: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      position: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      is_published: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    })

    await queryInterface.addIndex('lessons', ['course_id', 'position'], {
      name: 'lessons_course_position_idx',
    })
    await queryInterface.addIndex('lessons', ['course_id', 'is_published'], {
      name: 'lessons_course_published_idx',
    })

    await queryInterface.addConstraint('lesson_progress', {
      fields: ['lesson_id'],
      type: 'foreign key',
      name: 'lesson_progress_lesson_fk',
      references: { table: 'lessons', field: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'RESTRICT',
    })
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('lesson_progress', 'lesson_progress_lesson_fk')
    await queryInterface.dropTable('lessons')
  },
}
