<template>
  <dialog ref="dialog" class="md-dialog" @cancel="$emit('cancel')">
    <h2>{{ title }}</h2>
    <p>{{ message }}</p>
    <div class="md-dialog-actions">
      <button type="button" class="md-text-button" @click="$emit('cancel')">{{ cancelText }}</button>
      <button
        type="button"
        class="md-text-button"
        style="color: var(--md-sys-color-error);"
        @click="$emit('confirm')"
      >
        {{ confirmText }}
      </button>
    </div>
  </dialog>
</template>

<script setup>
import { ref, watch } from "vue";

const props = defineProps({
  open: Boolean,
  title: { type: String, default: "Hapus data?" },
  message: { type: String, default: "Tindakan ini tidak dapat dibatalkan." },
  confirmText: { type: String, default: "Hapus" },
  cancelText: { type: String, default: "Batal" },
});
defineEmits(["confirm", "cancel"]);

const dialog = ref(null);
watch(() => props.open, (open) => {
  if (!dialog.value) return;
  if (open && !dialog.value.open) dialog.value.showModal();
  if (!open && dialog.value.open) dialog.value.close();
});
</script>
