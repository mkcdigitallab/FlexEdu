import { describe, expect, it } from 'vitest'
import { createQuizSchema, submitQuizAttemptSchema } from './quiz.schema.js'
const valid={title:'Évaluation React',questions:[{type:'single',prompt:'Que signifie JSX ?',options:[{label:'Syntaxe JavaScript XML',is_correct:true},{label:'Base de données',is_correct:false}]}]}
describe('quiz schemas',()=>{
 it('accepts a quiz with a single correct answer and defaults',()=>{expect(createQuizSchema.parse(valid)).toMatchObject({passing_score:70,shuffle_questions:false,is_published:false})})
 it('rejects a single-choice question with multiple correct answers',()=>{expect(createQuizSchema.safeParse({...valid,questions:[{...valid.questions[0],options:[{label:'A',is_correct:true},{label:'B',is_correct:true}]}]}).success).toBe(false)})
 it('rejects a true/false question without exactly two choices',()=>{expect(createQuizSchema.safeParse({...valid,questions:[{...valid.questions[0],type:'true_false',options:[{label:'Vrai',is_correct:true},{label:'Faux',is_correct:false},{label:'Autre',is_correct:false}]}]}).success).toBe(false)})
 it('validates submitted option identifiers',()=>{expect(submitQuizAttemptSchema.safeParse({answers:[{question_id:'not-uuid',option_ids:[]}]}).success).toBe(false)})
})
