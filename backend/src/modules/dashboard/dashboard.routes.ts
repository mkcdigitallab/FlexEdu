import { Router } from 'express'
import { authenticate, authorize } from '../../middlewares/authenticate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { DashboardController } from './dashboard.controller.js'
import { DashboardService } from './dashboard.service.js'
const controller = new DashboardController(new DashboardService())
export const dashboardRouter = Router()
dashboardRouter.use(authenticate)
dashboardRouter.get('/teacher', authorize('teacher'), asyncHandler(controller.teacher))
dashboardRouter.get('/admin', authorize('admin'), asyncHandler(controller.admin))
