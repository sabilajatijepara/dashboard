<script setup>
import { ref, onMounted } from "vue";
import { collection, getDocs, query } from "firebase/firestore";
import NavBarDash from "../../../components/NavBarDash";
import { getCloudinaryImageUrl } from "../../../utils/cloudinary";

const slides = ref([]);
const currentIndex = ref(0);
const loading = ref(true);
const loadError = ref(false);
const getDb = useFirebaseDb();
const { request } = useAdminApi();
const snackbar = ref({ visible: false, message: "" });
const pendingDelete = ref(null);
const dialogOpen = ref(false);

const showSnackbar = (message) => {
  snackbar.value = { visible: true, message };
  window.setTimeout(() => { snackbar.value.visible = false; }, 3200);
};

const fetchSlides = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const db = await getDb();
    const snapshot = await getDocs(query(collection(db, "sliders")));
    slides.value = snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => (a.order || 0) - (b.order || 0));
  } catch {
    loadError.value = true;
    showSnackbar("Slider gagal dimuat.");
  } finally {
    loading.value = false;
  }
};

const showSlide = (index) => {
  if (!slides.value.length) return;
  currentIndex.value = (index + slides.value.length) % slides.value.length;
};

const askDelete = (slide) => { pendingDelete.value = slide; dialogOpen.value = true; };
const deleteSlide = async () => {
  if (!pendingDelete.value) return;
  dialogOpen.value = false;
  try {
    await request(`/api/admin/sliders/${pendingDelete.value.id}`, { method: "DELETE" });
    slides.value = slides.value.filter((item) => item.id !== pendingDelete.value.id);
    currentIndex.value = 0;
    showSnackbar("Slider berhasil dihapus.");
  } catch {
    showSnackbar("Slider gagal dihapus.");
  } finally {
    pendingDelete.value = null;
  }
};

definePageMeta({ middleware: "auth" });
onMounted(fetchSlides);
</script>

<template>
  <div class="dashboard-shell">
    <NavBarDash />
    <main class="dashboard-main">
      <div class="md-page">
        <header class="md-page-header">
          <div><h1 class="md-page-title">Slider</h1><p class="md-page-subtitle">{{ slides.length }} slide</p></div>
          <NuxtLink to="/dashboard/slider/add" class="md-filled-button"><Icon name="tabler:plus" size="20" /> Tambah slide</NuxtLink>
        </header>

        <div v-if="loading" class="md-card md-empty" role="status"><span class="md-loading" aria-hidden="true" /><span class="sr-only">Memuat slider</span></div>
        <div v-else-if="loadError" class="md-card md-empty" role="alert">
          <div>
            <h2 style="margin:0 0 4px;">Slider gagal dimuat</h2>
            <p>Periksa koneksi, lalu coba muat ulang daftar slider.</p>
            <button type="button" class="md-tonal-button" style="margin-top:8px;" @click="fetchSlides">Coba lagi</button>
          </div>
        </div>
        <template v-else>
          <div v-if="slides.length === 0" class="md-card md-empty">
            <div><h2 style="margin:0 0 4px;">Belum ada slide</h2><p>Tambahkan slide pertama untuk website.</p><NuxtLink to="/dashboard/slider/add" class="md-tonal-button" style="margin-top:8px;">Tambah slide</NuxtLink></div>
          </div>
          <template v-else>
          <section class="md-card" style="position:relative;height:360px;overflow:hidden;margin-bottom:16px;background:#202124;">
            <div v-for="(slide, index) in slides" :key="slide.id" :aria-hidden="index !== currentIndex" style="position:absolute;inset:0;transition:opacity 220ms ease;" :style="{ opacity: index === currentIndex ? 1 : 0 }">
              <img v-if="slide.imageURL" :src="getCloudinaryImageUrl(slide.imageURL, 1280)" :alt="slide.title || 'Slide'" width="1280" height="360" :loading="index === currentIndex ? 'eager' : 'lazy'" :fetchpriority="index === currentIndex ? 'high' : 'auto'" decoding="async" style="width:100%;height:100%;object-fit:cover;" />
              <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(29,27,32,.88),rgba(29,27,32,.56));display:flex;align-items:center;padding:32px;color:white;">
                <div style="max-width:560px;"><h2 style="font-size:clamp(26px,5vw,44px);margin:0;">{{ slide.title }}</h2><p v-if="slide.description">{{ slide.description }}</p></div>
              </div>
            </div>
            <div v-if="slides.length > 1" style="position:absolute;z-index:2;inset:50% 8px auto;transform:translateY(-50%);display:flex;justify-content:space-between;pointer-events:none;">
              <button type="button" class="md-icon-button" aria-label="Slide sebelumnya" style="background:var(--md-surface);pointer-events:auto;" @click="showSlide(currentIndex - 1)"><Icon name="tabler:chevron-left" size="22" aria-hidden="true" /></button>
              <button type="button" class="md-icon-button" aria-label="Slide berikutnya" style="background:var(--md-surface);pointer-events:auto;" @click="showSlide(currentIndex + 1)"><Icon name="tabler:chevron-right" size="22" aria-hidden="true" /></button>
            </div>
            <div v-if="slides.length > 1" role="group" aria-label="Pilih slide" style="position:absolute;z-index:2;bottom:8px;left:50%;transform:translateX(-50%);display:flex;gap:2px;">
              <button v-for="(_, index) in slides" :key="index" type="button" :aria-label="`Tampilkan slide ${index + 1}`" :aria-current="index === currentIndex ? 'true' : undefined" @click="showSlide(index)" style="width:44px;height:44px;display:grid;place-items:center;border:0;background:transparent;">
                <span aria-hidden="true" style="width:12px;height:12px;border-radius:50%;background:white;" :style="{ opacity: index === currentIndex ? 1 : .45 }"></span>
              </button>
            </div>
            <p aria-live="polite" aria-atomic="true" style="position:absolute;z-index:2;right:16px;bottom:16px;margin:0;color:white;text-shadow:0 1px 3px #000;">Slide {{ currentIndex + 1 }} dari {{ slides.length }}</p>
          </section>

          <section class="md-card">
            <ul class="md-list">
              <li v-for="slide in slides" :key="slide.id" class="md-list-item">
                <img :src="getCloudinaryImageUrl(slide.imageURL || '/icon.png', 144)" :alt="slide.title || 'Slider'" width="72" height="72" loading="lazy" decoding="async" style="object-fit:cover;border-radius:12px;" />
                <div class="md-list-item-copy"><div class="md-list-item-title">{{ slide.title || "Slide tanpa judul" }}</div><div class="md-list-item-subtitle">{{ slide.description || "Tanpa deskripsi" }}</div></div>
                <button type="button" class="md-icon-button-destructive" aria-label="Hapus slide" @click="askDelete(slide)"><Icon name="tabler:trash" size="20" /></button>
              </li>
            </ul>
          </section>
          </template>
        </template>
      </div>
    </main>
    <ConfirmDialog :open="dialogOpen" title="Hapus slide?" :message="pendingDelete ? `Slide “${pendingDelete.title || 'Tanpa judul'}” akan dihapus permanen.` : ''" @confirm="deleteSlide" @cancel="dialogOpen = false" />
    <AppSnackbar :visible="snackbar.visible" :message="snackbar.message" />
  </div>
</template>
