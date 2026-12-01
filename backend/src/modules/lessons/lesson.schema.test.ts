import { describe, expect, it } from 'vitest'
import { createLessonSchema, updateLessonSchema } from './lesson.schema.js'

describe('lesson schemas', () => {
  it('valide une leçon et applique le statut non publié par défaut', () => {
    expect(createLessonSchema.parse({
      title: 'Premiers pas avec React',
      content: 'Contenu pédagogique',
    })).toMatchObject({ is_published: false, is_preview: false, module_title: 'Module 1' })
  })

  it('refuse un titre trop court, un contenu vide et une URL invalide', () => {
    expect(createLessonSchema.safeParse({ title: 'Ok', content: 'Texte' }).success).toBe(false)
    expect(createLessonSchema.safeParse({ title: 'Une leçon', content: ' ' }).success).toBe(false)
    expect(createLessonSchema.safeParse({
      title: 'Une leçon',
      content: 'Texte',
      video_url: 'not-a-url',
    }).success).toBe(false)
  })

  it('refuse une mise à jour vide', () => {
    expect(updateLessonSchema.safeParse({}).success).toBe(false)
  })

  it('accepte une mise à jour partielle', () => {
    expect(updateLessonSchema.parse({ position: '3' })).toEqual({ position: 3 })
  })
})
