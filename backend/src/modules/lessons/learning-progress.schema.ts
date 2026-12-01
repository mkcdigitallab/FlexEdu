import { z } from 'zod'
export const saveLessonPositionSchema = z.object({ last_position_seconds: z.coerce.number().int().min(0).max(86_400) })
export type SaveLessonPositionBody = z.infer<typeof saveLessonPositionSchema>
