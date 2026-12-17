import { createError } from 'h3'
import {
  hasTimeOverlap,
  timeToMinutes,
  type BookingItem,
  type NotificationItem,
  type ResourceCategory,
  type ResourceItem,
  type UserProfile,
} from '../../shared/types/booking'
import { initialBookings, initialNotifications, initialResources, initialUsers } from './seed-data'

const state = {
  users: [...initialUsers],
  resources: [...initialResources],
  bookings: [...initialBookings],
  notifications: [...initialNotifications],
  nextResourceId: 7,
  nextBookingId: 3,
  nextNotificationId: 2,
}

export const sbrStore = {
  getUsers(): UserProfile[] {
    return state.users.map(({ password: _p, ...safe }) => safe)
  },

  findUserByCredentials(email: string, password: string): UserProfile | null {
    const found = state.users.find(
      u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password,
    )
    if (!found) return null
    const { password: _p, ...safe } = found
    return safe
  },

  getUserById(id: number): UserProfile | null {
    const found = state.users.find(u => u.id === id)
    if (!found) return null
    const { password: _p, ...safe } = found
    return safe
  },

  listResources(category?: ResourceCategory, search?: string): ResourceItem[] {
    return state.resources.filter((r) => {
      if (!r.isActive) return false
      if (category && r.category !== category) return false
      if (search?.trim()) {
        const q = search.trim().toLowerCase()
        const match = r.title.toLowerCase().includes(q)
          || r.description.toLowerCase().includes(q)
          || r.locationOrRole.toLowerCase().includes(q)
        if (!match) return false
      }
      return true
    })
  },

  createResource(input: {
    title: string
    category: ResourceCategory
    description: string
    locationOrRole: string
    responsibleUserId: number
    imageUrl?: string
  }): ResourceItem {
    const responsible = this.getUserById(input.responsibleUserId)
    if (!responsible) {
      throw createError({ statusCode: 404, statusMessage: 'Ответственный сотрудник не найден' })
    }

    const item: ResourceItem = {
      id: state.nextResourceId++,
      title: input.title,
      category: input.category,
      description: input.description,
      locationOrRole: input.locationOrRole,
      responsibleUserId: responsible.id,
      responsibleName: responsible.fullName,
      imageUrl: input.imageUrl?.trim()
        || 'https://unsplash.com',
      isActive: true,
    }
    state.resources.unshift(item)
    return item
  },

  updateResource(
    id: number,
    patch: Partial<Pick<ResourceItem, 'title' | 'description' | 'locationOrRole' | 'responsibleUserId' | 'imageUrl'>>,
  ): ResourceItem {
    const resource = state.resources.find(r => r.id === id && r.isActive)
    if (!resource) {
      throw createError({ statusCode: 404, statusMessage: 'Ресурс не найден' })
    }

    if (patch.responsibleUserId) {
      const resp = this.getUserById(patch.responsibleUserId)
      if (!resp) {
        throw createError({ statusCode: 404, statusMessage: 'Ответственный не найден' })
      }
      resource.responsibleUserId = resp.id
      resource.responsibleName = resp.fullName
    }

    if (patch.title !== undefined) resource.title = patch.title
    if (patch.description !== undefined) resource.description = patch.description
    if (patch.locationOrRole !== undefined) resource.locationOrRole = patch.locationOrRole
    if (patch.imageUrl !== undefined && patch.imageUrl.trim()) resource.imageUrl = patch.imageUrl.trim()

    return resource
  },

  deleteResource(id: number) {
    const resource = state.resources.find(r => r.id === id)
    if (!resource) {
      throw createError({ statusCode: 404, statusMessage: 'Ресурс не найден' })
    }
    resource.isActive = false
  },

  listBookings(date?: string): BookingItem[] {
    return state.bookings
      .filter(b => b.status === 'active' && (!date || b.date === date))
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
  },

  getBookingById(id: number): BookingItem | undefined {
    return state.bookings.find(b => b.id === id)
  },

  createBooking(input: {
    resourceId: number
    organizerId: number
    participantIds: number[]
    title: string
    date: string
    startTime: string
    endTime: string
  }): BookingItem {
    if (timeToMinutes(input.endTime) <= timeToMinutes(input.startTime)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Время окончания должно быть позже времени начала',
      })
    }

    const resource = state.resources.find(r => r.id === input.resourceId && r.isActive)
    if (!resource) {
      throw createError({ statusCode: 404, statusMessage: 'Выбранный ресурс не найден' })
    }

    const organizer = this.getUserById(input.organizerId)
    if (!organizer) {
      throw createError({ statusCode: 401, statusMessage: 'Организатор не найден' })
    }

    const conflict = state.bookings.find(
      b =>
        b.status === 'active'
        && b.resourceId === input.resourceId
        && b.date === input.date
        && hasTimeOverlap(input.startTime, input.endTime, b.startTime, b.endTime),
    )

    if (conflict) {
      throw createError({
        statusCode: 409,
        statusMessage: `Ресурс «${resource.title}» уже забронирован на ${conflict.startTime}–${conflict.endTime} (${conflict.organizerName}: «${conflict.title}»). Выберите другое время.`,
      })
    }

    const uniqueParticipantIds = Array.from(new Set([organizer.id, ...input.participantIds]))
    const participants = uniqueParticipantIds
      .map(uid => this.getUserById(uid))
      .filter((u): u is UserProfile => Boolean(u))

    const booking: BookingItem = {
      id: state.nextBookingId++,
      resourceId: resource.id,
      resourceTitle: resource.title,
      resourceCategory: resource.category,
      organizerId: organizer.id,
      organizerName: organizer.fullName,
      participantIds: participants.map(p => p.id),
      participantNames: participants.map(p => p.fullName),
      title: input.title,
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
      status: 'active',
      createdAt: new Date().toISOString(),
    }

    state.bookings.unshift(booking)

    const notifyUserIds = new Set([...booking.participantIds, resource.responsibleUserId])
    for (const uid of notifyUserIds) {
      state.notifications.unshift({
        id: state.nextNotificationId++,
        userId: uid,
        title: uid === organizer.id ? 'Бронирование подтверждено' : 'Новое мероприятие с вашим участием',
        message: `${organizer.fullName} забронировал(а) «${resource.title}» на ${booking.date} (${booking.startTime}–${booking.endTime}) — «${booking.title}».`,
        bookingId: booking.id,
        isRead: uid === organizer.id,
        createdAt: new Date().toISOString(),
      })
    }

    return booking
  },

  cancelBooking(bookingId: number, requester: UserProfile) {
    const booking = state.bookings.find(b => b.id === bookingId && b.status === 'active')
    if (!booking) {
      throw createError({ statusCode: 404, statusMessage: 'Бронирование не найдено' })
    }

    if (requester.role !== 'manager' && booking.organizerId !== requester.id) {
      throw createError({ statusCode: 403, statusMessage: 'Отменить бронь может организатор или руководитель' })
    }

    booking.status = 'cancelled'

    for (const uid of booking.participantIds) {
      if (uid === requester.id) continue
      state.notifications.unshift({
        id: state.nextNotificationId++,
        userId: uid,
        title: 'Бронирование отменено',
        message: `${requester.fullName} отменил(а) «${booking.title}» (${booking.resourceTitle}, ${booking.date} ${booking.startTime}–${booking.endTime}).`,
        bookingId: booking.id,
        isRead: false,
        createdAt: new Date().toISOString(),
      })
    }

    return booking
  },

  listNotifications(userId: number): NotificationItem[] {
    return state.notifications.filter(n => n.userId === userId)
  },

  markAllNotificationsRead(userId: number) {
    for (const n of state.notifications) {
      if (n.userId === userId) n.isRead = true
    }
  },
}
