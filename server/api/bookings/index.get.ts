import { sbrStore } from '../../utils/store'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const date = typeof query.date === 'string' && query.date ? query.date : undefined
  return sbrStore.listBookings(date)
})
