import { z } from 'zod'
import { requireSessionUser } from '../../utils/session'
import { sbrStore } from '../../utils/store'

const createBookingSchema = z.object({
  resourceId: z.number().int().positive(),
  title: z.string().trim().min(2, 'Укажите название мероприятия').max(140),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Выберите дату'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  participantIds: z.array(z.number().int().positive()).default([]),
})

export default defineEventHandler(async (event) => {
  const user = requireSessionUser(event)
  const body = await readBody(event)
  const parsed = createBookingSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Проверьте поля бронирования',
    })
  }

  return sbrStore.createBooking({
    ...parsed.data,
    organizerId: user.id,
  })
})
