<template>
  <header class="md-app-bar">
    <button ref="menuButton" class="md-icon-button md-menu-trigger" type="button" aria-label="Buka menu" aria-controls="dashboard-drawer" :aria-expanded="drawerOpen" @click="openDrawer">
      <Icon name="tabler:menu-2" size="24" aria-hidden="true" />
    </button>
    <strong>Sabilajati Admin</strong>
  </header>

  <nav class="md-navigation-rail" aria-label="Navigasi utama">
    <NuxtLink v-for="menu in menus" :key="menu.name" :to="menu.link" class="md-nav-item" :aria-label="menu.name">
      <span class="md-nav-icon"><Icon :name="menu.icon" size="22" aria-hidden="true" /></span>
      <span>{{ menu.name }}</span>
    </NuxtLink>
  </nav>

  <button v-if="drawerOpen" class="md-scrim" type="button" aria-label="Tutup menu" @click="closeDrawer" />
  <aside
    id="dashboard-drawer"
    ref="drawer"
    class="md-navigation-drawer"
    :data-open="drawerOpen"
    :aria-hidden="!drawerOpen"
    :inert="!drawerOpen"
    :role="drawerOpen ? 'dialog' : undefined"
    :aria-modal="drawerOpen ? 'true' : undefined"
    aria-labelledby="dashboard-drawer-title"
    @keydown="handleDrawerKeydown"
  >
    <div style="height:48px;display:flex;align-items:center;justify-content:space-between;padding-inline:8px;">
      <strong id="dashboard-drawer-title">Menu dashboard</strong>
      <button ref="closeButton" class="md-icon-button" type="button" aria-label="Tutup menu" @click="closeDrawer">
        <Icon name="tabler:x" size="24" aria-hidden="true" />
      </button>
    </div>
    <div style="display:grid;gap:4px;margin-top:12px;">
      <NuxtLink v-for="menu in menus" :key="menu.name" :to="menu.link" class="md-list-item" style="text-decoration:none;color:inherit;" @click="closeDrawer(false)">
        <span class="md-nav-icon"><Icon :name="menu.icon" size="22" aria-hidden="true" /></span>
        <span class="md-list-item-title">{{ menu.name }}</span>
        <Icon name="tabler:chevron-right" size="20" aria-hidden="true" />
      </NuxtLink>
    </div>
  </aside>
</template>

<script setup>
import { nextTick, ref } from "vue";

const drawerOpen = ref(false);
const menuButton = ref(null);
const closeButton = ref(null);
const drawer = ref(null);

const openDrawer = async () => {
  drawerOpen.value = true;
  await nextTick();
  closeButton.value?.focus();
};

const closeDrawer = async (restoreFocus = true) => {
  drawerOpen.value = false;
  if (restoreFocus) {
    await nextTick();
    menuButton.value?.focus();
  }
};

const handleDrawerKeydown = (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    closeDrawer();
    return;
  }

  if (event.key !== "Tab") return;
  const focusable = drawer.value?.querySelectorAll('a[href], button:not(:disabled)');
  if (!focusable?.length) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
};

const menus = [
  { name: "Beranda", link: "/dashboard", icon: "tabler:home" },
  { name: "Produk", link: "/dashboard/products", icon: "tabler:package" },
  { name: "Kategori", link: "/dashboard/categories", icon: "tabler:category" },
  { name: "Slider", link: "/dashboard/slider", icon: "tabler:slideshow" },
];
</script>
