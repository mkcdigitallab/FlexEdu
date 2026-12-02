import { randomUUID } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { Quiz } from './quiz.model.js'
import type { IQuizRepository } from './quiz.repository.js'
import { QuizService } from './quiz.service.js'
import type { Enrollment } from '../enrollments/enrollment.model.js'
import type { Course } from '../courses/course.model.js'
import type { ILessonRepository } from '../lessons/lesson.repository.js'
import type { Lesson } from '../lessons/lesson.model.js'
import type { ILessonProgressRepository } from '../lessons/lesson-progress.repository.js'
import type { CertificateService } from '../certificates/certificate.service.js'

describe('QuizService', () => {
  const userId = randomUUID()
  const teacherId = randomUUID()
  const courseId = randomUUID()
  const quizId = randomUUID()
  const quiz = {
    id: quizId,
    courseId,
    title: 'Les bases du web',
    description: null,
    passingScore: 70,
    isPublished: true,
    questions: [
      {
        id: 'q1',
        prompt: 'Quel langage structure une page web ?',
        type: 'single_choice' as const,
        options: [
          { id: 'html', label: 'HTML', is_correct: true },
          { id: 'css', label: 'CSS', is_correct: false },
        ],
      },
      {
        id: 'q2',
        prompt: 'Quels protocoles sont utilisés sur le web ?',
        type: 'multiple_choice' as const,
        options: [
          { id: 'http', label: 'HTTP', is_correct: true },
          { id: 'https', label: 'HTTPS', is_correct: true },
          { id: 'smtp', label: 'SMTP', is_correct: false },
        ],
      },
    ],
  } as Quiz
  const course = { id: courseId, teacherId, status: 'published' } as Course
  const learner: RequesterContext = { userId, role: 'learner' }

  let quizRepository: IQuizRepository
  let courseRepository: ICourseRepository
  let enrollmentRepository: IEnrollmentRepository
  let lessonRepository: ILessonRepository
  let lessonProgressRepository: ILessonProgressRepository
  let certificateService: CertificateService
  let service: QuizService

  beforeEach(() => {
    quizRepository = {
      listByCourse: vi.fn(async () => [quiz]),
      findById: vi.fn(async () => quiz),
      create: vi.fn(async () => quiz),
      update: vi.fn(async () => quiz),
      createAttempt: vi.fn(async () => ({
        id: randomUUID(),
        submittedAt: new Date(),
      } as never)),
      listAttempts: vi.fn(async () => []),
    }
    courseRepository = {
      list: vi.fn(async () => ({ rows: [], count: 0 })),
      listByTeacher: vi.fn(async () => ({ rows: [], count: 0 })),
      create: vi.fn(async () => course),
      findById: vi.fn(async () => course),
      update: vi.fn(async () => course),
    }
    enrollmentRepository = {
      findByUserAndCourse: vi.fn(async () => ({ id: randomUUID(), status: 'active' } as Enrollment)),
      create: vi.fn(async () => ({ id: randomUUID() } as Enrollment)),
      updateStatus: vi.fn(async () => null),
      createManyForCourse: vi.fn(async () => ({ status: 'created' as const, count: 0 })),
      listByUser: vi.fn(async () => ({ rows: [], count: 0 })),
    }
    lessonRepository = {
      listByCourse: vi.fn(async () => []),
      findById: vi.fn(async () => null),
      create: vi.fn(async () => ({ id: randomUUID() } as Lesson)),
      update: vi.fn(async () => ({ id: randomUUID() } as Lesson)),
      delete: vi.fn(async () => undefined),
    }
    lessonProgressRepository = {
      listCompletedLessonIds: vi.fn(async () => []),
      markCompleted: vi.fn(async () => undefined),
    }
    certificateService = {
      issueIfAbsent: vi.fn(async () => null),
    } as unknown as CertificateService
    service = new QuizService(
      quizRepository,
      courseRepository,
      enrollmentRepository,
      lessonRepository,
      lessonProgressRepository,
      certificateService,
    )
  })

  it('corrige les réponses côté serveur et enregistre la tentative', async () => {
    const result = await service.submit(quizId, {
      answers: { q1: ['html'], q2: ['https', 'http'] },
    }, learner)

    expect(result).toMatchObject({
      score: 100,
      passed: true,
      correct_answers: 2,
      total_questions: 2,
    })
    expect(quizRepository.createAttempt).toHaveBeenCalledWith(expect.objectContaining({
      quizId,
      userId,
      score: 100,
      passed: true,
    }))
  })

  it('ne révèle jamais les bonnes réponses dans le détail apprenant', async () => {
    const result = await service.show(quizId, learner)
    expect(result.questions[0]?.options[0]).toEqual({ id: 'html', label: 'HTML' })
    expect(result.questions[0]?.options[0]).not.toHaveProperty('is_correct')
  })

  it('délivre un certificat après réussite lorsque toutes les leçons publiées sont terminées', async () => {
    const lessonId = randomUUID()
    enrollmentRepository.findByUserAndCourse = vi.fn(async () => ({ id: randomUUID(), status: 'active' } as Enrollment))
    lessonRepository.listByCourse = vi.fn(async () => [{ id: lessonId } as Lesson])
    lessonProgressRepository.listCompletedLessonIds = vi.fn(async () => [lessonId])
    certificateService.issueIfAbsent = vi.fn(async () => ({
      id: randomUUID(),
      issuedAt: new Date(),
    } as never))

    const result = await service.submit(quizId, {
      answers: { q1: ['html'], q2: ['http', 'https'] },
    }, learner)

    expect(result.certificate).toMatchObject({ id: expect.any(String) })
    expect(certificateService.issueIfAbsent).toHaveBeenCalledWith(
      userId,
      courseId,
      expect.any(String),
    )
  })

  it('refuse une tentative sans inscription active', async () => {
    enrollmentRepository.findByUserAndCourse = vi.fn(async () => null)
    await expect(service.submit(quizId, { answers: { q1: ['html'], q2: ['http', 'https'] } }, learner))
      .rejects.toMatchObject({ status: 403 })
    expect(quizRepository.createAttempt).not.toHaveBeenCalled()
  })
})
