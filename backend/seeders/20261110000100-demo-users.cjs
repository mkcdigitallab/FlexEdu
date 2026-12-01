'use strict'

const bcrypt = require('bcryptjs')
const { randomUUID } = require('node:crypto')

module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Les seeders de démonstration sont interdits en production.')
    }
    const defaultPassword = process.env.SEED_DEFAULT_PASSWORD
    if (!defaultPassword || defaultPassword.length < 12) {
      throw new Error('Définissez SEED_DEFAULT_PASSWORD (12 caractères minimum) pour les comptes de démonstration.')
    }
    const now = new Date()
    const passwordHash = await bcrypt.hash(defaultPassword, 12)
    const demoUsers = [
      {
        id: randomUUID(),
        name: 'Administrateur Démo',
        email: 'admin@cours-alygne.test',
        password_hash: passwordHash,
        role: 'admin',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Professeur Démo',
        email: 'teacher@cours-alygne.test',
        password_hash: passwordHash,
        role: 'teacher',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Apprenant Démo',
        email: 'learner@cours-alygne.test',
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
      },
    ]
    const demoEmails = demoUsers.map(({ email }) => email)
    const [existingUsers] = await queryInterface.sequelize.query(
      'SELECT email FROM users WHERE email IN (:emails)',
      { replacements: { emails: demoEmails } },
    )
    const existingEmails = new Set(existingUsers.map(({ email }) => email))
    const missingUsers = demoUsers.filter(({ email }) => !existingEmails.has(email))

    if (missingUsers.length > 0) {
      await queryInterface.bulkInsert('users', missingUsers)
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', {
      email: [
        'admin@cours-alygne.test',
        'teacher@cours-alygne.test',
        'learner@cours-alygne.test',
      ],
    })
  },
}
