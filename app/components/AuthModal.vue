<script setup lang="ts">
const props = defineProps<{ isOpen: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const { login, refreshAll } = useSbrState()
const email = ref('ivanov@sbr.ru')
const password = ref('password123')
const errorMsg = ref('')
const loading = ref(false)

watch(
  () => props.isOpen,
  (open) => {
    if (open) errorMsg.value = ''
  },
)

const handleLogin = async () => {
  errorMsg.value = ''
  loading.value = true
  try {
    await login(email.value, password.value)
    await refreshAll()
    emit('close')
  } catch (err: unknown) {
    errorMsg.value = (err as { data?: { statusMessage?: string } })?.data?.statusMessage || 'Ошибка входа'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div v-if="isOpen" class="modal-backdrop" @click.self="emit('close')">
    <div class="modal-box" style="max-width: 400px">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px">
        <h3 style="font-size: 19px">Вход в СБР</h3>
        <button type="button" class="btn btn-outline" style="padding: 4px 10px" @click="emit('close')">✕</button>
      </div>

      <div v-if="errorMsg" style="background: var(--danger-soft); color: var(--danger); padding: 10px; border-radius: 8px; font-size: 13px; margin-bottom: 12px">
        {{ errorMsg }}
      </div>

      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label for="auth-email" class="form-label">Корпоративный Email</label>
          <input id="auth-email" v-model="email" type="email" class="form-control" required>
        </div>

        <div class="form-group">
          <label for="auth-pass" class="form-label">Пароль</label>
          <input id="auth-pass" v-model="password" type="password" class="form-control" required>
        </div>

        <button type="submit" class="btn btn-primary" style="width: 100%" :disabled="loading">
          {{ loading ? 'Вход...' : 'Войти' }}
        </button>
      </form>

      <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 12px; color: var(--text-muted)">
        <div style="margin-bottom: 6px">Быстрый вход (пароль: <code>password123</code>):</div>
        <div style="display: flex; gap: 6px; flex-wrap: wrap">
          <button type="button" class="btn btn-outline" style="padding: 4px 8px; font-size: 12px" @click="email = 'ivanov@sbr.ru'; password = 'password123'">
            Иван Иванов (Руководитель)
          </button>
          <button type="button" class="btn btn-outline" style="padding: 4px 8px; font-size: 12px" @click="email = 'sokolova@sbr.ru'; password = 'password123'">
            Елена Соколова (Сотрудник)
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
