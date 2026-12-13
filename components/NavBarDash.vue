<template>
  <header class="md-app-bar">
    <h1 class="md-app-bar-title">Sabilajati Admin</h1>
    <div class="md-app-bar-actions">
      <button
        type="button"
        class="md-icon-button"
        :aria-label="theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'"
        @click="toggleTheme"
      >
        <Icon :name="theme === 'dark' ? 'tabler:sun' : 'tabler:moon'" size="22" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="md-icon-button"
        aria-label="Keluar"
        @click="logoutOpen = true"
      >
        <Icon name="tabler:logout" size="22" aria-hidden="true" />
      </button>
    </div>
  </header>

  <nav class="md-navigation-rail" aria-label="Navigasi utama">
    <div class="md-nav-rail-brand" aria-hidden="true">
      <Icon name="tabler:layout-dashboard" size="24" />
    </div>
    <NuxtLink
      v-for="menu in menus"
      :key="menu.link"
      :to="menu.link"
      class="md-nav-item"
      :class="{ 'router-link-exact-active': isActive(menu.link) }"
      :aria-current="isActive(menu.link) ? 'page' : undefined"
      :aria-label="menu.name"
    >
      <span class="md-nav-icon">
        <Icon :name="menu.icon" size="24" aria-hidden="true" />
      </span>
      <span>{{ menu.shortName || menu.name }}</span>
    </NuxtLink>
  </nav>

  <nav class="md-navigation-bar" aria-label="Navigasi utama">
    <NuxtLink
      v-for="menu in menus"
      :key="menu.link"
      :to="menu.link"
      class="md-nav-bar-item"
      :class="{ 'router-link-exact-active': isActive(menu.link) }"
      :aria-current="isActive(menu.link) ? 'page' : undefined"
      :aria-label="menu.name"
    >
      <span class="md-nav-bar-icon">
        <Icon :name="menu.icon" size="24" aria-hidden="true" />
      </span>
      <span class="md-nav-bar-label">{{ menu.shortName || menu.name }}</span>
    </NuxtLink>
  </nav>

  <ConfirmDialog
    :open="logoutOpen"
    title="Keluar dari dashboard?"
    message="Anda perlu masuk kembali untuk mengelola katalog Sabilajati."
    confirm-text="Keluar"
    cancel-text="Batal"
    @confirm="handleLogout"
    @cancel="logoutOpen = false"
  />
</template>

<script setup>
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();
const { theme, toggleTheme } = useTheme();
const getAuth = useFirebaseAuth();
const logoutOpen = ref(false);

const menus = [
  { name: "Beranda", link: "/dashboard", icon: "tabler:home" },
  { name: "Produk", link: "/dashboard/products", icon: "tabler:package" },
  { name: "Kategori", link: "/dashboard/categories", icon: "tabler:category" },
  { name: "Slider", link: "/dashboard/slider", icon: "tabler:slideshow" },
  { name: "Newsletter", shortName: "Email", link: "/dashboard/newsletter", icon: "tabler:mail" },
];

const isActive = (link) => {
  if (link === "/dashboard") return route.path === "/dashboard";
  return route.path === link || route.path.startsWith(`${link}/`);
};

const handleLogout = async () => {
  logoutOpen.value = false;
  const auth = await getAuth();
  const { signOut } = await import("firebase/auth");
  await signOut(auth);
  await router.push("/");
};
</script>
