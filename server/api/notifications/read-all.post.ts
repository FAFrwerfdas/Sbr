import { requireSessionUser } from '../../utils/session'
import { sbrStore } from '../../utils/store'

export default defineEventHandler((event) => {
  const user = requireSessionUser(event)
  sbrStore.markAllNotificationsRead(user.id)
  return { ok: true }
})
