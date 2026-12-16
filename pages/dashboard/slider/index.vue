<script setup>
import { ref, onMounted, watch } from "vue";
import { collection, getDocs, query } from "firebase/firestore";
import NavBarDash from "../../../components/NavBarDash";
import { getCloudinaryImageUrl } from "../../../utils/cloudinary";

const slides = ref([]);
const currentIndex = ref(0);
const loading = ref(true);
const loadError = ref(false);
const saving = ref(false);
const getDb = useFirebaseDb();
const { request } = useAdminApi();
const snackbar = ref({ visible: false, message: "" });
const pendingDelete = ref(null);
const dialogOpen = ref(false);

const editDialogRef = ref(null);
const editOpen = ref(false);
const editingSlide = ref({ id: "", title: "", description: "", buttonText: "", buttonLink: "" });

watch(editOpen, (open) => {
  if (!editDialogRef.value) return;
  if (open && !editDialogRef.value.open) editDialogRef.value.showModal();
  if (!open && editDialogRef.value.open) editDialogRef.value.close();
});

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
    slides.value = snapshot.docs
      .map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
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

const openEdit = (slide) => {
  editingSlide.value = {
    id: slide.id,
    title: slide.title || "",
    description: slide.description || "",
    buttonText: slide.buttonText || "",
    buttonLink: slide.buttonLink || "",
  };
  editOpen.value = true;
};

const saveEdit = async () => {
  saving.value = true;
  try {
    const target = editingSlide.value;
    await request(`/api/admin/sliders/${target.id}`, {
      method: "PATCH",
      body: {
        title: target.title,
        description: target.description,
        buttonText: target.buttonText,
        buttonLink: target.buttonLink,
      },
    });
    slides.value = slides.value.map((item) =>
      item.id === target.id
        ? {
            ...item,
            title: target.title,
            description: target.description,
            buttonText: target.buttonText,
            buttonLink: target.buttonLink,
          }
        : item
    );
    editOpen.value = false;
    showSnackbar("Slide berhasil diperbarui.");
  } catch {
    showSnackbar("Slide gagal diperbarui.");
  } finally {
    saving.value = false;
  }
};

const moveSlide = async (index, direction) => {
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= slides.value.length) return;

  const list = [...slides.value];
  const [moved] = list.splice(index, 1);
  list.splice(targetIndex, 0, moved);

  const previous = slides.value;
  slides.value = list.map((item, idx) => ({ ...item, order: idx + 1 }));
  currentIndex.value = targetIndex;

  try {
    await Promise.all(
      slides.value.map((item, idx) =>
        request(`/api/admin/sliders/${item.id}`, {
          method: "PATCH",
          body: { order: idx + 1 },
        })
      )
    );
    showSnackbar("Urutan slide disimpan.");
  } catch {
    slides.value = previous;
    showSnackbar("Gagal mengubah urutan slide.");
  }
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
          <div>
            <h2 class="md-page-title">Slider</h2>
            <p class="md-page-subtitle">{{ slides.length }} slide</p>
          </div>
          <NuxtLink to="/dashboard/slider/add" class="md-filled-button">
            <Icon name="tabler:plus" size="20" aria-hidden="true" /> Tambah slide
          </NuxtLink>
        </header>

        <div v-if="loading" class="space-y-4" role="status">
          <div class="sj-skeleton w-full h-[320px] rounded-3xl" />
          <div class="md-card p-4 space-y-3">
            <div v-for="n in 3" :key="n" class="flex items-center gap-4">
              <div class="sj-skeleton w-16 h-16 rounded-xl shrink-0" />
              <div class="flex-1 space-y-2">
                <div class="sj-skeleton h-4 w-48" />
                <div class="sj-skeleton h-3 w-72 max-w-full" />
              </div>
            </div>
          </div>
          <span class="sr-only">Memuat slider</span>
        </div>
        <div v-else-if="loadError" class="md-card md-empty" role="alert">
          <div>
            <h3 class="md-title-medium" style="margin:0 0 4px;">Slider gagal dimuat</h3>
            <p class="md-body-medium" style="margin:0;">Periksa koneksi, lalu coba muat ulang daftar slider.</p>
            <button type="button" class="md-tonal-button" style="margin-top:12px;" @click="fetchSlides">Coba lagi</button>
          </div>
        </div>
        <template v-else>
          <div v-if="slides.length === 0" class="md-card md-empty">
            <div>
              <h3 class="md-title-medium" style="margin:0 0 4px;">Belum ada slide</h3>
              <p class="md-body-medium" style="margin:0;">Tambahkan slide pertama untuk website.</p>
              <NuxtLink to="/dashboard/slider/add" class="md-tonal-button" style="margin-top:12px;">Tambah slide</NuxtLink>
            </div>
          </div>
          <template v-else>
            <section class="md-card rounded-3xl" style="position:relative;height:360px;overflow:hidden;margin-bottom:16px;background:#1c1917;">
              <div
                v-for="(slide, index) in slides"
                :key="slide.id"
                :aria-hidden="index !== currentIndex"
                style="position:absolute;inset:0;transition:opacity 220ms ease;"
                :style="{ opacity: index === currentIndex ? 1 : 0 }"
              >
                <img
                  v-if="slide.imageURL"
                  :src="getCloudinaryImageUrl(slide.imageURL, 1280)"
                  :alt="slide.title || 'Slide'"
                  width="1280"
                  height="360"
                  :loading="index === currentIndex ? 'eager' : 'lazy'"
                  :fetchpriority="index === currentIndex ? 'high' : 'auto'"
                  decoding="async"
                  style="width:100%;height:100%;object-fit:cover;"
                />
                <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(29,27,32,.88),rgba(29,27,32,.56));display:flex;align-items:center;padding:32px;color:white;">
                  <div style="max-width:560px;">
                    <h3 style="font-size:clamp(24px,4vw,40px);margin:0;">{{ slide.title }}</h3>
                    <p v-if="slide.description" style="margin:8px 0 0;">{{ slide.description }}</p>
                  </div>
                </div>
              </div>
              <div v-if="slides.length > 1" style="position:absolute;z-index:2;inset:50% 12px auto;transform:translateY(-50%);display:flex;justify-content:space-between;pointer-events:none;">
                <button type="button" class="md-icon-button liquid-glass-dark" aria-label="Slide sebelumnya" style="color:white;border-radius:9999px;pointer-events:auto;" @click="showSlide(currentIndex - 1)">
                  <Icon name="tabler:chevron-left" size="22" aria-hidden="true" />
                </button>
                <button type="button" class="md-icon-button liquid-glass-dark" aria-label="Slide berikutnya" style="color:white;border-radius:9999px;pointer-events:auto;" @click="showSlide(currentIndex + 1)">
                  <Icon name="tabler:chevron-right" size="22" aria-hidden="true" />
                </button>
              </div>
              <div v-if="slides.length > 1" role="group" aria-label="Pilih slide" style="position:absolute;z-index:2;bottom:8px;left:50%;transform:translateX(-50%);display:flex;gap:2px;">
                <button v-for="(_, index) in slides" :key="index" type="button" :aria-label="`Tampilkan slide ${index + 1}`" :aria-current="index === currentIndex ? 'true' : undefined" style="width:44px;height:44px;display:grid;place-items:center;border:0;background:transparent;" @click="showSlide(index)">
                  <span aria-hidden="true" style="width:12px;height:12px;border-radius:50%;background:white;" :style="{ opacity: index === currentIndex ? 1 : .45 }"></span>
                </button>
              </div>
              <p aria-live="polite" aria-atomic="true" style="position:absolute;z-index:2;right:16px;bottom:16px;margin:0;color:white;text-shadow:0 1px 3px #000;">
                Slide {{ currentIndex + 1 }} dari {{ slides.length }}
              </p>
            </section>

            <section class="md-card">
              <ul class="md-list">
                <li v-for="(slide, index) in slides" :key="slide.id" class="md-list-item">
                  <img
                    :src="getCloudinaryImageUrl(slide.imageURL || '/icon.png', 144)"
                    :alt="slide.title || 'Slider'"
                    width="72"
                    height="72"
                    loading="lazy"
                    decoding="async"
                    style="object-fit:cover;border-radius:8px;"
                  />
                  <div class="md-list-item-copy">
                    <div class="flex items-center gap-2">
                      <span class="md-chip md-chip-tonal" style="height:22px;font-size:11px;padding:0 8px;">#{{ index + 1 }}</span>
                      <div class="md-list-item-title">{{ slide.title || "Slide tanpa judul" }}</div>
                    </div>
                    <div class="md-list-item-subtitle">{{ slide.description || "Tanpa deskripsi" }}</div>
                  </div>
                  <div style="display:flex;align-items:center;">
                    <button
                      type="button"
                      class="md-icon-button"
                      :disabled="index === 0"
                      aria-label="Naikkan urutan slide"
                      @click="moveSlide(index, -1)"
                    >
                      <Icon name="tabler:arrow-up" size="20" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="md-icon-button"
                      :disabled="index === slides.length - 1"
                      aria-label="Turunkan urutan slide"
                      @click="moveSlide(index, 1)"
                    >
                      <Icon name="tabler:arrow-down" size="20" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="md-icon-button"
                      aria-label="Edit slide"
                      @click="openEdit(slide)"
                    >
                      <Icon name="tabler:pencil" size="20" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="md-icon-button-destructive"
                      aria-label="Hapus slide"
                      @click="askDelete(slide)"
                    >
                      <Icon name="tabler:trash" size="20" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              </ul>
            </section>
          </template>
        </template>
      </div>
    </main>

    <dialog ref="editDialogRef" class="md-dialog" style="width:min(480px, calc(100vw - 32px));" @cancel="editOpen = false">
      <h2>Edit slide</h2>
      <form style="display:grid;gap:14px;" @submit.prevent="saveEdit">
        <div class="md-text-field">
          <label for="edit-slide-title">Judul</label>
          <input id="edit-slide-title" v-model="editingSlide.title" />
        </div>
        <div class="md-text-field">
          <label for="edit-slide-desc">Deskripsi</label>
          <textarea id="edit-slide-desc" v-model="editingSlide.description" style="min-height:96px;" />
        </div>
        <div class="md-text-field">
          <label for="edit-slide-btn">Teks tombol</label>
          <input id="edit-slide-btn" v-model="editingSlide.buttonText" />
        </div>
        <div class="md-text-field">
          <label for="edit-slide-link">Link tombol</label>
          <input id="edit-slide-link" v-model="editingSlide.buttonLink" type="url" placeholder="https://..." />
        </div>
        <div class="md-dialog-actions" style="margin-top:8px;">
          <button type="button" class="md-text-button" @click="editOpen = false">Batal</button>
          <button type="submit" class="md-filled-button" :disabled="saving">
            <span v-if="saving" class="md-loading" aria-hidden="true" />
            <span v-else>Simpan</span>
          </button>
        </div>
      </form>
    </dialog>

    <ConfirmDialog
      :open="dialogOpen"
      title="Hapus slide?"
      :message="pendingDelete ? `Slide “${pendingDelete.title || 'Tanpa judul'}” akan dihapus permanen.` : ''"
      @confirm="deleteSlide"
      @cancel="dialogOpen = false"
    />
    <AppSnackbar :visible="snackbar.visible" :message="snackbar.message" />
  </div>
</template>
