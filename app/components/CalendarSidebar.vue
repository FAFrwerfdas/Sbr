<script setup lang="ts">
import type { BookingItem } from '../../shared/types/booking'

const emit = defineEmits<{
  (e: 'open-new'): void
  (e: 'select-booking', booking: BookingItem): void
}>()

const { selectedDate, bookings, currentUser, refreshAll } = useSbrState()

const viewYear = ref(Number(selectedDate.value.slice(0, 4)))
const viewMonth = ref(Number(selectedDate.value.slice(5, 7)) - 1) // 0..11

const monthNames = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]

const calendarDays = computed(() => {
  const firstDay = new Date(viewYear.value, viewMonth.value, 1)
  const startOffset = (firstDay.getDay() + 6) % 7 // Пн = 0
  const daysInMonth = new Date(viewYear.value, viewMonth.value + 1, 0).getDate()

  const cells: Array<{ day: number | null; iso: string }> = []
  for (let i = 0; i < startOffset; i++) {
    cells.push({ day: null, iso: '' })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(viewMonth.value + 1).padStart(2, '0')
    const dd = String(d).padStart(2, '0')
    cells.push({ day: d, iso: `${viewYear.value}-${mm}-${dd}` })
  }
  return cells
})

const prevMonth = () => {
  if (viewMonth.value === 0) {
    viewMonth.value = 11
    viewYear.value -= 1
  } else {
    viewMonth.value -= 1
  }
}

const nextMonth = () => {
  if (viewMonth.value === 11) {
    viewMonth.value = 0
    viewYear.value += 1
  } else {
    viewMonth.value += 1
  }
}

const selectDay = async (iso: string) => {
  if (!iso) return
  selectedDate.value = iso
  await refreshAll()
}

const cancelBooking = async (id: number) => {
  try {
    await $fetch(`/api/bookings/${id}`, { method: 'DELETE' })
    await refreshAll()
  } catch (err: unknown) {
    alert((err as { data?: { statusMessage?: string } })?.data?.statusMessage || 'Ошибка отмены')
  }
}
</script>

<template>
  <aside style="display: flex; flex-direction: column; gap: 20px">
    <!-- Мини-календарь (по макету) -->
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px">
        <strong style="font-size: 15px">{{ monthNames[viewMonth] }} {{ viewYear }}</strong>
        <div style="display: flex; gap: 6px">
          <button type="button" class="btn btn-outline" style="padding: 4px 10px" @click="prevMonth">‹</button>
          <button type="button" class="btn btn-outline" style="padding: 4px 10px" @click="nextMonth">›</button>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; font-size: 11px; color: var(--text-muted); margin-bottom: 6px">
        <span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Вс</span>
      </div>

      <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; text-align: center">
        <button
          v-for="(cell, idx) in calendarDays"
          :key="idx"
          type="button"
          :disabled="!cell.day"
          :style="{
            height: '32px',
            borderRadius: '8px',
            border: cell.iso === selectedDate ? '1px solid var(--accent)' : '1px solid transparent',
            background: cell.iso === selectedDate ? 'var(--accent)' : 'transparent',
            color: cell.iso === selectedDate ? '#fff' : 'var(--text-main)',
            fontWeight: cell.iso === selectedDate ? '700' : '400',
            fontSize: '13px',
            cursor: cell.day ? 'pointer' : 'default',
          }"
          @click="selectDay(cell.iso)"
        >
          {{ cell.day || '' }}
        </button>
      </div>

      <button
        v-if="currentUser"
        type="button"
        class="btn btn-primary"
        style="width: 100%; margin-top: 14px"
        @click="emit('open-new')"
      >
        + Новое мероприятие
      </button>
    </div>

    <!-- Активные бронирования на выбранную дату -->
    <div>
      <h3 style="font-size: 16px; margin-bottom: 12px">
        Активные бронирования ({{ bookings.length }})
      </h3>

      <div v-if="!bookings.length" class="card" style="font-size: 13px; color: var(--text-muted)">
        На {{ selectedDate }} бронирований пока нет. Выберите свободный слот у любого ресурса.
      </div>

      <div v-else style="display: flex; flex-direction: column; gap: 12px">
        <div v-for="b in bookings" :key="b.id" class="card" style="padding: 14px">
          <div style="font-weight: 600; font-size: 14px; margin-bottom: 4px">
            {{ b.resourceTitle }}
          </div>
          <div style="font-size: 13px; color: var(--text-muted); margin-bottom: 8px">
            {{ b.title }} • {{ b.organizerName }}
          </div>

          <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px">
            <span class="slot-chip" style="cursor: default">{{ b.startTime }} - {{ b.endTime }}</span>
            <span style="font-size: 12px; color: var(--text-muted); align-self: center">{{ b.date }}</span>
          </div>

          <div style="display: flex; gap: 8px; flex-wrap: wrap">
            <button type="button" class="btn btn-primary" style="padding: 6px 12px; font-size: 12px" @click="emit('select-booking', b)">
              Подробнее
            </button>
            <a :href="`/api/bookings/${b.id}/ics`" class="btn btn-outline" style="padding: 6px 10px; font-size: 12px">
              .ICS
            </a>
            <button
              v-if="currentUser && (currentUser.role === 'manager' || currentUser.id === b.organizerId)"
              type="button"
              class="btn btn-danger"
              style="padding: 6px 10px; font-size: 12px"
              @click="cancelBooking(b.id)"
            >
              Отменить
            </button>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>
