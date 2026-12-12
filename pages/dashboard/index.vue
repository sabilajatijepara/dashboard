<script setup>
import NavBarDash from "../../components/NavBarDash";

definePageMeta({ middleware: "auth" });
</script>

<template>
  <div class="dashboard-shell">
    <NavBarDash />
    <main class="dashboard-main">
      <div class="md-page">
        <header class="md-page-header">
          <div>
            <h1 class="md-page-title md-home-title">Kelola katalog</h1>
            <p class="md-page-subtitle">Atur produk dan konten utama Sabilajati.</p>
          </div>
        </header>

        <NuxtLink to="/dashboard/products" class="md-home-feature">
          <span>
            <h2>Produk</h2>
            <p>Tambah, edit, dan susun katalog produk.</p>
            <span class="md-filled-button">Kelola produk</span>
          </span>
          <span class="md-home-feature-icon" aria-hidden="true"><Icon name="tabler:package" size="52" /></span>
        </NuxtLink>

        <section class="md-home-secondary" aria-labelledby="secondary-content-title">
          <h2 id="secondary-content-title" class="md-section-title">Konten lainnya</h2>
          <div class="md-home-links">
          <NuxtLink to="/dashboard/categories" class="md-home-link">
            <span class="md-home-link-icon" aria-hidden="true"><Icon name="tabler:category" size="24" /></span>
            <span><strong style="display:block;">Kategori</strong><span class="md-list-item-subtitle">Kelola pengelompokan produk</span></span>
            <Icon name="tabler:chevron-right" size="20" aria-hidden="true" />
          </NuxtLink>
          <NuxtLink to="/dashboard/slider" class="md-home-link">
            <span class="md-home-link-icon" aria-hidden="true"><Icon name="tabler:slideshow" size="24" /></span>
            <span><strong style="display:block;">Slider</strong><span class="md-list-item-subtitle">Atur visual utama website</span></span>
            <Icon name="tabler:chevron-right" size="20" aria-hidden="true" />
          </NuxtLink>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
