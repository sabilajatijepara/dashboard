<template>
  <fieldset style="border:0;padding:0;margin:0;display:grid;gap:12px;">
    <legend style="font-size:13px;font-weight:800;color:var(--md-on-surface-variant);margin-bottom:8px;">Kategori</legend>

    <div v-if="loading" style="display:flex;gap:8px;align-items:center;">
      <span class="md-loading" /> Memuat kategori
    </div>

    <div v-else style="display:grid;gap:12px;">
      <div v-if="categories.length" style="display:flex;flex-wrap:wrap;gap:8px;">
        <label
          v-for="category in categories"
          :key="category.id"
          style="min-height:48px;display:flex;align-items:center;gap:10px;border:1px solid var(--md-outline);border-radius:24px;padding:0 16px;cursor:pointer;"
        >
          <input
            type="checkbox"
            :value="category.name"
            :checked="selected.includes(category.name)"
            @change="toggleCategory(category.name)"
          />
          <span>
            {{ category.name }}
            <span v-if="category.name_en" style="opacity:0.65;font-size:12px;"> / {{ category.name_en }}</span>
          </span>
        </label>
      </div>
      <p v-else style="margin:0;font-size:13px;color:var(--md-on-surface-variant);">
        Belum ada kategori. Tambahkan kategori baru di bawah ini.
      </p>

      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;">
        <div class="md-text-field" style="flex:1;min-width:min(100%, 220px);">
          <label :for="inputId">Tambah kategori baru</label>
          <textarea
            :id="inputId"
            v-model="newCategoryName"
            rows="1"
            placeholder="cth: Meja Makan, Kursi Tamu (pisah koma / Enter)"
            style="min-height:48px;resize:vertical;"
            :disabled="isAdding"
            @keydown.enter="onEnterKey"
          />
        </div>
        <button
          type="button"
          class="md-tonal-button"
          style="min-height:48px;"
          :disabled="isAdding || !parsedNames.length"
          @click="handleAddCategory"
        >
          <span v-if="isAdding" class="md-loading" />
          <template v-else>
            <Icon name="tabler:plus" size="18" />
            Tambah{{ parsedNames.length > 1 ? ` (${parsedNames.length})` : '' }}
          </template>
        </button>
      </div>
      <p v-if="addError" class="md-field-error" role="alert" style="margin:0;">{{ addError }}</p>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'

export interface CategoryItem {
  id: string
  name: string
  slug?: string
  name_en?: string
  slug_en?: string
}

const props = withDefaults(defineProps<{
  modelValue: string[]
  categories: CategoryItem[]
  loading?: boolean
}>(), {
  loading: false
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
  (e: 'category-created', category: CategoryItem): void
}>()

const { request } = useAdminApi()
const inputId = `new-category-${useId()}`
const newCategoryName = ref('')
const isAdding = ref(false)
const addError = ref('')

const selected = computed(() => props.modelValue || [])

const parsedNames = computed(() => {
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of newCategoryName.value.split(/[,\n]+/)) {
    const name = raw.trim()
    if (!name) continue
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(name)
  }
  return result
})

function onEnterKey(event: KeyboardEvent) {
  if (event.shiftKey) return
  event.preventDefault()
  handleAddCategory()
}

function toggleCategory(name: string) {
  const next = selected.value.includes(name)
    ? selected.value.filter((item) => item !== name)
    : [...selected.value, name]
  emit('update:modelValue', next)
}

async function handleAddCategory() {
  const names = parsedNames.value
  if (!names.length || isAdding.value) return

  addError.value = ''
  isAdding.value = true

  const nextSelected = [...selected.value]
  const failed: Array<{ name: string; reason: string }> = []

  try {
    for (const name of names) {
      const existing = props.categories.find(
        (item) => item.name.trim().toLowerCase() === name.toLowerCase()
      )
      if (existing) {
        if (!nextSelected.includes(existing.name)) {
          nextSelected.push(existing.name)
        }
        continue
      }

      try {
        const res = await request<{ success: boolean; id: string; category: CategoryItem }>('/api/admin/categories', {
          method: 'POST',
          body: { name }
        })

        const created = res.category || { id: res.id, name }
        emit('category-created', created)

        if (!nextSelected.includes(created.name)) {
          nextSelected.push(created.name)
        }
      } catch (err: any) {
        const reason =
          err?.data?.statusMessage ||
          err?.data?.message ||
          err?.statusMessage ||
          'Gagal ditambahkan'
        failed.push({ name, reason })
      }
    }

    if (nextSelected.length !== selected.value.length) {
      emit('update:modelValue', nextSelected)
    }

    if (failed.length) {
      newCategoryName.value = failed.map((item) => item.name).join(', ')
      addError.value =
        failed.length === 1
          ? `${failed[0].name}: ${failed[0].reason}`
          : `Sebagian kategori gagal ditambahkan: ${failed.map((item) => `${item.name} (${item.reason})`).join('; ')}`
    } else {
      newCategoryName.value = ''
    }
  } finally {
    isAdding.value = false
  }
}
</script>
