import { Op } from 'sequelize'
import { sequelize } from '../../database/sequelize.js'
import { CourseModule } from '../course-modules/course-module.model.js'
import { Lesson } from '../lessons/lesson.model.js'
import { LessonProgress } from '../lessons/lesson-progress.model.js'
import { Enrollment } from '../enrollments/enrollment.model.js'
import { Quiz } from './quiz.model.js'
import { QuizQuestion } from './quiz-question.model.js'
import { QuizOption } from './quiz-option.model.js'
import { QuizAttempt } from './quiz-attempt.model.js'
import { QuizAttemptAnswer } from './quiz-attempt-answer.model.js'

export interface QuizQuestionInput { type: 'single' | 'multiple' | 'true_false'; prompt: string; explanation?: string | null; points: number; options: Array<{ label: string; is_correct: boolean }> }
export interface QuizInput { title: string; module_id?: string | null; lesson_id?: string | null; passing_score: number; max_attempts?: number | null; time_limit_minutes?: number | null; shuffle_questions: boolean; is_published: boolean; questions: QuizQuestionInput[] }
export interface IQuizGate { hasPassedQuizForLesson(lessonId: string, enrollmentId: string): Promise<boolean> }
export interface IQuizRepository extends IQuizGate {
  create(courseId: string, input: QuizInput): Promise<Quiz>
  list(courseId: string, publishedOnly: boolean): Promise<Quiz[]>
  findById(id: string): Promise<Quiz | null>
  update(quiz: Quiz, data: Partial<Quiz>): Promise<Quiz>
  replaceQuestions(quiz: Quiz, questions: QuizQuestionInput[]): Promise<Quiz>
  delete(quiz: Quiz): Promise<void>
  countAttempts(quizId: string, enrollmentId: string): Promise<number>
  createAttempt(quizId: string, enrollmentId: string, maxAttempts?: number | null): Promise<QuizAttempt>
  findAttempt(id: string): Promise<QuizAttempt | null>
  listAttempts(quizId: string, enrollmentId: string): Promise<QuizAttempt[]>
  hasPassedQuizForLesson(lessonId: string, enrollmentId: string): Promise<boolean>
  hasAttempts(quizId: string): Promise<boolean>
  canStartAttempt(quizId: string, enrollmentId: string): Promise<boolean>
  hasPassedRequiredQuiz(enrollmentId: string, courseId: string, lessonId: string, moduleId: string): Promise<boolean>
  listResults(enrollmentId: string, courseId: string): Promise<Array<{ quiz_id: string; quiz_title: string; lesson_id: string | null; module_id: string | null; score: number | null; passed: boolean | null; submitted_at: Date | null }>>
  submitAttempt(attempt: QuizAttempt, answers: Array<{ question_id: string; option_ids: string[] }>): Promise<{ score: number; passed: boolean; results: Array<{ question_id: string; selected_option_ids: string[]; correct_option_ids: string[]; is_correct: boolean; points_awarded: number; explanation: string | null }> }>
}
const includeQuestions = [{ model: QuizQuestion, as: 'questions', include: [{ model: QuizOption, as: 'options' }] }]
export class QuizRepository implements IQuizRepository {
  async create(courseId: string, input: QuizInput): Promise<Quiz> {
    return sequelize.transaction(async (transaction) => {
      if (input.module_id && !(await CourseModule.findOne({ where: { id: input.module_id, courseId }, transaction }))) throw new Error('MODULE_NOT_IN_COURSE')
      if (input.lesson_id && !(await Lesson.findOne({ where: { id: input.lesson_id, courseId }, transaction }))) throw new Error('LESSON_NOT_IN_COURSE')
      if (input.module_id && input.lesson_id) throw new Error('QUIZ_TARGET_CONFLICT')
      const quiz = await Quiz.create({ courseId, moduleId: input.module_id ?? null, lessonId: input.lesson_id ?? null, title: input.title, passingScore: input.passing_score, maxAttempts: input.max_attempts ?? null, timeLimitMinutes: input.time_limit_minutes ?? null, shuffleQuestions: input.shuffle_questions, isPublished: input.is_published }, { transaction })
      await this.insertQuestions(quiz.id, input.questions, transaction)
      return (await Quiz.findByPk(quiz.id, { include: includeQuestions, transaction }))!
    })
  }
  list(courseId: string, publishedOnly: boolean) { return Quiz.findAll({ where: { courseId, ...(publishedOnly ? { isPublished: true } : {}) }, include: includeQuestions, order: [['createdAt', 'ASC']] }) }
  findById(id: string) { return Quiz.findByPk(id, { include: includeQuestions }) }
  update(quiz: Quiz, data: Partial<Quiz>) { return quiz.update(data) }
  async replaceQuestions(quiz: Quiz, questions: QuizQuestionInput[]) { return sequelize.transaction(async (transaction) => { await QuizQuestion.destroy({ where: { quizId: quiz.id }, transaction }); await this.insertQuestions(quiz.id, questions, transaction); return (await Quiz.findByPk(quiz.id, { include: includeQuestions, transaction }))! }) }
  async delete(quiz: Quiz) { await quiz.destroy() }
  async hasAttempts(quizId: string) { return (await QuizAttempt.count({ where: { quizId } })) > 0 }
  async hasPassedQuizForLesson(lessonId: string, enrollmentId: string): Promise<boolean> {
    const quizzes = await Quiz.findAll({ where: { lessonId, isPublished: true }, attributes: ['id'] })
    if (quizzes.length === 0) return true
    const passed = await QuizAttempt.findAll({ where: { enrollmentId, quizId: { [Op.in]: quizzes.map((quiz) => quiz.id) }, passed: true }, attributes: ['quizId'], group: ['quizId'], raw: true }) as unknown as Array<{ quizId: string }>
    return new Set(passed.map((row) => row.quizId)).size === quizzes.length
  }
  countAttempts(quizId: string, enrollmentId: string) { return QuizAttempt.count({ where: { quizId, enrollmentId } }) }
  async createAttempt(quizId: string, enrollmentId: string, maxAttempts?: number | null) {
    return sequelize.transaction(async (transaction) => {
      const quiz = await Quiz.findByPk(quizId, { transaction, lock: transaction.LOCK.UPDATE })
      if (!quiz) throw new Error('QUIZ_NOT_FOUND')
      const count = await QuizAttempt.count({ where: { quizId, enrollmentId }, transaction })
      if (maxAttempts !== null && maxAttempts !== undefined && count >= maxAttempts) throw new Error('MAX_ATTEMPTS_REACHED')
      return QuizAttempt.create({ quizId, enrollmentId, startedAt: new Date() }, { transaction })
    })
  }
  findAttempt(id: string) { return QuizAttempt.findByPk(id, { include: [{ model: Quiz, as: 'quiz', include: includeQuestions }, { model: Enrollment, as: 'enrollment' }] }) }
  listAttempts(quizId: string, enrollmentId: string) { return QuizAttempt.findAll({ where: { quizId, enrollmentId }, order: [['startedAt', 'DESC']] }) }
  async listResults(enrollmentId: string, courseId: string) {
    const attempts = await QuizAttempt.findAll({ where: { enrollmentId }, attributes: ['quizId', 'score', 'passed', 'submittedAt'], include: [{ model: Quiz, as: 'quiz', required: true, where: { courseId }, attributes: ['id', 'title', 'lessonId', 'moduleId'] }], order: [['startedAt', 'DESC']] })
    return attempts.map((attempt) => {
      const quiz = attempt.quiz as Quiz
      return { quiz_id: quiz.id, quiz_title: quiz.title, lesson_id: quiz.lessonId, module_id: quiz.moduleId, score: attempt.score, passed: attempt.passed, submitted_at: attempt.submittedAt }
    })
  }
  async canStartAttempt(quizId: string, enrollmentId: string): Promise<boolean> {
    const [quiz, enrollment] = await Promise.all([Quiz.findByPk(quizId), Enrollment.findByPk(enrollmentId)])
    if (!quiz || !enrollment) return false
    const completedRows = await LessonProgress.findAll({ where: { enrollmentId, completed: true }, attributes: ['lessonId'] })
    const completed = new Set(completedRows.map((row) => row.lessonId))
    if (quiz.lessonId) {
      const lessons = await Lesson.findAll({ where: { courseId: enrollment.courseId, isPublished: true }, order: [['position', 'ASC']], attributes: ['id'] })
      const nextIndex = lessons.findIndex((lesson) => !completed.has(lesson.id))
      const quizIndex = lessons.findIndex((lesson) => lesson.id === quiz.lessonId)
      return quizIndex >= 0 && (nextIndex === -1 || quizIndex <= nextIndex)
    }
    const targetLessons = await Lesson.findAll({ where: { courseId: enrollment.courseId, isPublished: true, ...(quiz.moduleId ? { moduleId: quiz.moduleId } : {}) }, attributes: ['id'], order: [['position', 'ASC']] })
    if (targetLessons.length === 0) return false
    const incomplete = targetLessons.filter((lesson) => !completed.has(lesson.id))
    return incomplete.length === 0 || (incomplete.length === 1 && incomplete[0]?.id === targetLessons[targetLessons.length - 1]?.id)
  }

  async hasPassedRequiredQuiz(enrollmentId: string, courseId: string, lessonId: string, moduleId: string): Promise<boolean> {
    const lesson = await Lesson.findByPk(lessonId, { attributes: ['id', 'position', 'moduleId'] })
    if (!lesson) return false
    const required = await Quiz.findAll({ where: { courseId, isPublished: true, [Op.or]: [{ lessonId }] }, attributes: ['id'] })
    const laterLessons = await Lesson.count({ where: { moduleId, isPublished: true, position: { [Op.gt]: lesson.position } } })
    if (laterLessons === 0) {
      const moduleQuizzes = await Quiz.findAll({ where: { courseId, moduleId, isPublished: true }, attributes: ['id'] })
      required.push(...moduleQuizzes.filter((quiz) => !required.some((item) => item.id === quiz.id)))
    }
    if (required.length === 0) return true
    const passed = await QuizAttempt.findAll({ where: { enrollmentId, quizId: { [Op.in]: required.map((quiz) => quiz.id) }, passed: true }, attributes: ['quizId'] })
    const passedIds = new Set(passed.map((attempt) => attempt.quizId))
    return required.every((quiz) => passedIds.has(quiz.id))
  }

  async submitAttempt(attempt: QuizAttempt, answers: Array<{ question_id: string; option_ids: string[] }>) {
    return sequelize.transaction(async (transaction) => {
      const locked = await QuizAttempt.findByPk(attempt.id, { transaction, lock: transaction.LOCK.UPDATE, include: [{ model: Quiz, as: 'quiz', include: includeQuestions }] })
      if (!locked || locked.submittedAt || !locked.quiz) throw new Error('ATTEMPT_ALREADY_SUBMITTED')
      const questions = (locked.quiz as Quiz & { questions?: Array<QuizQuestion & { options?: QuizOption[] }> }).questions ?? []
      const answerMap = new Map(answers.map((answer) => [answer.question_id, answer.option_ids]))
      if (answerMap.size !== answers.length || answers.some((answer) => !questions.some((question) => question.id === answer.question_id))) throw new Error('INVALID_ANSWERS')
      let totalPoints = 0, awardedPoints = 0
      const results = []
      for (const question of questions) {
        totalPoints += question.points
        const selected = [...new Set(answerMap.get(question.id) ?? [])].sort()
        const options = question.options ?? []
        if (selected.some((id) => !options.some((option) => option.id === id))) throw new Error('INVALID_ANSWERS')
        const correct = options.filter((option) => option.isCorrect).map((option) => option.id).sort()
        const isCorrect = selected.length === correct.length && selected.every((id, index) => id === correct[index])
        const pointsAwarded = isCorrect ? question.points : 0
        awardedPoints += pointsAwarded
        results.push({ question_id: question.id, selected_option_ids: selected, correct_option_ids: correct, is_correct: isCorrect, points_awarded: pointsAwarded, explanation: question.explanation ?? null })
        await QuizAttemptAnswer.create({ attemptId: locked.id, questionId: question.id, selectedOptionIds: selected, isCorrect, pointsAwarded }, { transaction })
      }
      const score = totalPoints ? Math.round((awardedPoints / totalPoints) * 100) : 0
      const passed = score >= locked.quiz.passingScore
      await locked.update({ score, passed, submittedAt: new Date() }, { transaction })
      return { score, passed, results }
    })
  }
  private async insertQuestions(quizId: string, questions: QuizQuestionInput[], transaction: import('sequelize').Transaction) {
    for (let index = 0; index < questions.length; index++) {
      const input = questions[index]!
      const question = await QuizQuestion.create({ quizId, type: input.type, prompt: input.prompt, explanation: input.explanation ?? null, points: input.points, position: index + 1 }, { transaction })
      await QuizOption.bulkCreate(input.options.map((option, optionIndex) => ({ questionId: question.id, label: option.label, isCorrect: option.is_correct, position: optionIndex + 1 })), { transaction })
    }
  }
}
