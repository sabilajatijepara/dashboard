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
      <div class="md-page">
        <header class="md-page-header">
          <div>
            <h2 class="md-page-title">Kelola katalog</h2>
            <p class="md-page-subtitle">Atur produk, konten utama, dan daftar email newsletter Sabilajati.</p>
          </div>
        </header>

        <section class="md-stat-grid" aria-label="Ringkasan data">
          <div class="md-stat-card">
            <span class="md-stat-label">Produk</span>
            <strong class="md-stat-value">{{ loadingStats ? "…" : (stats ? stats.products : "-") }}</strong>
            <span class="md-stat-meta">Total item katalog</span>
          </div>
          <div class="md-stat-card">
            <span class="md-stat-label">Kategori</span>
            <strong class="md-stat-value">{{ loadingStats ? "…" : (stats ? stats.categories : "-") }}</strong>
            <span class="md-stat-meta">Pengelompokan aktif</span>
          </div>
          <div class="md-stat-card">
            <span class="md-stat-label">Slider</span>
            <strong class="md-stat-value">{{ loadingStats ? "…" : (stats ? stats.sliders : "-") }}</strong>
            <span class="md-stat-meta">Visual beranda</span>
          </div>
          <div class="md-stat-card">
            <span class="md-stat-label">Newsletter</span>
            <strong class="md-stat-value">{{ loadingStats ? "…" : (stats ? stats.newsletterActive : "-") }}</strong>
            <span class="md-stat-meta">
              <template v-if="stats">Aktif dari {{ stats.newsletters }} email</template>
              <template v-else>Email aktif terdaftar</template>
            </span>
          </div>
        </section>

        <NuxtLink to="/dashboard/products" class="md-home-feature">
          <span>
            <h2>Produk</h2>
            <p>Tambah, edit, dan susun katalog produk beserta varian harga.</p>
            <span class="md-filled-button">Kelola produk</span>
          </span>
          <span class="md-home-feature-icon" aria-hidden="true">
            <Icon name="tabler:package" size="40" />
          </span>
        </NuxtLink>

        <section aria-labelledby="secondary-content-title">
          <h3 id="secondary-content-title" class="md-section-title">Konten & pelanggan</h3>
          <div class="md-home-links">
            <NuxtLink to="/dashboard/categories" class="md-home-link">
              <span class="md-home-link-icon" aria-hidden="true">
                <Icon name="tabler:category" size="22" />
              </span>
              <span>
                <strong class="md-title-medium" style="display:block;">Kategori</strong>
                <span class="md-list-item-subtitle">Kelola pengelompokan produk</span>
              </span>
              <Icon name="tabler:chevron-right" size="20" aria-hidden="true" />
            </NuxtLink>

            <NuxtLink to="/dashboard/slider" class="md-home-link">
              <span class="md-home-link-icon" aria-hidden="true">
                <Icon name="tabler:slideshow" size="22" />
              </span>
              <span>
                <strong class="md-title-medium" style="display:block;">Slider</strong>
                <span class="md-list-item-subtitle">Atur visual, edit & urutan slide</span>
              </span>
              <Icon name="tabler:chevron-right" size="20" aria-hidden="true" />
            </NuxtLink>

            <NuxtLink to="/dashboard/newsletter" class="md-home-link">
              <span class="md-home-link-icon" aria-hidden="true">
                <Icon name="tabler:mail" size="22" />
              </span>
              <span>
                <strong class="md-title-medium" style="display:block;">Newsletter</strong>
                <span class="md-list-item-subtitle">Lihat email terdaftar & ekspor CSV</span>
              </span>
              <Icon name="tabler:chevron-right" size="20" aria-hidden="true" />
            </NuxtLink>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
