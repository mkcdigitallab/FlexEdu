import { describe, expect, it } from 'vitest'
import { openApiDocument } from './openapi.js'

describe('OpenAPI route coverage for completed backend modules', () => {
  const paths = Object.keys(openApiDocument.paths)
  it('documents categories, course modules and curriculum', () => {
    for (const path of ['/teachers/{id}', '/teachers/me/profile', '/categories', '/categories/{id}', '/teacher/stats', '/admin/stats', '/dashboard/teacher', '/dashboard/admin', '/courses/{id}/cover', '/courses/{courseId}/modules', '/courses/{courseId}/modules/order', '/courses/{courseId}/modules/{moduleId}', '/courses/{courseId}/curriculum']) expect(paths).toContain(path)
  })
  it('documents lesson metadata, ordering, duplication and progress', () => {
    for (const path of ['/courses/{courseId}/lessons', '/courses/{courseId}/lessons/order', '/courses/{courseId}/lessons/{lessonId}/duplicate', '/courses/{courseId}/lessons/{lessonId}/progress', '/enrollments/{courseId}/progress']) expect(paths).toContain(path)
  })
  it('documents student listing and private S3 resources', () => {
    for (const path of ['/courses/{courseId}/students', '/courses/{courseId}/reviews', '/reviews/admin', '/reviews/{reviewId}', '/reviews/{reviewId}/moderation', '/uploads/presign', '/courses/{courseId}/lessons/{lessonId}/resources', '/lesson-resources/{resourceId}/download']) expect(paths).toContain(path)
  })
  it('documents quiz authoring, attempts and server-side scoring', () => {
    for (const path of ['/courses/{courseId}/quizzes', '/quizzes/{quizId}', '/quizzes/{quizId}/questions', '/quizzes/{quizId}/attempts', '/quizzes/{quizId}/attempts/me', '/quiz-attempts/{attemptId}/submit']) expect(paths).toContain(path)
  })
  it('documents the public teacher profile endpoint', () => {
    expect(paths).toContain('/teachers/{id}')
  })
  it('documents private certificate downloads and public verification', () => {
    for (const path of ['/certificates/me', '/certificates/{id}/download', '/certificates/verify/{code}']) expect(paths).toContain(path)
  })
})
