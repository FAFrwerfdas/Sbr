import type { ResourceCategory } from '../../../shared/types/booking'
import { sbrStore } from '../../utils/store'

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const category = query.category as ResourceCategory | undefined
  const search = typeof query.q === 'string' ? query.q : undefined
  return sbrStore.listResources(category, search)
})
