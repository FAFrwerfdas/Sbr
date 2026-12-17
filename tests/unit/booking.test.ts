import { describe, expect, it } from 'vitest'
import { hasTimeOverlap, timeToMinutes } from '../../shared/types/booking'
import { sbrStore } from '../../server/utils/store'

describe('Бизнес-логика СБР (слоты, конфликты и уведомления)', () => {
  it('корректно определяет пересечение и стыковку временных интервалов', () => {
    expect(timeToMinutes('09:30')).toBe(570)
    // Смежные слоты (10:00–11:00 и 11:00–12:00) не конфликтуют
    expect(hasTimeOverlap('10:00', '11:00', '11:00', '12:00')).toBe(false)
    // Пересекающиеся слоты (10:00–12:00 и 11:00–13:00) конфликтуют
    expect(hasTimeOverlap('10:00', '12:00', '11:00', '13:00')).toBe(true)
    // Вложенный слот конфликтует
    expect(hasTimeOverlap('09:00', '14:00', '10:00', '11:00')).toBe(true)
  })

  it('блокирует двойное бронирование того же ресурса на занятое время (409 Conflict)', () => {
    const today = new Date().toISOString().slice(0, 10)
    // Переговорная №404 (id: 1) уже занята на 10:00–11:00 из seed-data
    expect(() =>
      sbrStore.createBooking({
        resourceId: 1,
        organizerId: 4,
        participantIds: [3],
        title: 'Дублирующая встреча',
        date: today,
        startTime: '10:00',
        endTime: '11:00',
      }),
    ).toThrow(/уже забронирован/)
  })

  it('создаёт бронирование на свободный слот и отправляет уведомления участникам', () => {
    const created = sbrStore.createBooking({
      resourceId: 2,
      organizerId: 4,
      participantIds: [2],
      title: 'Дизайн-ревью макета',
      date: '2026-12-25',
      startTime: '12:00',
      endTime: '13:00',
    })

    expect(created.id).toBeGreaterThan(0)
    expect(created.participantNames).toContain('Анастасия Романовская')

    const notes = sbrStore.listNotifications(2)
    expect(notes.some(n => n.bookingId === created.id)).toBe(true)
  })
})
