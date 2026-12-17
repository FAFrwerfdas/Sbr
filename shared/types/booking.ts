export type ResourceCategory = 'equipment' | 'people' | 'spaces'
export type UserRole = 'employee' | 'manager'

export const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  equipment: 'Аппаратура',
  people: 'Люди',
  spaces: 'Пространства',
}

export const ROLE_LABELS: Record<UserRole, string> = {
  employee: 'Сотрудник',
  manager: 'Руководитель / Ответственный',
}

export const WORK_HOURS = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
] as const

export interface UserProfile {
  id: number
  fullName: string
  email: string
  department: string
  position: string
  role: UserRole
  avatarUrl: string
}

export interface ResourceItem {
  id: number
  title: string
  category: ResourceCategory
  description: string
  locationOrRole: string
  responsibleUserId: number
  responsibleName: string
  imageUrl: string
  isActive: boolean
}

export interface BookingItem {
  id: number
  resourceId: number
  resourceTitle: string
  resourceCategory: ResourceCategory
  organizerId: number
  organizerName: string
  participantIds: number[]
  participantNames: string[]
  title: string
  date: string // YYYY-MM-DD
  startTime: string // HH:MM
  endTime: string // HH:MM
  status: 'active' | 'cancelled'
  createdAt: string
}

export interface NotificationItem {
  id: number
  userId: number
  title: string
  message: string
  bookingId?: number
  isRead: boolean
  createdAt: string
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function hasTimeOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  const a0 = timeToMinutes(startA)
  const a1 = timeToMinutes(endA)
  const b0 = timeToMinutes(startB)
  const b1 = timeToMinutes(endB)
  return a0 < b1 && b0 < a1
}
