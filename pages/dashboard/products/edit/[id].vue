<script setup>
import { ref, onMounted } from "vue";
import { useRouter, useRoute } from "#app";
import { collection, doc, getDocs, getDoc } from "firebase/firestore";
import axios from "axios";
import NavBarDash from "../../../../components/NavBarDash";
import { getCloudinaryImageUrl } from "../../../../utils/cloudinary";

const getDb = useFirebaseDb();
const { request } = useAdminApi();
const router = useRouter();
const route = useRoute();

// Form fields
const name = ref("");
const name_en = ref("");
const price = ref("");
const description = ref("");
const desc_en = ref("");
const slug = ref("");
const slug_en = ref("");

// Data kategori
const categories = ref([]);
const isLoading = ref(true);

// Gambar
const images = ref([]);
const uploadResult = ref([]);
const uploadedImages = ref([]);
const uploadProgress = ref(0);
const cekUp = ref(false);
const isUploading = ref(false);
const error = ref(null);
const file = ref([]);
const progress = ref(0);

const selectedCategories = ref([]);
const variants = ref([]);

// Fungsi untuk mengubah nama jadi slug
const generateSlug = (text) => {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // hapus karakter aneh
    .replace(/\s+/g, '-') // ganti spasi dengan -
    .replace(/--+/g, '-'); // hilangkan double dash
};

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
    console.log(categories.value);
  } catch (error) {
    console.error("Error fetching categories:", error);
  } finally {
    isLoading.value = false;
  }
};

// Fetch data produk berdasarkan ID
const fetchProduct = async (id) => {
  try {
    const db = await getDb();
    const productDoc = await getDoc(doc(db, "products", id));
    if (productDoc.exists()) {
      const productData = productDoc.data();
      name.value = productData.name;
      name_en.value = productData.name_en || "";
      slug.value = productData.slug;
      slug_en.value = productData.slug_en || "";
      price.value = productData.price;
      description.value = productData.description;
      desc_en.value = productData.desc_en || "";
      selectedCategories.value = productData.categories;
      uploadedImages.value = productData.imageURL || [];
      variants.value = productData.variants || [];
    } else {
      console.error("Produk tidak ditemukan.");
      router.push("/dashboard/products");
    }
  } catch (error) {
    console.error("Error fetching product:", error);
  }
};

// Upload gambar
const uploadImage = async () => {
  error.value = null;
  isUploading.value = true;
  if (file.value.length === 0) {
    error.value = "Please select at least one image.";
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
            "Content-Type": "multipart/form-data",
          },
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            progress.value = percentCompleted;
          },
        }
      );
      uploadedImages.value.push(response.data.secure_url);
      progress.value = 0;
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

// Hapus gambar dari daftar yang diunggah
const removeImage = (index) => {
  uploadedImages.value.splice(index, 1);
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

// Submit perubahan data produk
const handleSubmit = async () => {
  const productId = route.params.id;
  if (uploadedImages.value.length === 0) {
    alert("Please upload images before submitting.");
    return;
  }

  try {
    // Misalnya selectedCategories adalah array objek kategori
    const selectedCategoryNames = selectedCategories.value;
    
    /*console.log("Data yang akan dikirim:", {
      name: name.value,
      slug: generateSlug(name.value),
      price: parseFloat(price.value),
      description: description.value,
      categories: selectedCategoryNames,
      imageURL: uploadedImages.value,
    });*/

    await request(`/api/admin/products/${productId}`, {
      method: "PATCH",
      body: {
      name: name.value,
      name_en: name_en.value,
      price: parseFloat(price.value),
      description: description.value,
      desc_en: desc_en.value,
      categories: selectedCategoryNames,
      imageURL: uploadedImages.value,
      variants: variants.value,
      },
    });
    alert("Product updated successfully!");
    router.push("/dashboard/products");
  } catch (error) {
    console.error("Error updating product:", error);
    alert("Failed to update product. Please try again.");
  }
};

const toggleCategory = (category) => {
  if (selectedCategories.value.includes(category.name)) {
    selectedCategories.value = selectedCategories.value.filter(
      (name) => name !== category.name
    );
  } else {
    selectedCategories.value.push(category.name);
  }
};

definePageMeta({
  middleware: "auth",
});

// Fetch kategori dan data produk saat halaman dimuat
onMounted(() => {
  fetchCategories();
  const productId = route.params.id;
  fetchProduct(productId);
});
</script>

<template>
  <div class="dashboard-shell">
    <NavBarDash />
    <main class="dashboard-main">
      <div class="md-page" style="max-width:920px;">
        <header class="md-page-header">
          <div><h1 class="md-page-title">Edit produk</h1><p class="md-page-subtitle">Perbarui informasi dan gambar katalog.</p></div>
          <button type="button" class="md-outlined-button" @click="router.back"><Icon name="tabler:arrow-left" size="20" /> Kembali</button>
        </header>
        <form class="md-card md-card-filled" style="padding:24px;display:grid;gap:20px;" @submit.prevent="handleSubmit">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 280px),1fr));gap:16px;">
            <div class="md-text-field"><label for="name">Nama produk</label><input id="name" v-model="name" required /><span class="md-field-error" v-if="name">Slug: {{ generateSlug(name) }}</span></div>
            <div class="md-text-field"><label for="name_en">Nama produk (Inggris)</label><input id="name_en" v-model="name_en" required /><span class="md-field-error" v-if="name_en">Slug: {{ generateSlug(name_en) }}</span></div>
            <div class="md-text-field"><label for="price">Harga</label><input id="price" v-model="price" type="number" min="0" required /></div>
          </div>
          <fieldset style="border:0;padding:0;margin:0;"><legend style="font-size:13px;font-weight:800;color:var(--md-on-surface-variant);margin-bottom:8px;">Kategori</legend>
            <div v-if="isLoading" style="display:flex;gap:8px;align-items:center;"><span class="md-loading" /> Memuat kategori</div>
            <div v-else style="display:flex;flex-wrap:wrap;gap:8px;">
              <label v-for="category in categories" :key="category.id" style="min-height:48px;display:flex;align-items:center;gap:10px;border:1px solid var(--md-outline);border-radius:24px;padding:0 16px;cursor:pointer;">
                <input type="checkbox" :value="category.name" v-model="selectedCategories" /> {{ category.name }}
              </label>
            </div>
          </fieldset>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 280px),1fr));gap:16px;">
            <div class="md-text-field"><label for="description">Deskripsi</label><textarea id="description" v-model="description" required /></div>
            <div class="md-text-field"><label for="desc_en">Deskripsi (Inggris)</label><textarea id="desc_en" v-model="desc_en" required /></div>
          </div>
          <div class="md-card md-card-high" style="padding:20px;">
            <div class="md-text-field"><label for="images">Tambah gambar</label><input id="images" type="file" multiple accept="image/*" @change="file = $event.target.files" /></div>
            <button type="button" class="md-tonal-button" style="margin-top:12px;" @click="uploadImage" :disabled="isUploading"><span v-if="isUploading" class="md-loading" /> <span v-else>Unggah gambar</span></button>
            <div v-if="uploadedImages.length" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:12px;margin-top:16px;">
              <div v-for="(image, index) in uploadedImages" :key="index" style="position:relative;">
                <img :src="getCloudinaryImageUrl(image, 400)" alt="" width="400" height="400" loading="lazy" decoding="async" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px;" />
                <button type="button" class="md-icon-button-destructive" aria-label="Hapus gambar" style="position:absolute;top:4px;right:4px;background:var(--md-surface);box-shadow:var(--md-shadow);" @click="removeImage(index)"><Icon name="tabler:trash" size="20" /></button>
              </div>
            </div>
            <p v-if="error" class="md-field-error" role="alert">{{ error }}</p>
          </div>
          <ProductVariantsEditor v-model="variants" :product-images="uploadedImages" />
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="md-text-button" @click="router.back">Batal</button>
            <button type="submit" class="md-filled-button" :disabled="isUploading">Simpan perubahan</button>
          </div>
        </form>
      </div>
    </main>
  </div>
</template>

<style scoped>
.error {
  color: red;
}
</style>