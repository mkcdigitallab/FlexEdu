import { Router } from 'express'
import { authenticate, authorize } from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CategoryController } from './category.controller.js'
import { CategoryRepository } from './category.repository.js'
import { CategoryService } from './category.service.js'
import { categoryIdParamsSchema, createCategorySchema, updateCategorySchema } from './category.schema.js'
const controller = new CategoryController(new CategoryService(new CategoryRepository()))
export const categoryRouter = Router()
categoryRouter.get('/', asyncHandler(controller.list))
categoryRouter.get('/admin', authenticate, authorize('admin'), asyncHandler(controller.listAdmin))
categoryRouter.post('/', authenticate, authorize('admin'), validateBody(createCategorySchema), asyncHandler(controller.create))
categoryRouter.patch('/:id', authenticate, authorize('admin'), validateParams(categoryIdParamsSchema), validateBody(updateCategorySchema), asyncHandler(controller.update))
categoryRouter.delete('/:id', authenticate, authorize('admin'), validateParams(categoryIdParamsSchema), asyncHandler(controller.delete))
