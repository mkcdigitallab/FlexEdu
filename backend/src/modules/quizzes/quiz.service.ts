import { randomUUID } from 'node:crypto'
import { ForbiddenError, NotFoundError } from '../../shared/errors.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { Enrollment } from '../enrollments/enrollment.model.js'
import type { ILessonRepository } from '../lessons/lesson.repository.js'
import type { ILessonProgressRepository } from '../lessons/lesson-progress.repository.js'
import type { CertificateService } from '../certificates/certificate.service.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { Quiz, QuizQuestionRecord } from './quiz.model.js'
import type { IQuizRepository } from './quiz.repository.js'
import type { CreateQuizInput, SubmitQuizAttemptInput, UpdateQuizInput } from './quiz.schema.js'

function safeQuestion(question: QuizQuestionRecord) {
  return {
    id: question.id,
    prompt: question.prompt,
    type: question.type,
    options: question.options.map(({ id, label }) => ({ id, label })),
    ...(question.explanation ? { explanation: question.explanation } : {}),
  }
}

function normalizeQuestions(
  questions: CreateQuizInput['questions'],
): QuizQuestionRecord[] {
  return questions.map((question) => ({
    id: question.id || randomUUID(),
    prompt: question.prompt,
    type: question.type,
    explanation: question.explanation ?? null,
    options: question.options.map((option) => ({
      id: option.id || randomUUID(),
      label: option.label,
      is_correct: option.is_correct,
    })),
  }))
}

export class QuizService {
  constructor(
    private readonly quizRepository: IQuizRepository,
    private readonly courseRepository: ICourseRepository,
    private readonly enrollmentRepository: IEnrollmentRepository,
    private readonly lessonRepository: ILessonRepository,
    private readonly lessonProgressRepository: ILessonProgressRepository,
    private readonly certificateService: CertificateService,
  ) {}

  async listByCourse(courseId: string, requester: RequesterContext) {
    const { canManage } = await this.assertCourseAccess(courseId, requester)
    const quizzes = await this.quizRepository.listByCourse(courseId, !canManage)

    return Promise.all(quizzes.map(async (quiz) => {
      const attempts = requester.role === 'learner'
        ? await this.quizRepository.listAttempts(quiz.id, requester.userId)
        : []
      return {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        question_count: quiz.questions.length,
        passing_score: quiz.passingScore,
        is_published: quiz.isPublished,
        attempts_count: attempts.length,
        best_score: attempts.length ? Math.max(...attempts.map((attempt) => attempt.score)) : null,
      }
    }))
  }

  async show(quizId: string, requester: RequesterContext) {
    const quiz = await this.quizRepository.findById(quizId)
    if (!quiz) throw new NotFoundError('Évaluation introuvable.')
    const { canManage } = await this.assertCourseAccess(quiz.courseId, requester)
    if (!canManage && !quiz.isPublished) throw new NotFoundError('Évaluation introuvable.')

    return {
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      passing_score: quiz.passingScore,
      questions: quiz.questions.map(safeQuestion),
    }
  }

  async create(courseId: string, input: CreateQuizInput, requester: RequesterContext) {
    const { canManage } = await this.assertCourseAccess(courseId, requester)
    if (!canManage) throw new ForbiddenError('Seul le professeur propriétaire ou un administrateur peut créer une évaluation.')

    const quiz = await this.quizRepository.create({
      courseId,
      title: input.title,
      description: input.description ?? null,
      questions: normalizeQuestions(input.questions),
      passingScore: input.passing_score,
      isPublished: input.is_published,
    })
    return this.toManagerJSON(quiz)
  }

  async update(quizId: string, input: UpdateQuizInput, requester: RequesterContext) {
    const quiz = await this.quizRepository.findById(quizId)
    if (!quiz) throw new NotFoundError('Évaluation introuvable.')
    const { canManage } = await this.assertCourseAccess(quiz.courseId, requester)
    if (!canManage) throw new ForbiddenError('Seul le professeur propriétaire ou un administrateur peut modifier cette évaluation.')

    await this.quizRepository.update(quiz, {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.questions !== undefined ? { questions: normalizeQuestions(input.questions) } : {}),
      ...(input.passing_score !== undefined ? { passingScore: input.passing_score } : {}),
      ...(input.is_published !== undefined ? { isPublished: input.is_published } : {}),
    })
    return this.toManagerJSON(quiz)
  }

  async submit(
    quizId: string,
    input: SubmitQuizAttemptInput,
    requester: RequesterContext,
  ) {
    if (requester.role !== 'learner') {
      throw new ForbiddenError('Seuls les apprenants peuvent répondre à une évaluation.')
    }
    const quiz = await this.quizRepository.findById(quizId)
    if (!quiz || !quiz.isPublished) throw new NotFoundError('Évaluation introuvable.')
    const access = await this.assertCourseAccess(quiz.courseId, requester)
    if (!access.enrollment) throw new ForbiddenError('Inscription active requise pour valider cette évaluation.')

    const totalQuestions = quiz.questions.length
    const correctAnswers = quiz.questions.filter((question) => {
      const selected = [...(input.answers[question.id] ?? [])].sort()
      const expected = question.options.filter((option) => option.is_correct).map((option) => option.id).sort()
      return selected.length === expected.length && selected.every((id, index) => id === expected[index])
    }).length
    const score = totalQuestions ? Math.round((correctAnswers / totalQuestions) * 100) : 0
    const passed = score >= quiz.passingScore
    const attempt = await this.quizRepository.createAttempt({
      quizId,
      userId: requester.userId,
      answers: input.answers,
      score,
      passed,
      correctAnswers,
      totalQuestions,
    })
    let certificate: Awaited<ReturnType<CertificateService['issueIfAbsent']>> | null = null
    if (passed) {
      const publishedLessons = await this.lessonRepository.listByCourse(quiz.courseId, true)
      if (publishedLessons.length > 0) {
        const completedLessonIds = await this.lessonProgressRepository.listCompletedLessonIds(access.enrollment.id)
        const allLessonsCompleted = publishedLessons.every((lesson) => completedLessonIds.includes(lesson.id))
        if (allLessonsCompleted) {
          certificate = await this.certificateService.issueIfAbsent(requester.userId, quiz.courseId, attempt.id)
        }
      }
    }

    return {
      attempt_id: attempt.id,
      score,
      passed,
      correct_answers: correctAnswers,
      total_questions: totalQuestions,
      feedback: passed
        ? 'Seuil de réussite atteint. Votre progression est enregistrée.'
        : 'Relisez les notions concernées puis réessayez.',
      certificate: certificate ? { id: certificate.id, issued_at: certificate.issuedAt } : null,
    }
  }

  async listMyAttempts(quizId: string, requester: RequesterContext) {
    if (requester.role !== 'learner') {
      throw new ForbiddenError('Cet historique est réservé à l’apprenant.')
    }
    const quiz = await this.quizRepository.findById(quizId)
    if (!quiz || !quiz.isPublished) throw new NotFoundError('Évaluation introuvable.')
    await this.assertCourseAccess(quiz.courseId, requester)
    const attempts = await this.quizRepository.listAttempts(quizId, requester.userId)
    return attempts.map((attempt) => ({
      id: attempt.id,
      score: attempt.score,
      passed: attempt.passed,
      correct_answers: attempt.correctAnswers,
      total_questions: attempt.totalQuestions,
      submitted_at: attempt.submittedAt,
    }))
  }

  private async assertCourseAccess(courseId: string, requester: RequesterContext): Promise<{ canManage: boolean; enrollment: Enrollment | null }> {
    const course = await this.courseRepository.findById(courseId)
    if (!course) throw new NotFoundError('Formation introuvable.')

    const canManage = requester.role === 'admin' ||
      (requester.role === 'teacher' && course.teacherId === requester.userId)
    if (canManage) return { canManage: true, enrollment: null }

    if (requester.role !== 'learner') {
      throw new ForbiddenError('Accès réservé aux apprenants inscrits ou à l’équipe pédagogique.')
    }

    const enrollment = await this.enrollmentRepository.findByUserAndCourse(requester.userId, courseId)
    if (!enrollment || !['active', 'completed'].includes(enrollment.status)) {
      throw new ForbiddenError('Une inscription active est nécessaire pour accéder à cette évaluation.')
    }
    return { canManage: false, enrollment }
  }

  private toManagerJSON(quiz: Quiz) {
    return {
      id: quiz.id,
      course_id: quiz.courseId,
      title: quiz.title,
      description: quiz.description,
      passing_score: quiz.passingScore,
      is_published: quiz.isPublished,
      question_count: quiz.questions.length,
      questions: quiz.questions,
      created_at: quiz.createdAt,
      updated_at: quiz.updatedAt,
    }
  }
}
