<script setup>
import { ref } from "vue";
import { useRouter } from "#app";
import NavBarDash from "../../../components/NavBarDash";
import { getCloudinaryImageUrl } from "../../../utils/cloudinary";

const title = ref("");
const description = ref("");
const imageURL = ref("");
const buttonText = ref("");
const buttonLink = ref("");
const loading = ref(false);
const uploading = ref(false);
const snackbar = ref({ visible: false, message: "" });

const { request } = useAdminApi();
const router = useRouter();

const showSnackbar = (message) => {
  snackbar.value = { visible: true, message };
  window.setTimeout(() => { snackbar.value.visible = false; }, 3200);
};

const handleImageUpload = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  uploading.value = true;

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", "Sabilaweb");
  formData.append("cloud_name", "dj6we26m8");
  try {
    const response = await fetch("https://api.cloudinary.com/v1_1/dj6we26m8/image/upload", {
      method: "POST",
      body: formData,
    });
    const data = await response.json();
    if (!data?.secure_url) throw new Error("Upload failed");
    imageURL.value = data.secure_url;
    showSnackbar("Gambar slide berhasil diunggah.");
  } catch {
    showSnackbar("Gagal mengunggah gambar. Silakan coba lagi.");
  } finally {
    uploading.value = false;
  }
};

definePageMeta({
  middleware: "auth",
});

const handleSubmit = async () => {
  loading.value = true;
  try {
    await request("/api/admin/sliders", {
      method: "POST",
      body: {
        title: title.value,
        description: description.value,
        imageURL: imageURL.value,
        buttonText: buttonText.value,
        buttonLink: buttonLink.value,
      },
    });
    showSnackbar("Slide berhasil ditambahkan.");
    window.setTimeout(() => {
      router.push("/dashboard/slider");
    }, 450);
  } catch {
    showSnackbar("Gagal menambahkan slide. Silakan coba lagi.");
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="dashboard-shell">
    <NavBarDash />
    <main class="dashboard-main">
      <div class="md-page" style="max-width:860px;">
        <header class="md-page-header">
          <div>
            <h2 class="md-page-title">Tambah slide</h2>
            <p class="md-page-subtitle">Atur visual dan teks pada slider utama.</p>
          </div>
          <button type="button" class="md-outlined-button" @click="router.back">
            <Icon name="tabler:arrow-left" size="20" aria-hidden="true" /> Kembali
          </button>
        </header>
        <form class="md-card md-card-filled" style="padding:24px;display:grid;gap:20px;" @submit.prevent="handleSubmit">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 280px),1fr));gap:16px;">
            <div class="md-text-field">
              <label for="title">Judul</label>
              <input id="title" v-model="title" />
            </div>
            <div class="md-text-field">
              <label for="buttonText">Teks tombol</label>
              <input id="buttonText" v-model="buttonText" placeholder="Contoh: Lihat katalog" />
            </div>
          </div>
          <div class="md-text-field">
            <label for="description">Deskripsi</label>
            <textarea id="description" v-model="description" />
          </div>
          <div class="md-text-field">
            <label for="buttonLink">Link tombol</label>
            <input id="buttonLink" v-model="buttonLink" type="url" placeholder="https://..." />
          </div>
          <div class="md-card md-card-high" style="padding:20px;">
            <div class="md-text-field">
              <label for="slide-image">Gambar slide</label>
              <input id="slide-image" type="file" accept="image/*" @change="handleImageUpload" />
            </div>
            <p v-if="uploading" style="display:flex;align-items:center;gap:8px;margin:12px 0 0;">
              <span class="md-loading" aria-hidden="true" /> Mengunggah gambar…
            </p>
            <img
              v-if="imageURL"
              :src="getCloudinaryImageUrl(imageURL, 900)"
              alt="Pratinjau slide"
              width="900"
              height="600"
              loading="lazy"
              decoding="async"
              style="width:100%;aspect-ratio:3/2;max-height:260px;object-fit:cover;border-radius:12px;margin-top:12px;"
            />
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="md-text-button" @click="router.back">Batal</button>
            <button type="submit" class="md-filled-button" :disabled="loading || uploading || !imageURL">
              <span v-if="loading" class="md-loading" aria-hidden="true" />
              <span v-else>Simpan slide</span>
            </button>
          </div>
        </form>
      </div>
    </main>
    <AppSnackbar :visible="snackbar.visible" :message="snackbar.message" />
  </div>
</template>
