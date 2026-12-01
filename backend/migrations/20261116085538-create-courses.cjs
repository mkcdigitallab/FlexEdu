'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('courses', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      teacher_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onDelete: 'RESTRICT',
        onUpdate: 'RESTRICT',
      },
      title: {
        type: Sequelize.STRING(64),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      level: {
        type: Sequelize.ENUM('beginner', 'intermediate', 'advanced'),
        allowNull: true,
        defaultValue: 'beginner',
      },
      status: {
        type: Sequelize.ENUM('draft', 'published', 'archived'),
        allowNull: true,
        defaultValue: 'draft',
      },
      published_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

    await queryInterface.addIndex('courses', ['teacher_id'], {
      name: 'courses_teacher_id_idx',
    });

    await queryInterface.addIndex('courses', ['title'], {
      name: 'courses_title_idx',
    });

    await queryInterface.addIndex('courses', ['status', 'level'], {
      name: 'courses_status_level_idx',
    });

    await queryInterface.addIndex('courses', ['status', 'published_at'], {
      name: 'courses_status_published_at_idx',
    });
  },

  async down(queryInterface, Sequelize) {
    // La suppression de la table supprime automatiquement ses index associés
    await queryInterface.dropTable('courses');
  },
};
