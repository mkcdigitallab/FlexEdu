import { AuthAuditEvent } from '../modules/auth/auth-audit-event.model.js'
import { OneTimeToken } from '../modules/auth/one-time-token.model.js'
import { RefreshToken } from '../modules/auth/refresh-token.model.js'
import { Course } from '../modules/courses/course.model.js'
import { Enrollment } from '../modules/enrollments/enrollment.model.js'
import { LiveEngagementEvent } from '../modules/live-sessions/live-engagement-event.model.js'
import { LiveJoinRequest } from '../modules/live-sessions/live-join-request.model.js'
import { LiveSession } from '../modules/live-sessions/live-session.model.js'
import { Lesson } from '../modules/lessons/lesson.model.js'
import { LessonProgress } from '../modules/lessons/lesson-progress.model.js'
import { Quiz } from '../modules/quizzes/quiz.model.js'
import { QuizAttempt } from '../modules/quizzes/quiz-attempt.model.js'
import { Certificate } from '../modules/certificates/certificate.model.js'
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
  LiveJoinRequest.initModel(sequelize)
  LiveEngagementEvent.initModel(sequelize)
  Lesson.initModel(sequelize)
  LessonProgress.initModel(sequelize)
  Quiz.initModel(sequelize)
  QuizAttempt.initModel(sequelize)
  Certificate.initModel(sequelize)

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
  LiveSession.hasMany(LiveJoinRequest, {
    foreignKey: 'liveSessionId',
    as: 'joinRequests',
    onDelete: 'CASCADE',
  })
  LiveJoinRequest.belongsTo(LiveSession, { foreignKey: 'liveSessionId', as: 'liveSession' })
  LiveSession.hasMany(LiveEngagementEvent, { foreignKey: 'liveSessionId', as: 'engagementEvents', onDelete: 'CASCADE' })
  LiveEngagementEvent.belongsTo(LiveSession, { foreignKey: 'liveSessionId', as: 'liveSession' })
  User.hasMany(LiveJoinRequest, {
    foreignKey: 'userId',
    as: 'liveJoinRequests',
    onDelete: 'CASCADE',
  })
  LiveJoinRequest.belongsTo(User, { foreignKey: 'userId', as: 'user' })
  Course.hasMany(Lesson, { foreignKey: 'courseId', as: 'lessons', onDelete: 'CASCADE' })
  Lesson.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })
  Enrollment.hasMany(LessonProgress, { foreignKey: 'enrollmentId', as: 'lessonProgress', onDelete: 'CASCADE' })
  LessonProgress.belongsTo(Enrollment, { foreignKey: 'enrollmentId', as: 'enrollment' })
  Lesson.hasMany(LessonProgress, { foreignKey: 'lessonId', as: 'progress', onDelete: 'CASCADE' })
  LessonProgress.belongsTo(Lesson, { foreignKey: 'lessonId', as: 'lesson' })

  Course.hasMany(Quiz, { foreignKey: 'courseId', as: 'quizzes', onDelete: 'CASCADE' })
  Quiz.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })
  Quiz.hasMany(QuizAttempt, { foreignKey: 'quizId', as: 'attempts', onDelete: 'CASCADE' })
  QuizAttempt.belongsTo(Quiz, { foreignKey: 'quizId', as: 'quiz' })
  User.hasMany(QuizAttempt, { foreignKey: 'userId', as: 'quizAttempts', onDelete: 'CASCADE' })
  QuizAttempt.belongsTo(User, { foreignKey: 'userId', as: 'user' })
  User.hasMany(Certificate, { foreignKey: 'userId', as: 'certificates', onDelete: 'CASCADE' })
  Certificate.belongsTo(User, { foreignKey: 'userId', as: 'user' })
  Course.hasMany(Certificate, { foreignKey: 'courseId', as: 'certificates', onDelete: 'CASCADE' })
  Certificate.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })
  QuizAttempt.hasOne(Certificate, { foreignKey: 'quizAttemptId', as: 'certificate' })
  Certificate.belongsTo(QuizAttempt, { foreignKey: 'quizAttemptId', as: 'quizAttempt' })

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
  LiveJoinRequest,
  LiveEngagementEvent,
  Lesson,
  LessonProgress,
  Quiz,
  QuizAttempt,
  Certificate,
}
