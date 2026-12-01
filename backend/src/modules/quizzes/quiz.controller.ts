import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type { RequesterContext } from '../courses/course.service.js'
import type { QuizService } from './quiz.service.js'
export class QuizController {
 constructor(private readonly service:QuizService){}
 private requester(req:Request):RequesterContext|undefined{return req.auth?{userId:req.auth.userId,role:req.auth.role}:undefined}
 list=async(req:Request,res:Response)=>sendSuccess(res,await this.service.list((req.validated!.params as {courseId:string}).courseId,this.requester(req)))
 create=async(req:Request,res:Response)=>sendSuccess(res,await this.service.create((req.validated!.params as {courseId:string}).courseId,req.validated!.body as never,this.requester(req)!),201)
 show=async(req:Request,res:Response)=>sendSuccess(res,await this.service.show((req.validated!.params as {quizId:string}).quizId,this.requester(req)))
 update=async(req:Request,res:Response)=>sendSuccess(res,await this.service.update((req.validated!.params as {quizId:string}).quizId,req.validated!.body as never,this.requester(req)!))
 replaceQuestions=async(req:Request,res:Response)=>sendSuccess(res,await this.service.replaceQuestions((req.validated!.params as {quizId:string}).quizId,(req.validated!.body as {questions:never[]}).questions,this.requester(req)!))
 delete=async(req:Request,res:Response)=>{await this.service.delete((req.validated!.params as {quizId:string}).quizId,this.requester(req)!);res.status(204).send()}
 start=async(req:Request,res:Response)=>sendSuccess(res,await this.service.startAttempt((req.validated!.params as {quizId:string}).quizId,this.requester(req)!),201)
 submit=async(req:Request,res:Response)=>sendSuccess(res,await this.service.submitAttempt((req.validated!.params as {attemptId:string}).attemptId,(req.validated!.body as {answers:Array<{question_id:string;option_ids:string[]}>}).answers,this.requester(req)!))
 myAttempts=async(req:Request,res:Response)=>sendSuccess(res,await this.service.myAttempts((req.validated!.params as {quizId:string}).quizId,this.requester(req)!))
}
