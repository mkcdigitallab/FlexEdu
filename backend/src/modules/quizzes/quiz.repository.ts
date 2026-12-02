import { Quiz, QuizQuestionRecord } from './quiz.model.js'
import { QuizAttempt } from './quiz-attempt.model.js'

export interface CreateQuizRecord {
  courseId: string
  title: string
  description?: string | null
  questions: QuizQuestionRecord[]
  passingScore: number
  isPublished: boolean
}

export interface UpdateQuizRecord {
  title?: string
  description?: string | null
  questions?: QuizQuestionRecord[]
  passingScore?: number
  isPublished?: boolean
}

export interface CreateQuizAttemptRecord {
  quizId: string
  userId: string
  answers: Record<string, string[]>
  score: number
  passed: boolean
  correctAnswers: number
  totalQuestions: number
}

export interface IQuizRepository {
  listByCourse(courseId: string, publishedOnly: boolean): Promise<Quiz[]>
  findById(id: string): Promise<Quiz | null>
  create(data: CreateQuizRecord): Promise<Quiz>
  update(quiz: Quiz, data: UpdateQuizRecord): Promise<Quiz>
  createAttempt(data: CreateQuizAttemptRecord): Promise<QuizAttempt>
  listAttempts(quizId: string, userId: string): Promise<QuizAttempt[]>
}

export class QuizRepository implements IQuizRepository {
  listByCourse(courseId: string, publishedOnly: boolean): Promise<Quiz[]> {
    return Quiz.findAll({
      where: { courseId, ...(publishedOnly ? { isPublished: true } : {}) },
      order: [['createdAt', 'ASC'], ['id', 'ASC']],
    })
  }

  findById(id: string): Promise<Quiz | null> {
    return Quiz.findByPk(id)
  }

  create(data: CreateQuizRecord): Promise<Quiz> {
    return Quiz.create(data)
  }

  update(quiz: Quiz, data: UpdateQuizRecord): Promise<Quiz> {
    return quiz.update(data)
  }

  createAttempt(data: CreateQuizAttemptRecord): Promise<QuizAttempt> {
    return QuizAttempt.create(data)
  }

  listAttempts(quizId: string, userId: string): Promise<QuizAttempt[]> {
    return QuizAttempt.findAll({
      where: { quizId, userId },
      order: [['submittedAt', 'DESC']],
      limit: 50,
    })
  }
}
