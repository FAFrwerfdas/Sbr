<script setup lang="ts">
import {
  CATEGORY_LABELS,
  ROLE_LABELS,
  WORK_HOURS,
  hasTimeOverlap,
  type BookingItem,
  type ResourceCategory,
  type ResourceItem,
} from '../../shared/types/booking'

const {
  currentUser,
  resources,
  bookings,
  selectedDate,
  activeCategory,
  searchQuery,
  fetchSession,
  logout,
  fetchResources,
  refreshAll,
} = useSbrState()

await fetchSession()
await refreshAll()

const activeTab = ref<ResourceCategory | 'profile'>('spaces')
const showAuthModal = ref(false)
const showBookingModal = ref(false)
const bookingResourceId = ref<number | null>(null)
const bookingSlot = ref<string | null>(null)
const showResourceModal = ref(false)
const editingResource = ref<ResourceItem | null>(null)
const detailResource = ref<ResourceItem | null>(null)
const detailBooking = ref<BookingItem | null>(null)

const selectTab = async (tab: ResourceCategory | 'profile') => {
  activeTab.value = tab
  if (tab !== 'profile') {
    activeCategory.value = tab
    await fetchResources()
  }
}

const isSlotBusy = (resourceId: number, slotStart: string): boolean => {
  const [h] = slotStart.split(':').map(Number)
  const slotEnd = `${String((h || 0) + 1).padStart(2, '0')}:00`
  return bookings.value.some(
    b => b.resourceId === resourceId && b.date === selectedDate.value && hasTimeOverlap(slotStart, slotEnd, b.startTime, b.endTime),
  )
}

const openSlotBooking = (resource?: ResourceItem, slot?: string) => {
  if (!currentUser.value) {
    showAuthModal.value = true
    return
  }
  bookingResourceId.value = resource?.id || resources.value[0]?.id || null
  bookingSlot.value = slot || null
  showBookingModal.value = true
}

const openCreateResource = () => {
  editingResource.value = null
  showResourceModal.value = true
}

const openEditResource = (resource: ResourceItem) => {
  editingResource.value = resource
  showResourceModal.value = true
}

const removeResource = async (id: number) => {
  try {
    await $fetch(`/api/resources/${id}`, { method: 'DELETE' })
    await refreshAll()
  } catch (err: unknown) {
    alert((err as { data?: { statusMessage?: string } })?.data?.statusMessage || 'Ошибка удаления')
  }
}
</script>

<template>
  <div>
    <SbrHeader
      :active-tab="activeTab"
      @select-tab="selectTab"
      @open-auth="showAuthModal = true"
      @open-booking="openSlotBooking()"
    />

    <main class="workspace">
      <section>
        <div v-if="activeTab === 'profile'" class="card">
          <template v-if="currentUser">
            <div style="display: flex; gap: 18px; align-items: center; margin-bottom: 20px">
              <img :src="currentUser.avatarUrl" :alt="currentUser.fullName" style="width: 76px; height: 76px; border-radius: 50%; object-fit: cover">
              <div>
                <h2 style="font-size: 22px">{{ currentUser.fullName }}</h2>
                <div style="color: var(--text-muted); font-size: 14px">{{ currentUser.position }} • {{ currentUser.department }}</div>
                <span style="display: inline-block; margin-top: 6px; padding: 3px 10px; border-radius: 999px; font-size: 12px; background: var(--accent-soft); color: var(--emerald-dark); font-weight: 600">
                  {{ ROLE_LABELS[currentUser.role] }}
                </span>
              </div>
            </div>
            <div style="display: flex; gap: 10px">
              <button v-if="currentUser.role === 'manager'" type="button" class="btn btn-primary" @click="openCreateResource">
                + Добавить новый ресурс
              </button>
              <button type="button" class="btn btn-outline" @click="logout">Выйти из аккаунта</button>
            </div>
          </template>
          <template v-else>
            <h2 style="font-size: 20px; margin-bottom: 8px">Профиль сотрудника</h2>
            <p style="color: var(--text-muted); font-size: 14px; margin-bottom: 14px">
              Войдите в систему, чтобы бронировать переговорные, специалистов и аппаратуру.
            </p>
            <button type="button" class="btn btn-primary" @click="showAuthModal = true">Войти в аккаунт</button>
          </template>
        </div>

        <div v-else>
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px">
            <div>
              <h1 style="font-size: 22px">{{ CATEGORY_LABELS[activeTab] }}</h1>
              <div style="font-size: 13px; color: var(--text-muted)">
                Доступность на <strong>{{ selectedDate }}</strong>
              </div>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap">
              <input v-model="searchQuery" type="search" class="form-control" style="width: 220px" placeholder="Поиск по названию..." @input="fetchResources">
              <button v-if="currentUser?.role === 'manager'" type="button" class="btn btn-primary" @click="openCreateResource">
                + Добавить ресурс
              </button>
            </div>
          </div>

          <div v-if="!resources.length" class="card" style="color: var(--text-muted)">По вашему запросу ресурсы не найдены.</div>

          <div v-else style="display: flex; flex-direction: column; gap: 16px">
            <article v-for="res in resources" :key="res.id" class="card">
              <div style="display: grid; grid-template-columns: 180px 1fr; gap: 18px">
                <img :src="res.imageUrl" :alt="res.title" style="width: 100%; height: 140px; object-fit: cover; border-radius: 10px">
                <div>
                  <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px">
                    <div>
                      <h2 style="font-size: 18px">{{ res.title }}</h2>
                      <div style="font-size: 13px; color: var(--text-muted)">
                        {{ res.locationOrRole }} • Ответственный: <strong>{{ res.responsibleName }}</strong>
                      </div>
                    </div>
                    <div v-if="currentUser?.role === 'manager'" style="display: flex; gap: 6px">
                      <button type="button" class="btn btn-outline" style="padding: 4px 10px; font-size: 12px" @click="openEditResource(res)">Изменить</button>
                      <button type="button" class="btn btn-danger" style="padding: 4px 10px; font-size: 12px" @click="removeResource(res.id)">Удалить</button>
                    </div>
                  </div>

                  <div class="slots-grid">
                    <button
                      v-for="hour in WORK_HOURS"
                      :key="hour"
                      type="button"
                      class="slot-chip"
                      :class="{ busy: isSlotBusy(res.id, hour) }"
                      @click="openSlotBooking(res, hour)"
                    >
                      {{ hour }} - {{ String(Number(hour.slice(0, 2)) + 1).padStart(2, '0') }}:00
                    </button>
                  </div>

                  <div style="display: flex; gap: 10px; margin-top: 8px">
                    <button type="button" class="btn btn-primary" @click="openSlotBooking(res)">Забронировать</button>
                    <button type="button" class="btn btn-outline" @click="detailResource = res">Подробнее</button>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <CalendarSidebar @open-new="openSlotBooking()" @select-booking="detailBooking = $event" />
    </main>

    <AuthModal :is-open="showAuthModal" @close="showAuthModal = false" />
    <BookingModal :is-open="showBookingModal" :preselected-resource-id="bookingResourceId" :preselected-slot="bookingSlot" @close="showBookingModal = false" />
    <ResourceModal :is-open="showResourceModal" :editing-resource="editingResource" @close="showResourceModal = false" />

    <div v-if="detailResource" class="modal-backdrop" @click.self="detailResource = null">
      <div class="modal-box">
        <h3 style="font-size: 19px; margin-bottom: 6px">{{ detailResource.title }}</h3>
        <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 12px">{{ detailResource.locationOrRole }} • Ответственный: {{ detailResource.responsibleName }}</p>
        <p style="font-size: 14px; margin-bottom: 18px">{{ detailResource.description }}</p>
        <div style="display: flex; gap: 8px">
          <button type="button" class="btn btn-primary" style="flex: 1" @click="openSlotBooking(detailResource!); detailResource = null">Забронировать</button>
          <button type="button" class="btn btn-outline" @click="detailResource = null">Закрыть</button>
        </div>
      </div>
    </div>

    <div v-if="detailBooking" class="modal-backdrop" @click.self="detailBooking = null">
      <div class="modal-box">
        <h3 style="font-size: 19px; margin-bottom: 8px">{{ detailBooking.title }}</h3>
        <div style="font-size: 14px; display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px">
          <div><strong>Ресурс:</strong> {{ detailBooking.resourceTitle }}</div>
          <div><strong>Дата и время:</strong> {{ detailBooking.date }}, {{ detailBooking.startTime }} – {{ detailBooking.endTime }}</div>
          <div><strong>Организатор:</strong> {{ detailBooking.organizerName }}</div>
          <div><strong>Участники:</strong> {{ detailBooking.participantNames.join(', ') }}</div>
        </div>
        <div style="display: flex; gap: 8px">
          <a :href="`/api/bookings/${detailBooking.id}/ics`" class="btn btn-primary" style="flex: 1">Добавить в календарь (.ICS)</a>
          <button type="button" class="btn btn-outline" @click="detailBooking = null">Закрыть</button>
        </div>
      </div>
    </div>
  </div>
</template>
