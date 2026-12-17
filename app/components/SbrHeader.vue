<script setup lang="ts">
import type { ResourceCategory } from '../../shared/types/booking'

defineProps<{
  activeTab: ResourceCategory | 'profile'
}>()

const emit = defineEmits<{
  (e: 'select-tab', tab: ResourceCategory | 'profile'): void
  (e: 'open-auth'): void
  (e: 'open-booking'): void
}>()

const { currentUser, notifications, logout, refreshAll } = useSbrState()
const showNotifications = ref(false)
const unreadCount = computed(() => notifications.value.filter(n => !n.isRead).length)

const markNotificationsRead = async () => {
  await $fetch('/api/notifications/read-all', { method: 'POST' })
  await refreshAll()
}
</script>

<template>
  <div>
    <header class="hero">
      <div class="hero-brand">
        <div class="hero-logo-box">✓</div>
        <div class="hero-title">СБР</div>
        <div class="hero-subtitle">Сервис бронирования<br>ресурсов</div>
      </div>

      <div class="hero-actions">
        <template v-if="!currentUser">
          <button type="button" class="btn btn-white" @click="emit('open-auth')">Вход</button>
          <button
            type="button"
            class="btn btn-outline"
            style="background: rgba(255,255,255,0.12); color: #fff; border-color: rgba(255,255,255,0.35)"
            @click="emit('open-auth')"
          >
            Демо-доступ
          </button>
        </template>
        <template v-else>
          <button type="button" class="btn btn-white" @click="emit('open-booking')">
            + Забронировать ресурс
          </button>
          <button
            type="button"
            class="btn btn-outline"
            style="background: rgba(255,255,255,0.12); color: #fff; border-color: rgba(255,255,255,0.35)"
            @click="logout"
          >
            Выйти ({{ currentUser.fullName }})
          </button>
        </template>
      </div>

      <p class="hero-desc">
        Единая платформа для организации и управления бронированием переговорных комнат, специалистов и фотоаппаратуры внутри компании с контролем пересечений времени и уведомлениями участников.
      </p>
    </header>

    <nav class="subnav">
      <div class="subnav-inner">
        <div style="font-weight: 700; letter-spacing: 0.04em">✓ СБР</div>

        <div class="subnav-tabs">
          <button type="button" class="subnav-tab" :class="{ active: activeTab === 'equipment' }" @click="emit('select-tab', 'equipment')">
            Аппаратура
          </button>
          <button type="button" class="subnav-tab" :class="{ active: activeTab === 'people' }" @click="emit('select-tab', 'people')">
            Люди
          </button>
          <button type="button" class="subnav-tab" :class="{ active: activeTab === 'spaces' }" @click="emit('select-tab', 'spaces')">
            Пространства
          </button>
          <button type="button" class="subnav-tab" :class="{ active: activeTab === 'profile' }" @click="emit('select-tab', 'profile')">
            Профиль
          </button>
        </div>

        <div>
          <button v-if="currentUser" type="button" class="subnav-tab" @click="showNotifications = !showNotifications">
            🔔 Уведомления
            <span v-if="unreadCount" style="margin-left: 4px; background: var(--accent); color: #fff; padding: 1px 6px; border-radius: 999px; font-size: 11px">
              {{ unreadCount }}
            </span>
          </button>
        </div>
      </div>
    </nav>

    <div v-if="showNotifications && currentUser" style="max-width: 1240px; margin: 12px auto 0; padding: 0 20px">
      <div class="card" style="border-color: var(--accent)">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px">
          <strong>Уведомления о бронированиях ({{ notifications.length }})</strong>
          <div style="display: flex; gap: 8px">
            <button type="button" class="btn btn-outline" style="padding: 4px 10px; font-size: 12px" @click="markNotificationsRead">
              Прочитать все
            </button>
            <button type="button" class="btn btn-outline" style="padding: 4px 10px; font-size: 12px" @click="showNotifications = false">
              Закрыть
            </button>
          </div>
        </div>
        <div v-if="!notifications.length" style="font-size: 13px; color: var(--text-muted)">Уведомлений пока нет</div>
        <div v-else style="display: flex; flex-direction: column; gap: 8px">
          <div
            v-for="n in notifications"
            :key="n.id"
            :style="{ padding: '8px 12px', borderRadius: '8px', background: n.isRead ? '#f8faf9' : 'var(--accent-soft)', fontSize: '13px' }"
          >
            <strong>{{ n.title }}:</strong> {{ n.message }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
