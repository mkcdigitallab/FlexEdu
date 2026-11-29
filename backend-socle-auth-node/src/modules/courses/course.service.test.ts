import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { initializeModels } from '../../database/models.js'
import { Course } from './course.model.js'
import type { ICourseRepository } from './course.repository.js'
import { CourseService } from './course.service.js'

initializeModels()

describe('CourseService.listByTeacher', () => {
  it('ne renvoie que les cours du formateur et conserve la pagination', async () => {
    const teacherId = randomUUID()
    const course = Course.build({
      id: randomUUID(),
      teacherId,
      title: 'Cours de test',
      description: null,
      level: 'beginner',
      category: 'Dev',
      status: 'draft',
      publishedAt: null,
    })
    const repository: ICourseRepository = {
      list: vi.fn(),
      listByTeacher: vi.fn(async () => ({
        rows: [course],
        count: 1,
      })),
      create: vi.fn(),
      findById: vi.fn(),
      update: vi.fn(),
    }
    const service = new CourseService(repository)

    const result = await service.listByTeacher(teacherId, {
      page: 2,
      per_page: 5,
      status: 'draft',
    })

    expect(repository.listByTeacher).toHaveBeenCalledWith({
      teacherId,
      page: 2,
      perPage: 5,
      status: 'draft',
    })
    expect(result).toMatchObject({
      items: [{ title: 'Cours de test' }],
      pagination: { page: 2, per_page: 5, total: 1, total_pages: 1 },
    })
  })

  describe('CourseService.getById', () => {
    function createCourse(status: 'draft' | 'published') {
      return Course.build({
        id: randomUUID(),
        teacherId: randomUUID(),
        title: 'Cours de détail',
        description: 'Description complète du cours.',
        level: 'beginner',
        category: 'Dev',
        status,
        publishedAt: status === 'published' ? new Date() : null,
      })
    }

    function createRepository(course: Course): ICourseRepository {
      return {
        list: vi.fn(),
        listByTeacher: vi.fn(),
        create: vi.fn(),
        findById: vi.fn(async () => course),
        update: vi.fn(),
      }
    }

    it('permet à un visiteur de consulter un cours publié', async () => {
      const course = createCourse('published')
      const service = new CourseService(createRepository(course))

      const result = await service.getById(course.id)

      expect(result).toMatchObject({
        id: course.id,
        title: 'Cours de détail',
        status: 'published',
      })
    })

    it('masque un brouillon aux visiteurs non authentifiés', async () => {
      const course = createCourse('draft')
      const service = new CourseService(createRepository(course))

      await expect(service.getById(course.id)).rejects.toMatchObject({
        status: 404,
        code: 'COURSE_NOT_FOUND',
      })
    })

    it('conserve l’accès du formateur propriétaire à son brouillon', async () => {
      const course = createCourse('draft')
      const service = new CourseService(createRepository(course))

      const result = await service.getById(course.id, {
        userId: course.teacherId,
        role: 'teacher',
      })

      expect(result).toMatchObject({
        id: course.id,
        status: 'draft',
      })
    })
  })
})
