<template>
  <div class="md-snackbar" :data-visible="visible" role="status" aria-live="polite">
    <span>{{ message }}</span>
  </div>
</template>

<script setup>
defineProps({ visible: Boolean, message: { type: String, default: "" } });
</script>
