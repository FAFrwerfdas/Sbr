import type {
  BookingItem,
  NotificationItem,
  ResourceCategory,
  ResourceItem,
  UserProfile,
} from '../../shared/types/booking'

export function useSbrState() {
  const currentUser = useState<UserProfile | null>('sbr-user', () => null)
  const users = useState<UserProfile[]>('sbr-users', () => [])
  const resources = useState<ResourceItem[]>('sbr-resources', () => [])
  const bookings = useState<BookingItem[]>('sbr-bookings', () => [])
  const notifications = useState<NotificationItem[]>('sbr-notifications', () => [])
  const selectedDate = useState<string>('sbr-date', () => new Date().toISOString().slice(0, 10))
  const activeCategory = useState<ResourceCategory | 'all'>('sbr-category', () => 'spaces')
  const searchQuery = useState<string>('sbr-search', () => '')

  const fetchSession = async () => {
    const res = await $fetch<{ user: UserProfile | null; users: UserProfile[] }>('/api/auth/me')
    currentUser.value = res.user
    users.value = res.users
  }

  const login = async (email: string, password: string) => {
    const res = await $fetch<{ user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    currentUser.value = res.user
    await fetchNotifications()
  }

  const logout = async () => {
    await $fetch('/api/auth/logout', { method: 'POST' })
    currentUser.value = null
    notifications.value = []
  }

  const fetchResources = async () => {
    resources.value = await $fetch<ResourceItem[]>('/api/resources', {
      query: {
        category: activeCategory.value === 'all' ? undefined : activeCategory.value,
        q: searchQuery.value || undefined,
      },
    })
  }

  const fetchBookings = async () => {
    bookings.value = await $fetch<BookingItem[]>('/api/bookings', {
      query: { date: selectedDate.value },
    })
  }

  const fetchNotifications = async () => {
    if (!currentUser.value) {
      notifications.value = []
      return
    }
    notifications.value = await $fetch<NotificationItem[]>('/api/notifications')
  }

  const refreshAll = async () => {
    await Promise.all([fetchResources(), fetchBookings(), fetchNotifications()])
  }

  return {
    currentUser,
    users,
    resources,
    bookings,
    notifications,
    selectedDate,
    activeCategory,
    searchQuery,
    fetchSession,
    login,
    logout,
    fetchResources,
    fetchBookings,
    fetchNotifications,
    refreshAll,
  }
}
