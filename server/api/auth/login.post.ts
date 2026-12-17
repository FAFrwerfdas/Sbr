import { z } from 'zod'
import { sbrStore } from '../../utils/store'
import { setSessionUser } from '../../utils/session'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректный email или пароль' })
  }

  const user = sbrStore.findUserByCredentials(parsed.data.email, parsed.data.password)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Неверный логин или пароль' })
  }

  setSessionUser(event, user.id)
  return { user }
})
