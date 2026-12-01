'use strict'

module.exports = {
  async up(queryInterface) {
    // Normalise les anciennes positions avant d'ajouter la contrainte unique.
    await queryInterface.sequelize.query(`
      UPDATE lessons AS lesson
      JOIN (
        SELECT id, ROW_NUMBER() OVER (
          PARTITION BY course_id ORDER BY position ASC, created_at ASC, id ASC
        ) AS next_position
        FROM lessons
      ) AS ordered_lessons ON ordered_lessons.id = lesson.id
      SET lesson.position = ordered_lessons.next_position
    `)
    await queryInterface.addIndex('lessons', ['course_id', 'position'], {
      unique: true,
      name: 'lessons_course_position_uq',
    })
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('lessons', 'lessons_course_position_uq')
  },
}
