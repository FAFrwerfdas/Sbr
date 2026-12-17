import { sbrStore } from '../../../utils/store'

export default defineEventHandler((event) => {
  const id = Number(getRouterParam(event, 'id'))
  const booking = sbrStore.getBookingById(id)
  if (!booking) {
    throw createError({ statusCode: 404, statusMessage: 'Бронирование не найдено' })
  }

  const compactDate = booking.date.replace(/-/g, '')
  const start = `${compactDate}T${booking.startTime.replace(':', '')}00`
  const end = `${compactDate}T${booking.endTime.replace(':', '')}00`

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SBR Resource Booking//RU',
    'BEGIN:VEVENT',
    `UID:sbr-booking-${booking.id}@sbr.ru`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${booking.title} (${booking.resourceTitle})`,
    `DESCRIPTION:Организатор: ${booking.organizerName}. Участники: ${booking.participantNames.join(', ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  setHeader(event, 'Content-Type', 'text/calendar; charset=utf-8')
  setHeader(event, 'Content-Disposition', `attachment; filename="sbr-booking-${booking.id}.ics"`)
  return ics
})
