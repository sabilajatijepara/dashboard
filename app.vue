<template class="antialiased">
  <NuxtPage />
</template>

<script setup>
useTheme();

useHead({
  link: [
    { rel: "icon", href: "/favicon.ico" },
  ],
  htmlAttrs: {
    lang: "id",
  },
});
</script>
