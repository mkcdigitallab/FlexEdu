import { AuthAuditEvent } from '../modules/auth/auth-audit-event.model.js'
import { OneTimeToken } from '../modules/auth/one-time-token.model.js'
import { RefreshToken } from '../modules/auth/refresh-token.model.js'
import { Course } from '../modules/courses/course.model.js'
import { Enrollment } from '../modules/enrollments/enrollment.model.js'
import { LiveSession } from '../modules/live-sessions/live-session.model.js'
import { Lesson } from '../modules/lessons/lesson.model.js'
import { User } from '../modules/users/user.model.js'
import { sequelize } from './sequelize.js'

let initialized = false

export function initializeModels(): void {
  if (initialized) return

  User.initModel(sequelize)
  RefreshToken.initModel(sequelize)
  OneTimeToken.initModel(sequelize)
  AuthAuditEvent.initModel(sequelize)
  Course.initModel(sequelize)
  Enrollment.initModel(sequelize)
  LiveSession.initModel(sequelize)
  Lesson.initModel(sequelize)

  // 2. Associations Auth
  User.hasMany(RefreshToken, {
    foreignKey: 'userId',
    as: 'refreshTokens',
    onDelete: 'CASCADE',
  })
  RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' })
  RefreshToken.belongsTo(RefreshToken, {
    foreignKey: 'replacedById',
    as: 'replacement',
  })

  User.hasMany(OneTimeToken, {
    foreignKey: 'userId',
    as: 'oneTimeTokens',
    onDelete: 'CASCADE',
  })
  OneTimeToken.belongsTo(User, { foreignKey: 'userId', as: 'user' })

  User.hasMany(AuthAuditEvent, {
    foreignKey: 'userId',
    as: 'authAuditEvents',
    onDelete: 'SET NULL',
  })
  AuthAuditEvent.belongsTo(User, { foreignKey: 'userId', as: 'user' })

  User.hasMany(Course, {
    foreignKey: 'teacherId',
    as: 'courses',
    onDelete: 'RESTRICT',
  })
  Course.belongsTo(User, { foreignKey: 'teacherId', as: 'teacher' })
  User.belongsToMany(Course, {
    through: Enrollment,
    foreignKey: 'userId',
    otherKey: 'courseId',
    as: 'enrolledCourses',
  })
  Course.belongsToMany(User, {
    through: Enrollment,
    foreignKey: 'courseId',
    otherKey: 'userId',
    as: 'students',
  })

  User.hasMany(Enrollment, {
    foreignKey: 'userId',
    as: 'enrollments',
    onDelete: 'RESTRICT',
  })
  Enrollment.belongsTo(User, { foreignKey: 'userId', as: 'user' })

  Course.hasMany(Enrollment, {
    foreignKey: 'courseId',
    as: 'enrollments',
    onDelete: 'RESTRICT',
  })
  Enrollment.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })

  Course.hasMany(LiveSession, {
    foreignKey: 'courseId',
    as: 'liveSessions',
    onDelete: 'CASCADE',
  })
  LiveSession.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })
  Course.hasMany(Lesson, { foreignKey: 'courseId', as: 'lessons', onDelete: 'CASCADE' })
  Lesson.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })

  User.hasMany(LiveSession, {
    foreignKey: 'teacherId',
    as: 'liveSessions',
    onDelete: 'RESTRICT',
  })
  LiveSession.belongsTo(User, { foreignKey: 'teacherId', as: 'teacher' })

  initialized = true
}

export const Models = {
  User,
  RefreshToken,
  OneTimeToken,
  AuthAuditEvent,
  Course,
  Enrollment,
  LiveSession,
  Lesson,
}
