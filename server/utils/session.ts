import type { H3Event } from 'h3'
import type { UserProfile } from '../../shared/types/booking'
import { sbrStore } from './store'

const COOKIE_NAME = 'sbr_user_id'

export function setSessionUser(event: H3Event, userId: number) {
  setCookie(event, COOKIE_NAME, String(userId), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
}

export function clearSessionUser(event: H3Event) {
  deleteCookie(event, COOKIE_NAME, { path: '/' })
}

export function getSessionUser(event: H3Event): UserProfile | null {
  const raw = getCookie(event, COOKIE_NAME)
  const id = Number(raw)
  if (!id || Number.isNaN(id)) return null
  return sbrStore.getUserById(id)
}

export function requireSessionUser(event: H3Event): UserProfile {
  const user = getSessionUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Требуется авторизация' })
  }
  return user
}
