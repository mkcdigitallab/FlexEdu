'use strict'

const bcrypt = require('bcryptjs')

const students = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    name: 'Étudiant Démo 1',
    email: 'course-student-1@cours-alygne.test',
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    name: 'Étudiant Démo 2',
    email: 'course-student-2@cours-alygne.test',
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    name: 'Étudiant Démo 3',
    email: 'course-student-3@cours-alygne.test',
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    name: 'Étudiant Démo 4',
    email: 'course-student-4@cours-alygne.test',
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    name: 'Étudiant Démo 5',
    email: 'course-student-5@cours-alygne.test',
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    name: 'Étudiant Démo 5',
    email: 'course-student-5@cours-alygne.test',
  },
]

module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV === 'production') throw new Error('Les seeders de démonstration sont interdits en production.')
    const defaultPassword = process.env.SEED_DEFAULT_PASSWORD
    if (!defaultPassword || defaultPassword.length < 12) throw new Error('Définissez SEED_DEFAULT_PASSWORD (12 caractères minimum).')
    const [existingUsers] = await queryInterface.sequelize.query(
      'SELECT email FROM users WHERE email IN (:emails)',
      { replacements: { emails: students.map(({ email }) => email) } },
    )
    const existingEmails = new Set(existingUsers.map(({ email }) => email))
    const now = new Date()
    const passwordHash = await bcrypt.hash(defaultPassword, 12)
    const missingStudents = students
      .filter(({ email }) => !existingEmails.has(email))
      .map((student) => ({
        ...student,
        password_hash: passwordHash,
        role: 'learner',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      }))

    if (missingStudents.length > 0) {
      await queryInterface.bulkInsert('users', missingStudents)
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', {
      email: students.map(({ email }) => email),
    })
  },
}
