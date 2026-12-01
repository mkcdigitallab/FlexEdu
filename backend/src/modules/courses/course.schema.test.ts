import { describe, expect, it } from 'vitest'
import {
  createCourseSchema,
  listCoursesSchema,
  listTeacherCoursesSchema,
  testCoursesQuerySchema,
} from './course.schema.js'

describe('validation de la liste de test des cours', () => {
  it('utilise les valeurs par défaut de pagination', () => {
    expect(testCoursesQuerySchema.parse({})).toEqual({
      page: 1,
      per_page: 2,
    })
  })

  it('accepte les bornes de pagination et nettoie la recherche', () => {
    expect(
      testCoursesQuerySchema.parse({
        page: '1',
        per_page: '50',
        search: '  TypeScript  ',
      }),
    ).toEqual({
      page: 1,
      per_page: 50,
      search: 'TypeScript',
    })
  })

  describe('validation de la liste des cours du formateur', () => {
    it('applique les valeurs de pagination par défaut', () => {
      expect(listTeacherCoursesSchema.parse({})).toEqual({
        page: 1,
        per_page: 20,
      })
    })

    it('accepte les statuts de cours et refuse un statut inconnu', () => {
      expect(listTeacherCoursesSchema.parse({ status: 'draft' }).status).toBe('draft')
      expect(listTeacherCoursesSchema.safeParse({ status: 'pending' }).success).toBe(false)
    })
  })

  it('refuse une page inférieure à 1 ou une taille hors de 1 à 50', () => {
    for (const query of [
      { page: '0' },
      { per_page: '0' },
      { per_page: '51' },
    ]) {
      expect(testCoursesQuerySchema.safeParse(query).success).toBe(false)
    }
  })

  it('convertit les numéros de catégorie en libellés et accepte les libellés', () => {
    const expected = ['dev', 'data', 'other']

    for (const [index, category] of expected.entries()) {
      expect(listCoursesSchema.parse({ category: String(index + 1) }).category).toBe(category)
      expect(testCoursesQuerySchema.parse({ category: category === 'dev' ? 'Dev' : category === 'data' ? 'Data' : category }).category).toBe(category)
    }
  })

  it('validates advanced catalogue filters', () => {
    expect(listCoursesSchema.parse({ language: 'fr', price: 'paid', rating_min: '4.5', duration_max: '180', sort: 'rating' })).toMatchObject({ language: 'fr', price: 'paid', rating_min: 4.5, duration_max: 180, sort: 'rating' })
    expect(listCoursesSchema.safeParse({ rating_min: '6' }).success).toBe(false)
  })

  it('validates catalog metadata defaults for new courses', () => {
    expect(createCourseSchema.parse({ title: 'Cours de test' })).toMatchObject({ language: 'fr', learning_objectives: [], price_cents: 0, currency: 'XOF' })
    expect(createCourseSchema.safeParse({ title: 'Cours de test', price_cents: -1 }).success).toBe(false)
  })

  it('utilise other par défaut lors de la création et refuse les catégories inconnues', () => {
    expect(createCourseSchema.parse({ title: 'Cours de test' }).category).toBe('other')
    expect(listCoursesSchema.safeParse({ category: '4' }).success).toBe(false)
    expect(createCourseSchema.safeParse({ title: 'Cours de test', category: 'dev' }).success).toBe(true)
  })
})
