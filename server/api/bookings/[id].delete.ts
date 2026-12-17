import { requireSessionUser } from '../../utils/session'
import { sbrStore } from '../../utils/store'

export default defineEventHandler((event) => {
  const user = requireSessionUser(event)
  const id = Number(getRouterParam(event, 'id'))
  return sbrStore.cancelBooking(id, user)
})
