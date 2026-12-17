<script setup lang="ts">
import { CATEGORY_LABELS, type ResourceCategory, type ResourceItem } from '../../shared/types/booking'

const props = defineProps<{
  isOpen: boolean
  editingResource?: ResourceItem | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const { users, refreshAll } = useSbrState()

const title = ref('')
const category = ref<ResourceCategory>('spaces')
const locationOrRole = ref('')
const description = ref('')
const responsibleUserId = ref(1)
const imageUrl = ref('')
const errorMsg = ref('')
const loading = ref(false)

watch(
  () => props.isOpen,
  (open) => {
    if (!open) return
    errorMsg.value = ''
    if (props.editingResource) {
      title.value = props.editingResource.title
      category.value = props.editingResource.category
      locationOrRole.value = props.editingResource.locationOrRole
      description.value = props.editingResource.description
      responsibleUserId.value = props.editingResource.responsibleUserId
      imageUrl.value = props.editingResource.imageUrl
    } else {
      title.value = ''
      category.value = 'spaces'
      locationOrRole.value = ''
      description.value = ''
      responsibleUserId.value = users.value[0]?.id || 1
      imageUrl.value = ''
    }
  },
)

const saveResource = async () => {
  errorMsg.value = ''
  loading.value = true
  try {
    if (props.editingResource) {
      await $fetch(`/api/resources/${props.editingResource.id}`, {
        method: 'PATCH',
        body: {
          title: title.value,
          locationOrRole: locationOrRole.value,
          description: description.value,
          responsibleUserId: Number(responsibleUserId.value),
          imageUrl: imageUrl.value,
        },
      })
    } else {
      await $fetch('/api/resources', {
        method: 'POST',
        body: {
          title: title.value,
          category: category.value,
          locationOrRole: locationOrRole.value,
          description: description.value,
          responsibleUserId: Number(responsibleUserId.value),
          imageUrl: imageUrl.value,
        },
      })
    }
    await refreshAll()
    emit('close')
  } catch (err: unknown) {
    errorMsg.value = (err as { data?: { statusMessage?: string } })?.data?.statusMessage || 'Ошибка сохранения'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div v-if="isOpen" class="modal-backdrop" @click.self="emit('close')">
    <div class="modal-box">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
        <h3 style="font-size: 19px">
          {{ editingResource ? 'Редактировать ресурс' : 'Новый общий ресурс' }}
        </h3>
        <button type="button" class="btn btn-outline" style="padding: 4px 10px" @click="emit('close')">✕</button>
      </div>

      <div v-if="errorMsg" style="background: var(--danger-soft); color: var(--danger); padding: 10px; border-radius: 8px; font-size: 13px; margin-bottom: 12px">
        {{ errorMsg }}
      </div>

      <form @submit.prevent="saveResource">
        <div class="form-group">
          <label for="res-title" class="form-label">Название ресурса</label>
          <input id="res-title" v-model="title" type="text" class="form-control" placeholder="Переговорная №406 или Камера Canon" required>
        </div>

        <div v-if="!editingResource" class="form-group">
          <label for="res-cat" class="form-label">Категория</label>
          <select id="res-cat" v-model="category" class="form-control">
            <option v-for="(label, key) in CATEGORY_LABELS" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>

        <div class="form-group">
          <label for="res-loc" class="form-label">Локация / Должность / Характеристика</label>
          <input id="res-loc" v-model="locationOrRole" type="text" class="form-control" placeholder="4 этаж • до 10 мест" required>
        </div>

        <div class="form-group">
          <label for="res-resp" class="form-label">Ответственный сотрудник</label>
          <select id="res-resp" v-model="responsibleUserId" class="form-control" required>
            <option v-for="u in users" :key="u.id" :value="u.id">
              {{ u.fullName }} ({{ u.position }})
            </option>
          </select>
        </div>

        <div class="form-group">
          <label for="res-desc" class="form-label">Описание</label>
          <textarea id="res-desc" v-model="description" class="form-control" rows="3" required />
        </div>

        <button type="submit" class="btn btn-primary" style="width: 100%" :disabled="loading">
          {{ loading ? 'Сохранение...' : 'Сохранить ресурс' }}
        </button>
      </form>
    </div>
  </div>
</template>
