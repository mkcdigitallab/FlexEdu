import { AuthAuditEvent } from '../modules/auth/auth-audit-event.model.js'
import { OneTimeToken } from '../modules/auth/one-time-token.model.js'
import { RefreshToken } from '../modules/auth/refresh-token.model.js'
import { Category } from '../modules/categories/category.model.js'
import { Certificate } from '../modules/certificates/certificate.model.js'
import { Course } from '../modules/courses/course.model.js'
import { CourseReview } from '../modules/course-reviews/course-review.model.js'
import { CourseModule } from '../modules/course-modules/course-module.model.js'
import { Enrollment } from '../modules/enrollments/enrollment.model.js'
import { LiveJoinRequest } from '../modules/live-sessions/live-join-request.model.js'
import { LiveSession } from '../modules/live-sessions/live-session.model.js'
import { Lesson } from '../modules/lessons/lesson.model.js'
import { LessonProgress } from '../modules/lessons/lesson-progress.model.js'
import { LessonResource } from '../modules/lesson-resources/lesson-resource.model.js'
import { Quiz } from '../modules/quizzes/quiz.model.js'
import { QuizQuestion } from '../modules/quizzes/quiz-question.model.js'
import { QuizOption } from '../modules/quizzes/quiz-option.model.js'
import { QuizAttempt } from '../modules/quizzes/quiz-attempt.model.js'
import { QuizAttemptAnswer } from '../modules/quizzes/quiz-attempt-answer.model.js'
import { User } from '../modules/users/user.model.js'
import { sequelize } from './sequelize.js'

let initialized = false

export function initializeModels(): void {
  if (initialized) return

  User.initModel(sequelize)
  RefreshToken.initModel(sequelize)
  OneTimeToken.initModel(sequelize)
  AuthAuditEvent.initModel(sequelize)
  Category.initModel(sequelize)
  Certificate.initModel(sequelize)
  Course.initModel(sequelize)
  CourseReview.initModel(sequelize)
  Quiz.initModel(sequelize)
  QuizQuestion.initModel(sequelize)
  QuizOption.initModel(sequelize)
  QuizAttempt.initModel(sequelize)
  QuizAttemptAnswer.initModel(sequelize)
  CourseModule.initModel(sequelize)
  Enrollment.initModel(sequelize)
  LiveSession.initModel(sequelize)
  LiveJoinRequest.initModel(sequelize)
  Lesson.initModel(sequelize)
  LessonProgress.initModel(sequelize)
  LessonResource.initModel(sequelize)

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

  Enrollment.hasOne(Certificate, { foreignKey: 'enrollmentId', as: 'certificate', onDelete: 'RESTRICT' })
  Certificate.belongsTo(Enrollment, { foreignKey: 'enrollmentId', as: 'enrollment' })
  User.hasMany(Certificate, { foreignKey: 'userId', as: 'certificates', onDelete: 'RESTRICT' })
  Certificate.belongsTo(User, { foreignKey: 'userId', as: 'user' })
  Course.hasMany(Certificate, { foreignKey: 'courseId', as: 'certificates', onDelete: 'RESTRICT' })
  Certificate.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })

  Course.hasMany(Quiz, { foreignKey: 'courseId', as: 'quizzes', onDelete: 'CASCADE' })
  Quiz.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })
  CourseModule.hasMany(Quiz, { foreignKey: 'moduleId', as: 'quizzes', onDelete: 'SET NULL' })
  Quiz.belongsTo(CourseModule, { foreignKey: 'moduleId', as: 'module' })
  Lesson.hasMany(Quiz, { foreignKey: 'lessonId', as: 'quizzes', onDelete: 'SET NULL' })
  Quiz.belongsTo(Lesson, { foreignKey: 'lessonId', as: 'lesson' })
  Quiz.hasMany(QuizQuestion, { foreignKey: 'quizId', as: 'questions', onDelete: 'CASCADE' })
  QuizQuestion.belongsTo(Quiz, { foreignKey: 'quizId', as: 'quiz' })
  QuizQuestion.hasMany(QuizOption, { foreignKey: 'questionId', as: 'options', onDelete: 'CASCADE' })
  QuizOption.belongsTo(QuizQuestion, { foreignKey: 'questionId', as: 'question' })
  Quiz.hasMany(QuizAttempt, { foreignKey: 'quizId', as: 'attempts', onDelete: 'RESTRICT' })
  QuizAttempt.belongsTo(Quiz, { foreignKey: 'quizId', as: 'quiz' })
  Enrollment.hasMany(QuizAttempt, { foreignKey: 'enrollmentId', as: 'quizAttempts', onDelete: 'RESTRICT' })
  QuizAttempt.belongsTo(Enrollment, { foreignKey: 'enrollmentId', as: 'enrollment' })
  QuizAttempt.hasMany(QuizAttemptAnswer, { foreignKey: 'attemptId', as: 'answers', onDelete: 'CASCADE' })
  QuizAttemptAnswer.belongsTo(QuizAttempt, { foreignKey: 'attemptId', as: 'attempt' })
  QuizQuestion.hasMany(QuizAttemptAnswer, { foreignKey: 'questionId', as: 'attemptAnswers', onDelete: 'RESTRICT' })
  QuizAttemptAnswer.belongsTo(QuizQuestion, { foreignKey: 'questionId', as: 'question' })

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

  Category.hasMany(Course, { foreignKey: 'categoryId', as: 'courses', onDelete: 'RESTRICT' })
  Course.belongsTo(Category, { foreignKey: 'categoryId', as: 'categoryRef' })
  Course.hasMany(CourseReview, { foreignKey: 'courseId', as: 'reviews', onDelete: 'CASCADE' })
  CourseReview.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })
  User.hasMany(CourseReview, { foreignKey: 'userId', as: 'courseReviews', onDelete: 'CASCADE' })
  CourseReview.belongsTo(User, { foreignKey: 'userId', as: 'user' })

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
  User.hasMany(LiveJoinRequest, {
    foreignKey: 'userId',
    as: 'liveJoinRequests',
    onDelete: 'CASCADE',
  })
  LiveJoinRequest.belongsTo(User, { foreignKey: 'userId', as: 'user' })
  Course.hasMany(CourseModule, { foreignKey: 'courseId', as: 'modules', onDelete: 'CASCADE' })
  CourseModule.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })
  CourseModule.hasMany(Lesson, { foreignKey: 'moduleId', as: 'lessons', onDelete: 'CASCADE' })
  Lesson.belongsTo(CourseModule, { foreignKey: 'moduleId', as: 'module' })
  Course.hasMany(Lesson, { foreignKey: 'courseId', as: 'lessons', onDelete: 'CASCADE' })
  Lesson.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })
  Enrollment.hasMany(LessonProgress, { foreignKey: 'enrollmentId', as: 'lessonProgress', onDelete: 'CASCADE' })
  LessonProgress.belongsTo(Enrollment, { foreignKey: 'enrollmentId', as: 'enrollment' })
  Lesson.hasMany(LessonProgress, { foreignKey: 'lessonId', as: 'progress', onDelete: 'CASCADE' })
  LessonProgress.belongsTo(Lesson, { foreignKey: 'lessonId', as: 'lesson' })
  Lesson.hasMany(LessonResource, { foreignKey: 'lessonId', as: 'resources', onDelete: 'CASCADE' })
  LessonResource.belongsTo(Lesson, { foreignKey: 'lessonId', as: 'lesson' })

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
  Category,
  Certificate,
  Course,
  CourseModule,
  CourseReview,
  Quiz,
  QuizQuestion,
  QuizOption,
  QuizAttempt,
  QuizAttemptAnswer,
  Enrollment,
  LiveSession,
  LiveJoinRequest,
  Lesson,
  LessonProgress,
  LessonResource,
}
