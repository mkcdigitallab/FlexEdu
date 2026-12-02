import { describe, expect, it } from 'vitest'
import { createQuizSchema, submitQuizAttemptSchema } from './quiz.schema.js'

describe('quiz schemas', () => {
  it('accepts a single-choice question with one correct option', () => {
    expect(createQuizSchema.safeParse({
      title: 'Les bases du web',
      passing_score: 70,
      is_published: true,
      questions: [{
        prompt: 'Quel langage structure une page web ?',
        type: 'single_choice',
        options: [
          { id: 'html', label: 'HTML', is_correct: true },
          { id: 'css', label: 'CSS', is_correct: false },
        ],
      }],
    }).success).toBe(true)
  })

  it('rejects a single-choice question with multiple correct options', () => {
    expect(createQuizSchema.safeParse({
      title: 'Les bases du web',
      questions: [{
        prompt: 'Choisissez une réponse.',
        type: 'single_choice',
        options: [
          { id: 'a', label: 'A', is_correct: true },
          { id: 'b', label: 'B', is_correct: true },
        ],
      }],
    }).success).toBe(false)
  })

  it('accepts an answer map for a quiz attempt', () => {
    expect(submitQuizAttemptSchema.safeParse({
      answers: { question1: ['option-a'], question2: ['option-b', 'option-c'] },
    }).success).toBe(true)
  })
})
