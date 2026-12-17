<script setup lang="ts">
import { WORK_HOURS } from '../../shared/types/booking'

const props = defineProps<{
  isOpen: boolean
  preselectedResourceId?: number | null
  preselectedSlot?: string | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const { resources, users, selectedDate, refreshAll } = useSbrState()

const resourceId = ref<number>(0)
const title = ref('')
const date = ref(selectedDate.value)
const startTime = ref('10:00')
const endTime = ref('11:00')
const participantIds = ref<number[]>([])
const loading = ref(false)
const conflictError = ref('')

watch(
  () => props.isOpen,
  (open) => {
    if (!open) return
    conflictError.value = ''
    title.value = ''
    date.value = selectedDate.value
    resourceId.value = props.preselectedResourceId || resources.value[0]?.id || 1
    if (props.preselectedSlot) {
      startTime.value = props.preselectedSlot
      const idx = WORK_HOURS.indexOf(props.preselectedSlot as (typeof WORK_HOURS)[number])
      endTime.value = idx >= 0 && idx + 1 < WORK_HOURS.length ? WORK_HOURS[idx + 1]! : '18:00'
    } else {
      startTime.value = '10:00'
      endTime.value = '11:00'
    }
    participantIds.value = []
  },
)

const toggleParticipant = (id: number) => {
  if (participantIds.value.includes(id)) {
    participantIds.value = participantIds.value.filter(x => x !== id)
  } else {
    participantIds.value.push(id)
  }
}

const submitBooking = async () => {
  conflictError.value = ''
  loading.value = true
  try {
    await $fetch('/api/bookings', {
      method: 'POST',
      body: {
        resourceId: Number(resourceId.value),
        title: title.value,
        date: date.value,
        startTime: startTime.value,
        endTime: endTime.value,
        participantIds: participantIds.value,
      },
    })
    selectedDate.value = date.value
    await refreshAll()
    emit('close')
  } catch (err: unknown) {
    conflictError.value
      = (err as { data?: { statusMessage?: string } })?.data?.statusMessage
        || 'Не удалось забронировать ресурс'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <!-- Модальное окно конфликта бронирования (по макету Figma) -->
  <div v-if="isOpen && conflictError" class="modal-backdrop" @click.self="conflictError = ''">
    <div class="modal-box" style="max-width: 380px; text-align: center">
      <h3 style="font-size: 20px; color: var(--danger); margin-bottom: 10px">Ошибка</h3>
      <p style="font-size: 14px; color: var(--text-main); margin-bottom: 18px">
        {{ conflictError }}
      </p>
      <button type="button" class="btn btn-primary" style="width: 100%" @click="conflictError = ''">
        Понятно, выбрать другое время
      </button>
    </div>
  </div>

  <!-- Основная форма бронирования -->
  <div v-else-if="isOpen" class="modal-backdrop" @click.self="emit('close')">
    <div class="modal-box">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
        <h3 style="font-size: 19px">Бронирование ресурса</h3>
        <button type="button" class="btn btn-outline" style="padding: 4px 10px" @click="emit('close')">✕</button>
      </div>

      <form @submit.prevent="submitBooking">
        <div class="form-group">
          <label for="bk-resource" class="form-label">Ресурс</label>
          <select id="bk-resource" v-model="resourceId" class="form-control" required>
            <option v-for="r in resources" :key="r.id" :value="r.id">
              {{ r.title }} ({{ r.locationOrRole }})
            </option>
          </select>
        </div>

        <div class="form-group">
          <label for="bk-title" class="form-label">Название мероприятия / цель</label>
          <input
            id="bk-title"
            v-model="title"
            type="text"
            class="form-control"
            placeholder="Например: Созвон с заказчиком или фотосессия"
            required
          >
        </div>

        <div style="display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 10px">
          <div class="form-group">
            <label for="bk-date" class="form-label">Дата</label>
            <input id="bk-date" v-model="date" type="date" class="form-control" required>
          </div>

          <div class="form-group">
            <label for="bk-start" class="form-label">Начало</label>
            <select id="bk-start" v-model="startTime" class="form-control">
              <option v-for="h in WORK_HOURS" :key="h" :value="h">{{ h }}</option>
            </select>
          </div>

          <div class="form-group">
            <label for="bk-end" class="form-label">Конец</label>
            <select id="bk-end" v-model="endTime" class="form-control">
              <option value="10:00">10:00</option>
              <option value="11:00">11:00</option>
              <option value="12:00">12:00</option>
              <option value="13:00">13:00</option>
              <option value="14:00">14:00</option>
              <option value="15:00">15:00</option>
              <option value="16:00">16:00</option>
              <option value="17:00">17:00</option>
              <option value="18:00">18:00</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <span class="form-label">Участники (получат уведомление)</span>
          <div style="display: flex; flex-wrap: wrap; gap: 6px">
            <button
              v-for="u in users"
              :key="u.id"
              type="button"
              :class="participantIds.includes(u.id) ? 'btn btn-primary' : 'btn btn-outline'"
              style="padding: 5px 10px; font-size: 12px"
              @click="toggleParticipant(u.id)"
            >
              {{ u.fullName }}
            </button>
          </div>
        </div>

        <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 6px" :disabled="loading">
          {{ loading ? 'Проверка доступности...' : 'Забронировать' }}
        </button>
      </form>
    </div>
  </div>
</template>
