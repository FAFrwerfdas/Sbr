import { z } from 'zod'
import { requireSessionUser } from '../../utils/session'
import { sbrStore } from '../../utils/store'

const createResourceSchema = z.object({
  title: z.string().trim().min(2, 'Укажите название ресурса').max(120),
  category: z.enum(['equipment', 'people', 'spaces']),
  description: z.string().trim().min(4, 'Добавьте описание').max(500),
  locationOrRole: z.string().trim().min(2, 'Укажите расположение или должность').max(120),
  responsibleUserId: z.number().int().positive(),
  imageUrl: z.string().optional(),
})

export default defineEventHandler(async (event) => {
  const user = requireSessionUser(event)
  if (user.role !== 'manager') {
    throw createError({ statusCode: 403, statusMessage: 'Добавлять ресурсы может только руководитель' })
  }

  const body = await readBody(event)
  const parsed = createResourceSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Ошибка валидации ресурса',
    })
  }

  return sbrStore.createResource(parsed.data)
})
