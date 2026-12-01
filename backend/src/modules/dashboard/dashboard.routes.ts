import { Router } from 'express'
import { authenticate, authorize } from '../../middlewares/authenticate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { DashboardController } from './dashboard.controller.js'
import { DashboardService } from './dashboard.service.js'

const controller = new DashboardController(new DashboardService())
export const dashboardRouter = Router()

dashboardRouter.use(authenticate)

// Routes canoniques définies dans le contrat FlexEdu.
dashboardRouter.get('/teacher/stats', authorize('teacher'), asyncHandler(controller.teacher))
dashboardRouter.get('/admin/stats', authorize('admin'), asyncHandler(controller.admin))

// Alias conservés pour ne pas casser les premiers clients du tableau de bord.
dashboardRouter.get('/dashboard/teacher', authorize('teacher'), asyncHandler(controller.teacher))
dashboardRouter.get('/dashboard/admin', authorize('admin'), asyncHandler(controller.admin))
