import { describe, expect, it, vi } from 'vitest'
import { QuizService } from './quiz.service.js'
import type { IQuizRepository } from './quiz.repository.js'
import type { ICourseRepository } from '../courses/course.repository.js'
import type { IEnrollmentRepository } from '../enrollments/enrollment.repository.js'
import type { Quiz } from './quiz.model.js'
import { ForbiddenError } from '../../shared/errors.js'

function setup() {
 const course={id:'course-1',teacherId:'teacher-1',status:'published'}
 const quiz={id:'quiz-1',courseId:'course-1',isPublished:true,maxAttempts:2,timeLimitMinutes:10,passingScore:70,get:()=>({id:'quiz-1',questions:[{id:'q1',prompt:'Question',options:[{id:'o1',label:'Oui',isCorrect:true},{id:'o2',label:'Non',isCorrect:false}]}]})} as unknown as Quiz
 const quizzes: IQuizRepository={create:vi.fn(async()=>quiz),list:vi.fn(async()=>[quiz]),findById:vi.fn(async()=>quiz),update:vi.fn(async()=>quiz),replaceQuestions:vi.fn(async()=>quiz),delete:vi.fn(async()=>undefined),countAttempts:vi.fn(async()=>0),createAttempt:vi.fn(async()=>({id:'attempt-1',startedAt:new Date()} as never)),findAttempt:vi.fn(async()=>({id:'attempt-1',quiz,enrollment:{userId:'learner-1'},startedAt:new Date(),submittedAt:null} as never)),listAttempts:vi.fn(async()=>[]),hasAttempts:vi.fn(async()=>false),canStartAttempt:vi.fn(async()=>true),hasPassedQuizForLesson:vi.fn(async()=>true),hasPassedRequiredQuiz:vi.fn(async()=>true),canStartAttempt:vi.fn(async()=>true),listResults:vi.fn(async()=>[]),submitAttempt:vi.fn(async()=>({score:100,passed:true,results:[]}))}
 const courses={findById:vi.fn(async()=>course)} as unknown as ICourseRepository
 const enrollments={findByUserAndCourse:vi.fn(async()=>({id:'enrollment-1',status:'active'}))} as unknown as IEnrollmentRepository
 return {quizzes,service:new QuizService(quizzes,courses,enrollments)}
}
describe('QuizService',()=>{
 it('never exposes correct options to an enrolled learner before submission',async()=>{const f=setup();const result=await f.service.show('quiz-1',{userId:'learner-1',role:'learner'});expect(JSON.stringify(result)).not.toContain('is_correct');expect(JSON.stringify(result)).not.toContain('isCorrect')})
 it('allows a teacher to view the answer key for their own course',async()=>{const f=setup();const result=await f.service.show('quiz-1',{userId:'teacher-1',role:'teacher'});expect(JSON.stringify(result)).toContain('is_correct')})
 it('starts an attempt only for an enrolled learner',async()=>{const f=setup();const result=await f.service.startAttempt('quiz-1',{userId:'learner-1',role:'learner'});expect(result.id).toBe('attempt-1');expect(f.quizzes.createAttempt).toHaveBeenCalledWith('quiz-1','enrollment-1',2)})
 it('blocks a quiz attempt until the target lesson or module is unlocked',async()=>{const f=setup();f.quizzes.canStartAttempt=vi.fn(async()=>false);await expect(f.service.startAttempt('quiz-1',{userId:'learner-1',role:'learner'})).rejects.toBeInstanceOf(ForbiddenError);expect(f.quizzes.createAttempt).not.toHaveBeenCalled()})
 it('prevents another learner from submitting an attempt',async()=>{const f=setup();await expect(f.service.submitAttempt('attempt-1',[],{userId:'other',role:'learner'})).rejects.toBeInstanceOf(ForbiddenError)})
})
