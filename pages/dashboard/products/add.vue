<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "#app";
import { collection, getDocs } from "firebase/firestore";
import axios from "axios";
import NavBarDash from "../../../components/NavBarDash";
import { formatRupiahInput, applyRupiahMask } from "../../../utils/currency";

const getDb = useFirebaseDb();
const { request } = useAdminApi();
const router = useRouter();

// Form fields
const name = ref("");
const price = ref("");
const description = ref("");
const categories = ref([]); // Array untuk menyimpan kategori yang dipilih
const selectedCategories = ref([]); // Array kategori terpilih

const name_en = ref("");
const desc_en = ref("");
const variants = ref([]);

// Data kategori
const isLoading = ref(true);

// Gambar
const images = ref([]);
const uploadResult = ref([]);
const uploadedImages = ref([]);
const uploadProgress = ref(0); // Track overall progress
const cekUp = ref(false);
const isUploading = ref(false); // Track overall upload status
const totalBytes = ref(0); // Total bytes of all files
const error = ref(null);
const file = ref([]);
const progress = ref(0);

// Fetch kategori
const fetchCategories = async () => {
  isLoading.value = true;
  try {
    const db = await getDb();
    const snapshot = await getDocs(collection(db, "categories"));
    categories.value = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (error) {
    console.error("Error fetching categories:", error);
  } finally {
    isLoading.value = false;
  }
};

const uploadImage = async () => {
  error.value = null;
  isUploading.value = true;
  if (file.value.length === 0) {
    error.value = 'Please select at least one image.';
    isUploading.value = false;
    return;
  }

  for (let i = 0; i < file.value.length; i++) {
    const formData = new FormData();
    formData.append("file", file.value[i]);
    formData.append("upload_preset", "Sabilaweb");
    formData.append("cloud_name", "dj6we26m8");
    try {
      const response = await axios.post(
        "https://api.cloudinary.com/v1_1/dj6we26m8/image/upload",
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            progress.value = percentCompleted;
          },
        }
      );
      uploadResult.value.push(response.data.secure_url);
      progress.value = 0; // Reset progress bar setelah setiap unggahan
    } catch (err) {
      error.value = err.message;
      progress.value = 0;
      console.error("Error uploading image:", err);
      isUploading.value = false;
      break;
    }
  }
  isUploading.value = false;
};

// Fungsi untuk mengubah nama jadi slug
const generateSlug = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // hapus karakter aneh
    .replace(/\s+/g, '-') // ganti spasi dengan -
    .replace(/--+/g, '-'); // hilangkan double dash
};

const generateUniqueSlug = async (name, currentId = null) => {
  const baseSlug = generateSlug(name);
  let uniqueSlug = baseSlug;
  let counter = 1;

  const db = await getDb();
  const snapshot = await getDocs(collection(db, "products"));
  const products = snapshot.docs.map(doc => ({
    id: doc.id,
    slug: doc.data().slug
  }));

  const isDuplicate = (slug) => {
    return products.some(
      (product) => product.slug === slug && product.id !== currentId
    );
  };

  while (isDuplicate(uniqueSlug)) {
    counter++;
    uniqueSlug = `${baseSlug}-${counter}`;
  }

  return uniqueSlug;
};

const generateUniqueSlug_en = async (name_en, currentId = null) => {
  const baseSlug = generateSlug(name_en);
  let uniqueSlug = baseSlug;
  let counter = 1;

  const db = await getDb();
  const snapshot = await getDocs(collection(db, "products"));
  const products = snapshot.docs.map(doc => ({
    id: doc.id,
    slug: doc.data().slug_en
  }));

  const isDuplicate = (slug) => {
    return products.some(
      (product) => product.slug_en === slug && product.id !== currentId
    );
  };

  while (isDuplicate(uniqueSlug)) {
    counter++;
    uniqueSlug = `${baseSlug}-${counter}`;
  }

  return uniqueSlug;
};

const handleCategoryCreated = (category) => {
  if (!categories.value.some((item) => item.id === category.id)) {
    categories.value.push(category);
  }
};

// Submit data produk
const handlePriceInput = (event) => {
  price.value = applyRupiahMask(event);
};

const handleSubmit = async () => {
  if (uploadResult.value.length === 0) {
    alert("Please upload images before submitting.");
    return;
  }

  try {
    await request("/api/admin/products", {
      method: "POST",
      body: {
      name: name.value,
      name_en: name_en.value,
      price: Number(price.value),
      description: description.value,
      desc_en: desc_en.value,
      categories: selectedCategories.value,
      imageURL: uploadResult.value,
      variants: variants.value,
      },
    });
    alert("Product added successfully!");
    router.push("/dashboard/products");
  } catch (error) {
    console.error("Error adding product:", error);
    alert("Failed to add product. Please try again.");
  }
};

definePageMeta({
  middleware: "auth",
});

// Fetch kategori saat komponen dimuat
onMounted(() => {
  fetchCategories();
});
</script>

<template>
  <div class="dashboard-shell">
    <NavBarDash />
    <main class="dashboard-main">
      <div class="md-page" style="max-width:920px;">
        <header class="md-page-header">
          <div><h1 class="md-page-title">Tambah produk</h1><p class="md-page-subtitle">Lengkapi informasi utama dan gambar katalog.</p></div>
          <button type="button" class="md-outlined-button" @click="router.back"><Icon name="tabler:arrow-left" size="20" /> Kembali</button>
        </header>
        <form class="md-card md-card-filled" style="padding:24px;display:grid;gap:20px;" @submit.prevent="handleSubmit">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 280px),1fr));gap:16px;">
            <div class="md-text-field"><label for="name">Nama produk</label><input id="name" v-model="name" required /><span class="md-field-error" v-if="name">Slug: {{ generateSlug(name) }}</span></div>
            <div class="md-text-field"><label for="name_en">Nama produk (Inggris)</label><input id="name_en" v-model="name_en" required /><span class="md-field-error" v-if="name_en">Slug: {{ generateSlug(name_en) }}</span></div>
            <div class="md-text-field"><label for="price">Harga (IDR)</label><input id="price" :value="formatRupiahInput(price)" type="text" inputmode="numeric" autocomplete="off" placeholder="cth: 600.000" required @input="handlePriceInput" /></div>
          </div>
          <CategoryPicker
            v-model="selectedCategories"
            :categories="categories"
            :loading="isLoading"
            @category-created="handleCategoryCreated"
          />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 280px),1fr));gap:16px;">
            <div class="md-text-field"><label for="description">Deskripsi</label><textarea id="description" v-model="description" required /></div>
            <div class="md-text-field"><label for="desc_en">Deskripsi (Inggris)</label><textarea id="desc_en" v-model="desc_en" required /></div>
          </div>
          <div class="md-card md-card-high" style="padding:20px;">
            <div class="md-text-field"><label for="images">Gambar produk</label><input id="images" type="file" multiple accept="image/*" @change="file = $event.target.files" /></div>
            <button type="button" class="md-tonal-button" style="margin-top:12px;" @click="uploadImage" :disabled="isUploading"><span v-if="isUploading" class="md-loading" /> <span v-else>Unggah gambar</span></button>
            <p v-if="error" class="md-field-error" role="alert">{{ error }}</p>
          </div>
          <ProductVariantsEditor v-model="variants" :product-images="uploadResult" />
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="md-text-button" @click="router.back">Batal</button>
            <button type="submit" class="md-filled-button" :disabled="uploadResult.length === 0 || isUploading">Simpan produk</button>
          </div>
        </form>
      </div>
    </main>
  </div>
</template>
