import { getSessionUser } from '../../utils/session'
import { sbrStore } from '../../utils/store'

export default defineEventHandler((event) => {
  const user = getSessionUser(event)
  if (!user) return []
  return sbrStore.listNotifications(user.id)
})
