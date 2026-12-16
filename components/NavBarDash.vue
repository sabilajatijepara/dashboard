<template>
  <header class="md-app-bar">
    <div style="display:flex;align-items:center;gap:10px;min-width:0;">
      <span
        style="width:32px;height:32px;border-radius:10px;background:var(--md-sys-color-primary-container);color:var(--md-sys-color-on-primary-container);display:grid;place-items:center;flex-shrink:0;"
        aria-hidden="true"
      >
        <Icon name="tabler:armchair-2" size="18" />
      </span>
      <h1 class="md-app-bar-title">Sabilajati Admin</h1>
    </div>
    <div class="md-app-bar-actions">
      <a
        href="https://sabilajati.com"
        target="_blank"
        rel="noopener noreferrer"
        class="md-icon-button"
        aria-label="Buka sabilajati.com"
        title="Buka sabilajati.com"
        style="text-decoration:none;"
      >
        <Icon name="tabler:external-link" size="20" aria-hidden="true" />
      </a>
      <button
        type="button"
        class="md-icon-button"
        :aria-label="theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'"
        @click="toggleTheme"
      >
        <Icon :name="theme === 'dark' ? 'tabler:sun' : 'tabler:moon'" size="20" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="md-icon-button"
        aria-label="Keluar"
        @click="logoutOpen = true"
      >
        <Icon name="tabler:logout" size="20" aria-hidden="true" />
      </button>
    </div>
  </header>

  <nav class="md-navigation-rail" aria-label="Navigasi utama">
    <NuxtLink to="/dashboard" class="md-nav-rail-brand" aria-label="Beranda Sabilajati Admin">
      <span
        style="width:34px;height:34px;border-radius:10px;background:var(--md-sys-color-primary);color:var(--md-sys-color-on-primary);display:grid;place-items:center;flex-shrink:0;"
        aria-hidden="true"
      >
        <Icon name="tabler:armchair-2" size="20" />
      </span>
      <span class="md-nav-rail-brand-text">
        <strong style="font-size:14px;line-height:18px;font-weight:700;letter-spacing:-0.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Sabilajati</strong>
        <span style="font-size:11px;line-height:14px;color:var(--md-sys-color-on-surface-variant);">Admin Console</span>
      </span>
    </NuxtLink>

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
        <Icon :name="menu.icon" size="20" aria-hidden="true" />
      </span>
      <span>{{ menu.name }}</span>
    </NuxtLink>

    <div class="md-nav-rail-footer">
      <a
        href="https://sabilajati.com"
        target="_blank"
        rel="noopener noreferrer"
        class="md-nav-item"
      >
        <span class="md-nav-icon">
          <Icon name="tabler:world" size="20" aria-hidden="true" />
        </span>
        <span>sabilajati.com</span>
      </a>
      <button
        type="button"
        class="md-nav-item"
        style="border:0;background:transparent;text-align:left;cursor:pointer;"
        @click="toggleTheme"
      >
        <span class="md-nav-icon">
          <Icon :name="theme === 'dark' ? 'tabler:sun' : 'tabler:moon'" size="20" aria-hidden="true" />
        </span>
        <span>{{ theme === 'dark' ? 'Mode Terang' : 'Mode Gelap' }}</span>
      </button>
      <button
        type="button"
        class="md-nav-item"
        style="border:0;background:transparent;text-align:left;cursor:pointer;color:var(--md-sys-color-error);"
        @click="logoutOpen = true"
      >
        <span class="md-nav-icon">
          <Icon name="tabler:logout" size="20" aria-hidden="true" />
        </span>
        <span>Keluar</span>
      </button>
    </div>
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
        <Icon :name="menu.icon" size="22" aria-hidden="true" />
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
  { name: "Audit Log", shortName: "Log", link: "/dashboard/audit-logs", icon: "tabler:history" },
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
