import { getSessionUser } from '../../utils/session'
import { sbrStore } from '../../utils/store'

export default defineEventHandler((event) => {
  const user = getSessionUser(event)
  return {
    user,
    users: sbrStore.getUsers(),
  }
})
