<script setup>
import { ref } from 'vue';
import { useRouter } from "#app";
import NavBarDash from "../../../components/NavBarDash";
import { getCloudinaryImageUrl } from "../../../utils/cloudinary";

// State untuk form dan status
const title = ref('');
const description = ref('');
const imageURL = ref('');
const buttonText = ref('');
const buttonLink = ref('');
const loading = ref(false);
const uploading = ref(false);

const { request } = useAdminApi();
const router = useRouter();

// Fungsi untuk mengunggah gambar ke Cloudinary
const handleImageUpload = async (event) => {
  const file = event.target.files[0];
  if (file) {
    uploading.value = true;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "Sabilaweb");
    formData.append("cloud_name", "dj6we26m8");
    try {
      const response = await fetch("https://api.cloudinary.com/v1_1/dj6we26m8/image/upload", {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      imageURL.value = data.secure_url;

      alert('Image uploaded successfully!');
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image. Please try again.');
    } finally {
      uploading.value = false;
    }
  }
};

definePageMeta({
  middleware: "auth",
});

// Fungsi untuk menambah slide ke Firestore
const handleSubmit = async () => {
  loading.value = true;

  try {
    // Tambahkan data ke koleksi "sliders"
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

    alert('Slide added successfully!');
    router.push('/dashboard/slider'); // Redirect ke halaman pengelolaan slide
  } catch (error) {
    console.error('Error adding slide:', error);
    alert('Failed to add slide. Please try again.');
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
          <div><h1 class="md-page-title">Tambah slide</h1><p class="md-page-subtitle">Atur visual dan teks pada slider utama.</p></div>
          <button type="button" class="md-outlined-button" @click="router.back"><Icon name="tabler:arrow-left" size="20" /> Kembali</button>
        </header>
        <form class="md-card md-card-filled" style="padding:24px;display:grid;gap:20px;" @submit.prevent="handleSubmit">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 280px),1fr));gap:16px;">
            <div class="md-text-field"><label for="title">Judul</label><input id="title" v-model="title" /></div>
            <div class="md-text-field"><label for="buttonText">Teks tombol</label><input id="buttonText" v-model="buttonText" placeholder="Contoh: Lihat katalog" /></div>
          </div>
          <div class="md-text-field"><label for="description">Deskripsi</label><textarea id="description" v-model="description" /></div>
          <div class="md-text-field"><label for="buttonLink">Link tombol</label><input id="buttonLink" v-model="buttonLink" type="url" placeholder="https://..." /></div>
          <div class="md-card md-card-high" style="padding:20px;">
            <div class="md-text-field"><label for="slide-image">Gambar slide</label><input id="slide-image" type="file" accept="image/*" @change="handleImageUpload" /></div>
            <p v-if="uploading" style="display:flex;align-items:center;gap:8px;"><span class="md-loading" /> Mengunggah gambar</p>
            <img v-if="imageURL" :src="getCloudinaryImageUrl(imageURL, 900)" alt="Pratinjau slide" width="900" height="600" loading="lazy" decoding="async" style="width:100%;aspect-ratio:3/2;max-height:260px;object-fit:cover;border-radius:16px;margin-top:12px;" />
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="md-text-button" @click="router.back">Batal</button>
            <button type="submit" class="md-filled-button" :disabled="loading || uploading || !imageURL"><span v-if="loading" class="md-loading" /> <span v-else>Simpan slide</span></button>
          </div>
        </form>
      </div>
    </main>
  </div>
</template>