<script setup lang="ts">
import { ref, onMounted } from "vue";
import NavBarDash from "../../components/NavBarDash";

interface DashboardStats {
  products: number;
  categories: number;
  sliders: number;
  newsletters: number;
  newsletterActive: number;
}

const { request } = useAdminApi();
const stats = ref<DashboardStats | null>(null);
const loadingStats = ref(true);

const quickActions = [
  { label: "Tambah slide beranda", to: "/dashboard/slider/add", icon: "tabler:photo-plus" },
  { label: "Kelola kategori produk", to: "/dashboard/categories", icon: "tabler:category" },
  { label: "Ekspor data newsletter", to: "/dashboard/newsletter", icon: "tabler:download" },
  { label: "Lihat audit log admin", to: "/dashboard/audit-logs", icon: "tabler:history" },
];

const fetchStats = async () => {
  loadingStats.value = true;
  try {
    const response = await request<{ success: boolean; stats: DashboardStats }>("/api/admin/stats");
    if (response?.stats) stats.value = response.stats;
  } catch {
    stats.value = null;
  } finally {
    loadingStats.value = false;
  }
};

definePageMeta({ middleware: "auth", ssr: false });
onMounted(fetchStats);
</script>

<template>
  <div class="dashboard-shell">
    <NavBarDash />
    <main class="dashboard-main">
      <div class="md-page space-y-6">
        <!-- Dashboard Header -->
        <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b sj-divider">
          <div>
            <span class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider sj-accent-text mb-1">
              <Icon name="tabler:layout-dashboard" size="14" aria-hidden="true" />
              <span>Ringkasan</span>
            </span>
            <h1 class="text-2xl sm:text-3xl font-bold tracking-tight">
              Kelola <span class="sj-accent-text">Katalog</span>
            </h1>
            <p class="mt-1 text-sm sj-muted-text">
              Atur produk, konten utama, dan daftar email newsletter Sabilajati.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-full sj-pill-outline transition"
              :disabled="loadingStats"
              @click="fetchStats"
            >
              <Icon name="tabler:refresh" size="15" :class="{ 'animate-spin': loadingStats }" aria-hidden="true" />
              <span>Segarkan</span>
            </button>
            <NuxtLink
              to="/dashboard/products/add"
              class="inline-flex items-center gap-1.5 text-sm font-semibold bg-amber-800 hover:bg-amber-900 text-white px-4 py-2 rounded-full transition shadow-sm"
            >
              <Icon name="tabler:plus" size="16" aria-hidden="true" />
              <span>Tambah produk</span>
            </NuxtLink>
          </div>
        </header>

        <!-- Bento Row 1: KPI Cards -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Ringkasan data">
          <NuxtLink to="/dashboard/products" class="sj-card rounded-2xl p-5 flex flex-col justify-between transition">
            <div class="flex items-center justify-between gap-3">
              <span class="text-xs font-semibold uppercase tracking-wider sj-muted-text">Produk</span>
              <span class="w-9 h-9 rounded-xl sj-icon-badge flex items-center justify-center">
                <Icon name="tabler:package" size="18" aria-hidden="true" />
              </span>
            </div>
            <div class="mt-4">
              <div v-if="loadingStats" class="sj-skeleton h-9 w-16" />
              <strong v-else class="text-3xl font-bold tracking-tight tabular-nums block">
                {{ stats ? stats.products : "-" }}
              </strong>
              <span class="mt-1 text-xs sj-muted-text block">Total item katalog</span>
            </div>
          </NuxtLink>

          <NuxtLink to="/dashboard/categories" class="sj-card rounded-2xl p-5 flex flex-col justify-between transition">
            <div class="flex items-center justify-between gap-3">
              <span class="text-xs font-semibold uppercase tracking-wider sj-muted-text">Kategori</span>
              <span class="w-9 h-9 rounded-xl sj-icon-badge flex items-center justify-center">
                <Icon name="tabler:category" size="18" aria-hidden="true" />
              </span>
            </div>
            <div class="mt-4">
              <div v-if="loadingStats" class="sj-skeleton h-9 w-16" />
              <strong v-else class="text-3xl font-bold tracking-tight tabular-nums block">
                {{ stats ? stats.categories : "-" }}
              </strong>
              <span class="mt-1 text-xs sj-muted-text block">Pengelompokan aktif</span>
            </div>
          </NuxtLink>

          <NuxtLink to="/dashboard/slider" class="sj-card rounded-2xl p-5 flex flex-col justify-between transition">
            <div class="flex items-center justify-between gap-3">
              <span class="text-xs font-semibold uppercase tracking-wider sj-muted-text">Slider</span>
              <span class="w-9 h-9 rounded-xl sj-icon-badge flex items-center justify-center">
                <Icon name="tabler:slideshow" size="18" aria-hidden="true" />
              </span>
            </div>
            <div class="mt-4">
              <div v-if="loadingStats" class="sj-skeleton h-9 w-16" />
              <strong v-else class="text-3xl font-bold tracking-tight tabular-nums block">
                {{ stats ? stats.sliders : "-" }}
              </strong>
              <span class="mt-1 text-xs sj-muted-text block">Visual beranda</span>
            </div>
          </NuxtLink>

          <NuxtLink to="/dashboard/newsletter" class="sj-card rounded-2xl p-5 flex flex-col justify-between transition">
            <div class="flex items-center justify-between gap-3">
              <span class="text-xs font-semibold uppercase tracking-wider sj-muted-text">Newsletter</span>
              <span class="w-9 h-9 rounded-xl sj-icon-badge flex items-center justify-center">
                <Icon name="tabler:mail" size="18" aria-hidden="true" />
              </span>
            </div>
            <div class="mt-4">
              <div v-if="loadingStats" class="sj-skeleton h-9 w-16" />
              <strong v-else class="text-3xl font-bold tracking-tight tabular-nums block">
                {{ stats ? stats.newsletterActive : "-" }}
              </strong>
              <span class="mt-1 text-xs sj-muted-text block">
                <template v-if="stats">Aktif dari {{ stats.newsletters }} email</template>
                <template v-else>Email aktif terdaftar</template>
              </span>
            </div>
          </NuxtLink>
        </section>

        <!-- Bento Row 2: Asymmetric Feature + Quick Actions -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-7 relative overflow-hidden rounded-3xl bg-stone-900 text-white p-6 sm:p-8 flex flex-col justify-between">
            <div
              class="absolute inset-0 pointer-events-none"
              style="background: radial-gradient(circle at 90% 25%, rgba(180, 83, 9, 0.32), transparent 55%);"
            />
            <div class="relative z-10">
              <span class="inline-block text-xs font-semibold uppercase tracking-wider text-amber-300 mb-2">
                Katalog Utama
              </span>
              <h2 class="text-2xl sm:text-3xl font-bold tracking-tight">Produk Mebel</h2>
              <p class="mt-2 text-sm text-stone-300 leading-relaxed max-w-lg">
                Tambah, edit, dan susun katalog produk mebel beserta varian harga, material, dan galeri foto.
              </p>
            </div>
            <div class="relative z-10 mt-6 flex flex-wrap items-center gap-3">
              <NuxtLink
                to="/dashboard/products"
                class="inline-flex items-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-full bg-white text-stone-900 hover:bg-stone-100 transition"
              >
                <span>Kelola produk</span>
                <Icon name="tabler:arrow-right" size="16" aria-hidden="true" />
              </NuxtLink>
              <NuxtLink
                to="/dashboard/products/add"
                class="inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white transition"
              >
                <Icon name="tabler:plus" size="16" aria-hidden="true" />
                <span>Tambah baru</span>
              </NuxtLink>
            </div>
          </div>

          <div class="lg:col-span-5 sj-card rounded-3xl p-6 flex flex-col justify-between">
            <div>
              <h2 class="text-base font-bold tracking-tight">Pintasan Cepat</h2>
              <p class="mt-0.5 text-xs sj-muted-text">Akses cepat ke tugas yang paling sering dilakukan.</p>
              <div class="mt-4 space-y-2">
                <NuxtLink
                  v-for="action in quickActions"
                  :key="action.to"
                  :to="action.to"
                  class="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl sj-quick-row transition group"
                >
                  <span class="flex items-center gap-3 min-w-0">
                    <span class="w-8 h-8 rounded-lg sj-icon-badge flex items-center justify-center shrink-0">
                      <Icon :name="action.icon" size="16" aria-hidden="true" />
                    </span>
                    <span class="text-sm font-medium truncate">{{ action.label }}</span>
                  </span>
                  <Icon name="tabler:chevron-right" size="16" class="sj-muted-text group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
                </NuxtLink>
              </div>
            </div>

            <a
              href="https://sabilajati.com"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-4 pt-3 border-t sj-divider flex items-center justify-between text-xs font-semibold sj-accent-text hover:underline"
            >
              <span>Buka website publik sabilajati.com</span>
              <Icon name="tabler:external-link" size="15" aria-hidden="true" />
            </a>
          </div>
        </section>

        <!-- Bento Row 3: Konten & Pelanggan -->
        <section aria-labelledby="secondary-content-title" class="space-y-3">
          <h3 id="secondary-content-title" class="text-base font-bold tracking-tight">
            Konten &amp; <span class="sj-accent-text">pelanggan</span>
          </h3>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <NuxtLink to="/dashboard/categories" class="sj-card rounded-2xl p-5 flex items-center gap-4 transition group">
              <span class="w-11 h-11 rounded-xl sj-icon-badge flex items-center justify-center shrink-0">
                <Icon name="tabler:category" size="22" aria-hidden="true" />
              </span>
              <span class="min-w-0 flex-1">
                <strong class="block text-base font-bold tracking-tight">Kategori</strong>
                <span class="block text-xs sj-muted-text mt-0.5">Kelola pengelompokan produk</span>
              </span>
              <Icon name="tabler:chevron-right" size="18" class="sj-muted-text group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
            </NuxtLink>

            <NuxtLink to="/dashboard/slider" class="sj-card rounded-2xl p-5 flex items-center gap-4 transition group">
              <span class="w-11 h-11 rounded-xl sj-icon-badge flex items-center justify-center shrink-0">
                <Icon name="tabler:slideshow" size="22" aria-hidden="true" />
              </span>
              <span class="min-w-0 flex-1">
                <strong class="block text-base font-bold tracking-tight">Slider</strong>
                <span class="block text-xs sj-muted-text mt-0.5">Atur visual, edit &amp; urutan slide</span>
              </span>
              <Icon name="tabler:chevron-right" size="18" class="sj-muted-text group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
            </NuxtLink>

            <NuxtLink to="/dashboard/newsletter" class="sj-card rounded-2xl p-5 flex items-center gap-4 transition group">
              <span class="w-11 h-11 rounded-xl sj-icon-badge flex items-center justify-center shrink-0">
                <Icon name="tabler:mail" size="22" aria-hidden="true" />
              </span>
              <span class="min-w-0 flex-1">
                <strong class="block text-base font-bold tracking-tight">Newsletter</strong>
                <span class="block text-xs sj-muted-text mt-0.5">Lihat email terdaftar &amp; ekspor CSV</span>
              </span>
              <Icon name="tabler:chevron-right" size="18" class="sj-muted-text group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
            </NuxtLink>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
.sj-divider {
  border-color: var(--md-sys-color-outline-variant);
}

.sj-accent-text {
  color: var(--md-sys-color-primary);
}

.sj-muted-text {
  color: var(--md-sys-color-on-surface-variant);
}

.sj-card {
  background-color: var(--md-sys-color-surface-container-lowest);
  border: 1px solid var(--md-sys-color-outline-variant);
  box-shadow: 0 1px 2px rgba(28, 25, 23, 0.04);
}

.sj-card:hover {
  border-color: rgba(var(--md-state-primary-rgb), 0.45);
  box-shadow: 0 8px 20px -6px rgba(28, 25, 23, 0.08);
}

.sj-icon-badge {
  background-color: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
}

.sj-pill-outline {
  background-color: var(--md-sys-color-surface-container-lowest);
  color: var(--md-sys-color-on-surface);
  border: 1px solid var(--md-sys-color-outline-variant);
}

.sj-pill-outline:hover {
  background-color: var(--md-sys-color-surface-container);
}

.sj-quick-row {
  background-color: var(--md-sys-color-surface-container);
  color: var(--md-sys-color-on-surface);
}

.sj-quick-row:hover {
  background-color: var(--md-sys-color-surface-container-high);
}
</style>
