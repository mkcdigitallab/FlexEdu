import { randomInt } from 'node:crypto'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../shared/errors.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { Quiz } from './quiz.model.js'
import type { IQuizRepository, QuizInput, QuizQuestionInput } from './quiz.repository.js'
import type { CreateQuizBody, UpdateQuizBody } from './quiz.schema.js'

function safeQuiz(quiz: Quiz, includeAnswers: boolean) {
  const plain = quiz.get({ plain: true }) as Quiz & { questions?: Array<Record<string, unknown>> }
  const questions = [...(plain.questions ?? [])]
  if (!includeAnswers && plain.shuffleQuestions) {
    for (let index = questions.length - 1; index > 0; index--) {
      const target = randomInt(index + 1)
      ;[questions[index], questions[target]] = [questions[target]!, questions[index]!]
    }
  }
  return { ...plain, questions: questions.map((question) => ({ ...question, options: ((question.options as Array<Record<string, unknown>> | undefined) ?? []).map((option) => { const { isCorrect, is_correct, ...safe } = option; return includeAnswers ? { ...safe, is_correct: isCorrect ?? is_correct } : safe }) })) }
}

export class QuizService {
  constructor(private readonly quizzes: IQuizRepository, private readonly courses: ICourseRepository, private readonly enrollments: IEnrollmentRepository) {}
  private async assertManager(courseId: string, requester: RequesterContext) {
    const course = await this.courses.findById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    if (requester.role !== 'admin' && !(requester.role === 'teacher' && requester.userId === course.teacherId)) throw new ForbiddenError('Seul le formateur propriétaire ou un administrateur peut gérer les quiz.')
  }
  private async access(quiz: Quiz, requester?: RequesterContext) {
    const course = await this.courses.findById(quiz.courseId)
    if (!course || course.status !== 'published' && requester?.role !== 'admin' && requester?.userId !== course.teacherId) throw new NotFoundError('Quiz introuvable.')
    const manager = requester?.role === 'admin' || requester?.role === 'teacher' && requester.userId === course.teacherId
    if (manager) return { manager, enrollment: null }
    if (!requester || requester.role !== 'learner' || !quiz.isPublished || course.status !== 'published') throw new NotFoundError('Quiz introuvable.')
    const enrollment = await this.enrollments.findByUserAndCourse(requester.userId, course.id)
    if (!enrollment || !['active','completed'].includes(enrollment.status)) throw new ForbiddenError('Une inscription active est nécessaire pour consulter ce quiz.')
    return { manager: false, enrollment }
  }
  async create(courseId: string, input: CreateQuizBody, requester: RequesterContext) {
    await this.assertManager(courseId, requester)
    try { return safeQuiz(await this.quizzes.create(courseId, input as QuizInput), true) } catch (error) {
      if (error instanceof Error && error.message === 'MODULE_NOT_IN_COURSE') throw new ValidationError('Le module ne correspond pas à ce cours.')
      if (error instanceof Error && error.message === 'LESSON_NOT_IN_COURSE') throw new ValidationError('La leçon ne correspond pas à ce cours.')
      if (error instanceof Error && error.message === 'QUIZ_TARGET_CONFLICT') throw new ValidationError('Un quiz ne peut être rattaché qu’à un module ou une leçon.')
      throw error
    }
  }
  async list(courseId: string, requester?: RequesterContext) {
    const course = await this.courses.findById(courseId)
    if (!course || course.status !== 'published' && requester?.role !== 'admin' && requester?.userId !== course.teacherId) throw new NotFoundError('Cours introuvable.')
    const manager = requester?.role === 'admin' || requester?.role === 'teacher' && requester.userId === course.teacherId
    let enrollment: Awaited<ReturnType<IEnrollmentRepository['findByUserAndCourse']>> = null
    if (!manager && requester?.role === 'learner') {
      const found = await this.enrollments.findByUserAndCourse(requester.userId, courseId)
      if (found && ['active', 'completed'].includes(found.status)) enrollment = found
    }
    const quizzes = await this.quizzes.list(courseId, !manager)
    if (manager) return quizzes.map((quiz) => safeQuiz(quiz, true))
    if (!enrollment) return quizzes.filter((quiz) => quiz.isPublished).map((quiz) => { const plain = quiz.get({ plain: true }) as Record<string, unknown>; const questions = (plain.questions as unknown[] | undefined) ?? []; return { ...plain, question_count: questions.length, questions: [] } })
    const accessible = await Promise.all(quizzes.map(async (quiz) => ({ quiz, allowed: await this.quizzes.canStartAttempt(quiz.id, enrollment!.id) })))
    return accessible.filter(({ allowed }) => allowed).map(({ quiz }) => safeQuiz(quiz, false))
  }

  async show(quizId: string, requester?: RequesterContext) { const quiz=await this.quizzes.findById(quizId); if(!quiz)throw new NotFoundError('Quiz introuvable.'); const {manager,enrollment}=await this.access(quiz,requester); if(!manager && enrollment && !(await this.quizzes.canStartAttempt(quiz.id,enrollment.id))) throw new NotFoundError('Quiz introuvable.'); return safeQuiz(quiz,manager) }
  async update(quizId: string, input: UpdateQuizBody, requester: RequesterContext) { const quiz=await this.quizzes.findById(quizId); if(!quiz)throw new NotFoundError('Quiz introuvable.'); await this.assertManager(quiz.courseId,requester); return safeQuiz(await this.quizzes.update(quiz,{...(input.title!==undefined?{title:input.title}:{}),...(input.passing_score!==undefined?{passingScore:input.passing_score}:{}),...(input.max_attempts!==undefined?{maxAttempts:input.max_attempts}:{}),...(input.time_limit_minutes!==undefined?{timeLimitMinutes:input.time_limit_minutes}:{}),...(input.shuffle_questions!==undefined?{shuffleQuestions:input.shuffle_questions}:{}),...(input.is_published!==undefined?{isPublished:input.is_published}:{})}),true) }
  async replaceQuestions(quizId:string, questions:QuizQuestionInput[], requester:RequesterContext) { const quiz=await this.quizzes.findById(quizId); if(!quiz)throw new NotFoundError('Quiz introuvable.'); await this.assertManager(quiz.courseId,requester); if(await this.quizzes.hasAttempts(quiz.id))throw new ConflictError('Les questions ne peuvent plus être modifiées après la première tentative.'); return safeQuiz(await this.quizzes.replaceQuestions(quiz,questions),true) }
  async delete(quizId:string,requester:RequesterContext) { const quiz=await this.quizzes.findById(quizId); if(!quiz)throw new NotFoundError('Quiz introuvable.'); await this.assertManager(quiz.courseId,requester); if(await this.quizzes.hasAttempts(quiz.id))throw new ConflictError('Un quiz ayant des tentatives ne peut pas être supprimé.'); await this.quizzes.delete(quiz) }
  async startAttempt(quizId:string,requester:RequesterContext) { const quiz=await this.quizzes.findById(quizId); if(!quiz)throw new NotFoundError('Quiz introuvable.'); if(requester.role!=='learner')throw new ForbiddenError('Seuls les apprenants peuvent démarrer un quiz.'); const {enrollment}=await this.access(quiz,requester); if(!enrollment)throw new ForbiddenError(); if (!(await this.quizzes.canStartAttempt(quiz.id, enrollment.id))) throw new ForbiddenError('Terminez les leçons précédentes avant de démarrer ce quiz.'); let attempt: Awaited<ReturnType<IQuizRepository['createAttempt']>>; try { attempt=await this.quizzes.createAttempt(quiz.id,enrollment.id,quiz.maxAttempts) } catch (error) { if (error instanceof Error && error.message === 'MAX_ATTEMPTS_REACHED') throw new ConflictError('Le nombre maximal de tentatives est atteint.'); throw error } return {id:attempt.id,quiz_id:quiz.id,started_at:attempt.startedAt,time_limit_minutes:quiz.timeLimitMinutes} }
  async submitAttempt(attemptId:string,answers:Array<{question_id:string;option_ids:string[]}>,requester:RequesterContext) { const attempt=await this.quizzes.findAttempt(attemptId); if(!attempt||!attempt.quiz||!attempt.enrollment)throw new NotFoundError('Tentative introuvable.'); if(requester.role!=='learner'||attempt.enrollment.userId!==requester.userId)throw new ForbiddenError('Cette tentative ne vous appartient pas.'); if(attempt.submittedAt)throw new ConflictError('Cette tentative a déjà été soumise.'); const limit=attempt.quiz.timeLimitMinutes; if(limit&&Date.now()>attempt.startedAt.getTime()+limit*60_000)throw new ConflictError('Le délai de ce quiz est dépassé.'); try{return await this.quizzes.submitAttempt(attempt,answers)}catch(error){if(error instanceof Error&&error.message==='ATTEMPT_ALREADY_SUBMITTED')throw new ConflictError('Cette tentative a déjà été soumise.');if(error instanceof Error&&error.message==='INVALID_ANSWERS')throw new ValidationError('Les réponses contiennent une question ou une option invalide.');throw error} }
  async myAttempts(quizId:string,requester:RequesterContext) { const quiz=await this.quizzes.findById(quizId); if(!quiz)throw new NotFoundError('Quiz introuvable.'); const {enrollment}=await this.access(quiz,requester); if(!enrollment)throw new ForbiddenError(); return (await this.quizzes.listAttempts(quizId,enrollment.id)).map(a=>({id:a.id,score:a.score,passed:a.passed,started_at:a.startedAt,submitted_at:a.submittedAt})) }
}
