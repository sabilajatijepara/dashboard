<script setup>
import { ref, onMounted } from "vue";
import { collection, getDocs } from "firebase/firestore";
import NavBarDash from "../../../components/NavBarDash";

const getDb = useFirebaseDb();
const { request } = useAdminApi();
const categories = ref([]);
const newCategory = ref("");
const newCategoryEn = ref("");
const editingCategoryId = ref(null);
const editedCategory = ref("");
const editedCategoryEn = ref("");
const loading = ref(true);
const loadError = ref(false);
const snackbar = ref({ visible: false, message: "" });
const pendingDelete = ref(null);
const dialogOpen = ref(false);

const showSnackbar = (message) => {
  snackbar.value = { visible: true, message };
  window.setTimeout(() => { snackbar.value.visible = false; }, 3200);
};

const fetchCategories = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const db = await getDb();
    const snapshot = await getDocs(collection(db, "categories"));
    categories.value = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
  } catch {
    loadError.value = true;
    showSnackbar("Kategori gagal dimuat.");
  } finally {
    loading.value = false;
  }
};

const handleAddCategory = async () => {
  if (!newCategory.value.trim()) return;
  try {
    await request("/api/admin/categories", {
      method: "POST",
      body: { name: newCategory.value, name_en: newCategoryEn.value.trim() || undefined },
    });
    newCategory.value = "";
    newCategoryEn.value = "";
    await fetchCategories();
    showSnackbar("Kategori berhasil ditambahkan.");
  } catch {
    showSnackbar("Kategori gagal ditambahkan.");
  }
};

const askDelete = (category) => { pendingDelete.value = category; dialogOpen.value = true; };
const handleDeleteCategory = async () => {
  if (!pendingDelete.value) return;
  dialogOpen.value = false;
  try {
    await request(`/api/admin/categories/${pendingDelete.value.id}`, { method: "DELETE" });
    categories.value = categories.value.filter((item) => item.id !== pendingDelete.value.id);
    showSnackbar("Kategori berhasil dihapus.");
  } catch {
    showSnackbar("Kategori gagal dihapus.");
  } finally {
    pendingDelete.value = null;
  }
};

const handleEditCategory = (category) => {
  editingCategoryId.value = category.id;
  editedCategory.value = category.name;
  editedCategoryEn.value = category.name_en || "";
};
const handleSaveCategory = async () => {
  if (!editedCategory.value.trim()) return;
  try {
    await request(`/api/admin/categories/${editingCategoryId.value}`, {
      method: "PATCH",
      body: { name: editedCategory.value, name_en: editedCategoryEn.value.trim() },
    });
    editingCategoryId.value = null;
    editedCategory.value = "";
    editedCategoryEn.value = "";
    await fetchCategories();
    showSnackbar("Kategori berhasil diperbarui.");
  } catch {
    showSnackbar("Kategori gagal diperbarui.");
  }
};

definePageMeta({ middleware: "auth" });
onMounted(fetchCategories);
</script>

<template>
  <div class="dashboard-shell">
    <NavBarDash />
    <main class="dashboard-main">
      <div class="md-page" style="max-width:820px;">
        <header class="md-page-header">
          <div><h1 class="md-page-title">Kategori</h1><p class="md-page-subtitle">{{ categories.length }} kategori</p></div>
        </header>

        <form class="md-card md-card-filled md-category-form" style="padding:20px;flex-wrap:wrap;gap:12px;" @submit.prevent="handleAddCategory">
          <div class="md-text-field" style="flex:1;min-width:180px;">
            <label for="category-name">Nama kategori (ID)</label>
            <input id="category-name" v-model="newCategory" type="text" placeholder="Contoh: Meja" required />
          </div>
          <div class="md-text-field" style="flex:1;min-width:180px;">
            <label for="category-name-en">Nama kategori (EN)</label>
            <input id="category-name-en" v-model="newCategoryEn" type="text" placeholder="Contoh: Tables (opsional)" />
          </div>
          <button type="submit" class="md-filled-button"><Icon name="tabler:plus" size="20" /> Tambah</button>
        </form>

        <section class="md-card">
          <div v-if="loading" class="p-4 space-y-3" role="status">
            <div v-for="n in 4" :key="n" class="flex items-center gap-4">
              <div class="sj-skeleton w-11 h-11 rounded-xl shrink-0" />
              <div class="flex-1 space-y-2">
                <div class="sj-skeleton h-4 w-40" />
                <div class="sj-skeleton h-3 w-24" />
              </div>
            </div>
            <span class="sr-only">Memuat kategori</span>
          </div>
          <div v-else-if="loadError" class="md-empty" role="alert">
            <div>
              <h2 style="margin:0 0 4px;">Kategori gagal dimuat</h2>
              <p>Periksa koneksi, lalu coba muat ulang daftar kategori.</p>
              <button type="button" class="md-tonal-button" style="margin-top:8px;" @click="fetchCategories">Coba lagi</button>
            </div>
          </div>
          <div v-else-if="categories.length === 0" class="md-empty">
            <div><h2 style="margin:0 0 4px;">Belum ada kategori</h2><p>Tambahkan kategori untuk dipilih saat membuat produk.</p></div>
          </div>
          <ul v-else class="md-list">
            <li v-for="category in categories" :key="category.id" class="md-list-item">
              <template v-if="editingCategoryId === category.id">
                <div style="width:48px;height:48px;border-radius:16px;background:var(--md-primary-container);display:grid;place-items:center;"><Icon name="tabler:category" size="22" /></div>
                <div style="flex:1;display:flex;flex-wrap:wrap;gap:8px;">
                  <input v-model="editedCategory" type="text" aria-label="Nama kategori (ID)" placeholder="Nama (ID)" style="flex:1;min-width:140px;height:48px;border:1px solid var(--md-outline);border-radius:12px;padding:0 12px;" />
                  <input v-model="editedCategoryEn" type="text" aria-label="Nama kategori (EN)" placeholder="Nama (EN, opsional)" style="flex:1;min-width:140px;height:48px;border:1px solid var(--md-outline);border-radius:12px;padding:0 12px;" />
                </div>
                <div style="display:flex;">
                  <button type="button" class="md-icon-button" aria-label="Simpan" @click="handleSaveCategory"><Icon name="tabler:check" size="22" /></button>
                  <button type="button" class="md-icon-button" aria-label="Batal" @click="editingCategoryId = null"><Icon name="tabler:x" size="22" /></button>
                </div>
              </template>
              <template v-else>
                <div style="width:44px;height:44px;border-radius:12px;background:var(--md-primary-container);color:var(--md-on-primary-container);display:grid;place-items:center;"><Icon name="tabler:category" size="20" /></div>
                <div class="md-list-item-copy">
                  <div class="md-list-item-title">
                    {{ category.name }}
                    <span v-if="category.name_en" style="opacity:0.65;font-weight:500;"> / {{ category.name_en }}</span>
                  </div>
                  <div class="mt-1 flex flex-wrap gap-1.5">
                    <span class="md-chip" style="height:24px;font-size:11px;padding:0 10px;">ID: /{{ category.slug }}</span>
                    <span v-if="category.slug_en" class="md-chip" style="height:24px;font-size:11px;padding:0 10px;">EN: /{{ category.slug_en }}</span>
                  </div>
                </div>
                <div>
                  <button type="button" class="md-icon-button" aria-label="Edit kategori" @click="handleEditCategory(category)"><Icon name="tabler:pencil" size="20" /></button>
                  <button type="button" class="md-icon-button-destructive" aria-label="Hapus kategori" @click="askDelete(category)"><Icon name="tabler:trash" size="20" /></button>
                </div>
              </template>
            </li>
          </ul>
        </section>
      </div>
    </main>
    <ConfirmDialog :open="dialogOpen" title="Hapus kategori?" :message="pendingDelete ? `Kategori “${pendingDelete.name}” akan dihapus permanen.` : ''" @confirm="handleDeleteCategory" @cancel="dialogOpen = false" />
    <AppSnackbar :visible="snackbar.visible" :message="snackbar.message" />
  </div>
</template>
