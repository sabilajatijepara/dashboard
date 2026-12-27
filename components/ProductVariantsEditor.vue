<template>
  <div class="md-card md-card-high" style="padding:20px;display:grid;gap:16px;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
      <div>
        <h2 style="font-size:16px;font-weight:800;margin:0;">Varian Produk (Opsional)</h2>
        <p style="font-size:13px;color:var(--md-on-surface-variant);margin:4px 0 0;">
          Tambahkan variasi ukuran, material, atau finishing dengan harga masing-masing. Harga utama produk akan mengikuti harga varian terendah.
        </p>
      </div>
      <button type="button" class="md-tonal-button" @click="addVariant">
        <Icon name="tabler:plus" size="18" /> Tambah varian
      </button>
    </div>

    <div v-if="variants.length === 0" style="font-size:13px;color:var(--md-on-surface-variant);padding:12px;border:1px dashed var(--md-outline);border-radius:12px;text-align:center;">
      Belum ada varian. Produk akan menggunakan harga tunggal di atas.
    </div>

    <div v-else style="display:grid;gap:12px;">
      <div
        v-for="(variant, index) in variants"
        :key="variant._key || index"
        style="border:1px solid var(--md-outline);border-radius:16px;padding:16px;display:grid;gap:12px;background:var(--md-surface);"
      >
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:13px;">Varian #{{ index + 1 }}</strong>
          <button
            type="button"
            class="md-icon-button-destructive"
            aria-label="Hapus varian"
            @click="removeVariant(index)"
          >
            <Icon name="tabler:trash" size="18" />
          </button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 200px),1fr));gap:12px;">
          <div class="md-text-field">
            <label :for="`var-label-${index}`">Label varian (ID)</label>
            <input
              :id="`var-label-${index}`"
              :value="variant.label"
              placeholder="cth: 200 x 100 cm · Natural"
              required
              @input="updateField(index, 'label', ($event.target as HTMLInputElement).value)"
            />
          </div>

          <div class="md-text-field">
            <label :for="`var-label-en-${index}`">Label varian (EN)</label>
            <input
              :id="`var-label-en-${index}`"
              :value="variant.label_en"
              placeholder="e.g. 200 x 100 cm · Natural"
              @input="updateField(index, 'label_en', ($event.target as HTMLInputElement).value)"
            />
          </div>

          <div class="md-text-field">
            <label :for="`var-price-${index}`">Harga varian (IDR)</label>
            <input
              :id="`var-price-${index}`"
              :value="formatRupiahInput(variant.price)"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="cth: 600.000"
              required
              @input="handleVariantPriceInput(index, $event)"
            />
          </div>

          <div class="md-text-field">
            <label :for="`var-sku-${index}`">SKU (Opsional)</label>
            <input
              :id="`var-sku-${index}`"
              :value="variant.sku"
              placeholder="cth: SBJ-01-NAT"
              @input="updateField(index, 'sku', ($event.target as HTMLInputElement).value)"
            />
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
          <div v-if="productImages.length > 0" class="md-text-field" style="flex:1;min-width:200px;">
            <label :for="`var-img-${index}`">Foto khusus varian (Opsional)</label>
            <select
              :id="`var-img-${index}`"
              :value="variant.imageURL || ''"
              style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--md-outline);background:transparent;"
              @change="updateField(index, 'imageURL', ($event.target as HTMLSelectElement).value)"
            >
              <option value="">Ikuti foto utama produk</option>
              <option v-for="(img, imgIdx) in productImages" :key="imgIdx" :value="img">
                Gambar #{{ imgIdx + 1 }}
              </option>
            </select>
          </div>

          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;min-height:40px;font-size:14px;">
            <input
              type="checkbox"
              :checked="variant.inStock !== false"
              @change="updateField(index, 'inStock', ($event.target as HTMLInputElement).checked)"
            />
            Tersedia (In Stock)
          </label>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { formatRupiahInput, applyRupiahMask } from '../utils/currency'

export interface VariantFormItem {
  _key?: string
  id?: string
  label: string
  label_en?: string
  price: number
  sku?: string
  imageURL?: string
  inStock?: boolean
}

const props = withDefaults(defineProps<{
  modelValue: VariantFormItem[]
  productImages?: string[]
}>(), {
  productImages: () => []
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: VariantFormItem[]): void
}>()

const variants = computed(() => props.modelValue || [])

function addVariant() {
  const next = [
    ...variants.value,
    {
      _key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: '',
      label_en: '',
      price: 0,
      sku: '',
      imageURL: '',
      inStock: true
    }
  ]
  emit('update:modelValue', next)
}

function removeVariant(index: number) {
  const next = variants.value.filter((_, i) => i !== index)
  emit('update:modelValue', next)
}

function updateField<K extends keyof VariantFormItem>(index: number, key: K, value: VariantFormItem[K]) {
  const next = variants.value.map((item, i) => (i === index ? { ...item, [key]: value } : item))
  emit('update:modelValue', next)
}

function handleVariantPriceInput(index: number, event: Event) {
  const parsed = applyRupiahMask(event)
  updateField(index, 'price', parsed === '' ? 0 : parsed)
}
</script>
