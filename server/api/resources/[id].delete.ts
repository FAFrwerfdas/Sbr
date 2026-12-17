import { requireSessionUser } from '../../utils/session'
import { sbrStore } from '../../utils/store'

export default defineEventHandler((event) => {
  const user = requireSessionUser(event)
  if (user.role !== 'manager') {
    throw createError({ statusCode: 403, statusMessage: 'Удалять ресурсы может только руководитель' })
  }

  const id = Number(getRouterParam(event, 'id'))
  sbrStore.deleteResource(id)
  return { ok: true }
})
