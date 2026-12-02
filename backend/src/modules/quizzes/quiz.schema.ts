import { z } from 'zod'

const optionSchema = z.object({
  id: z.string().min(1).max(40).optional(),
  label: z.string().trim().min(1).max(160),
  is_correct: z.boolean(),
}).strict()

const questionSchema = z.object({
  id: z.string().min(1).max(40).optional(),
  prompt: z.string().trim().min(3).max(500),
  type: z.enum(['single_choice', 'multiple_choice', 'true_false']),
  options: z.array(optionSchema).min(2).max(6),
  explanation: z.string().max(1000).nullable().optional(),
}).strict().superRefine((question, context) => {
  const correctCount = question.options.filter((option) => option.is_correct).length
  if (question.type === 'true_false' && question.options.length !== 2) {
    context.addIssue({ code: 'custom', path: ['options'], message: 'Une question vrai/faux doit proposer exactement deux choix.' })
  }
  if (correctCount === 0 || (question.type !== 'multiple_choice' && correctCount !== 1)) {
    context.addIssue({
      code: 'custom',
      path: ['options'],
      message: question.type === 'multiple_choice'
        ? 'Sélectionnez au moins une bonne réponse.'
        : 'Une seule bonne réponse est requise.',
    })
  }
  const optionIds = question.options.map((option) => option.id).filter(Boolean)
  if (new Set(optionIds).size !== optionIds.length) {
    context.addIssue({ code: 'custom', path: ['options'], message: 'Les identifiants des choix doivent être uniques.' })
  }
})

export const createQuizSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().max(500).nullable().optional(),
  passing_score: z.number().int().min(1).max(100).default(70),
  is_published: z.boolean().default(false),
  questions: z.array(questionSchema).min(1).max(40),
}).strict()

export const updateQuizSchema = createQuizSchema.partial().refine(
  (input) => Object.keys(input).length > 0,
  { message: 'Au moins un champ doit être modifié.' },
)

export const quizCourseParamsSchema = z.object({ courseId: z.string().uuid() })
export const quizIdParamsSchema = z.object({ quizId: z.string().uuid() })

export const submitQuizAttemptSchema = z.object({
  answers: z.record(z.string().min(1).max(40), z.array(z.string().min(1).max(40)).max(6)),
}).strict()

export type CreateQuizInput = z.infer<typeof createQuizSchema>
export type UpdateQuizInput = z.infer<typeof updateQuizSchema>
export type SubmitQuizAttemptInput = z.infer<typeof submitQuizAttemptSchema>
