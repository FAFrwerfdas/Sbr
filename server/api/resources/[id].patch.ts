import { z } from 'zod'
import { requireSessionUser } from '../../utils/session'
import { sbrStore } from '../../utils/store'

const updateResourceSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(4).max(500).optional(),
  locationOrRole: z.string().trim().min(2).max(120).optional(),
  responsibleUserId: z.number().int().positive().optional(),
  imageUrl: z.string().optional(),
})

export default defineEventHandler(async (event) => {
  const user = requireSessionUser(event)
  if (user.role !== 'manager') {
    throw createError({ statusCode: 403, statusMessage: 'Редактировать ресурсы может только руководитель' })
  }

  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody(event)
  const parsed = updateResourceSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректные данные ресурса' })
  }

  return sbrStore.updateResource(id, parsed.data)
})
