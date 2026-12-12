<script setup>
import { ref, onMounted, computed } from "vue";
import { useRouter } from "#app";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import NavBarDash from "../../../components/NavBarDash";

const getDb = useFirebaseDb();
const getAuth = useFirebaseAuth();
const { request } = useAdminApi();
const router = useRouter();
const products = ref([]);
const loading = ref(true);
const loadError = ref(false);
const search = ref("");
const snackbar = ref({ visible: false, message: "" });
const dialogOpen = ref(false);
const pendingDelete = ref(null);

const filteredProducts = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return products.value;
  return products.value.filter((product) =>
    [product.name, product.name_en, ...(product.categories || [])]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term))
  );
});

const fetchProducts = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const db = await getDb();
    const snapshot = await getDocs(query(collection(db, "products"), orderBy("createdAt", "desc")));
    products.value = snapshot.docs.map((item) => {
      const data = item.data();
      return {
        id: item.id,
        ...data,
        categories: Array.isArray(data.categories) ? data.categories : data.categories ? data.categories.split(",").map((cat) => cat.trim()) : [],
      };
    });
  } catch (error) {
    loadError.value = true;
    showSnackbar("Produk gagal dimuat.");
  } finally {
    loading.value = false;
  }
};

const showSnackbar = (message) => {
  snackbar.value = { visible: true, message };
  window.setTimeout(() => { snackbar.value.visible = false; }, 3200);
};

const askDelete = (product) => {
  pendingDelete.value = product;
  dialogOpen.value = true;
};

const deleteProduct = async () => {
  if (!pendingDelete.value) return;
  dialogOpen.value = false;
  try {
    await request(`/api/admin/products/${pendingDelete.value.id}`, { method: "DELETE" });
    products.value = products.value.filter((product) => product.id !== pendingDelete.value.id);
    showSnackbar("Produk berhasil dihapus.");
  } catch {
    showSnackbar("Produk gagal dihapus.");
  } finally {
    pendingDelete.value = null;
  }
};

const keluar = async () => {
  const auth = await getAuth();
  const { signOut } = await import("firebase/auth");
  await signOut(auth);
  router.push("/");
};

const formatPrice = (price) => new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
}).format(price);

definePageMeta({ middleware: "auth", ssr: false });
onMounted(fetchProducts);
</script>

<template>
  <div class="dashboard-shell">
    <NavBarDash />
    <main class="dashboard-main">
      <div class="md-page">
        <header class="md-page-header">
          <div>
            <h1 class="md-page-title">Produk</h1>
            <p class="md-page-subtitle">{{ filteredProducts.length }} produk ditampilkan</p>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="md-icon-button" aria-label="Keluar" @click="keluar"><Icon name="tabler:logout" size="22" /></button>
            <NuxtLink to="/dashboard/products/add" class="md-filled-button"><Icon name="tabler:plus" size="20" /> Tambah produk</NuxtLink>
          </div>
        </header>

        <div class="md-search" style="margin-bottom:16px;">
          <Icon name="tabler:search" size="20" aria-hidden="true" />
          <input v-model="search" type="search" aria-label="Cari produk" placeholder="Cari nama atau kategori" />
        </div>

        <div v-if="loading" class="md-card md-empty" role="status"><span class="md-loading" aria-hidden="true" /><span class="sr-only">Memuat produk</span></div>
        <div v-else-if="loadError" class="md-card md-empty" role="alert">
          <div>
            <h2 style="margin:0 0 4px;">Produk gagal dimuat</h2>
            <p>Periksa koneksi, lalu coba muat ulang daftar produk.</p>
            <button type="button" class="md-tonal-button" style="margin-top:8px;" @click="fetchProducts">Coba lagi</button>
          </div>
        </div>
        <div v-else-if="products.length === 0" class="md-card md-empty">
          <div>
            <Icon name="tabler:package-off" size="48" />
            <h2 style="margin:12px 0 4px;">Belum ada produk</h2>
            <p>Tambahkan produk pertama untuk mulai mengisi katalog.</p>
            <NuxtLink to="/dashboard/products/add" class="md-tonal-button" style="margin-top:8px;">Tambah produk</NuxtLink>
          </div>
        </div>
        <div v-else-if="filteredProducts.length === 0" class="md-card md-empty">
          <div>
            <h2 style="margin:0 0 4px;">Produk tidak ditemukan</h2>
            <p>Coba kata kunci lain atau hapus pencarian.</p>
            <button type="button" class="md-text-button" style="margin-top:8px;" @click="search = ''">Hapus pencarian</button>
          </div>
        </div>
        <template v-else>
        <div class="md-table-wrap">
          <table class="md-table">
            <thead><tr><th>Produk</th><th>Harga</th><th>Kategori</th><th style="text-align:right;">Aksi</th></tr></thead>
            <tbody>
              <tr v-for="product in filteredProducts" :key="product.id">
                <td>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <img :src="product.imageURL?.[0] || '/icon.png'" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:12px;background:var(--md-surface-container-high);" />
                    <div><strong>{{ product.name }}</strong><div style="color:var(--md-on-surface-variant);font-size:13px;margin-top:4px;">{{ product.name_en || "-" }}</div></div>
                  </div>
                </td>
                <td><strong>{{ formatPrice(product.price) }}</strong></td>
                <td>{{ product.categories?.join(", ") || "Tanpa kategori" }}</td>
                <td style="text-align:right;">
                  <NuxtLink :to="`/dashboard/products/edit/${product.id}`" class="md-icon-button" :aria-label="`Edit ${product.name}`" style="text-decoration:none;"><Icon name="tabler:pencil" size="20" aria-hidden="true" /></NuxtLink>
                  <button type="button" class="md-icon-button-destructive" :aria-label="`Hapus ${product.name}`" @click="askDelete(product)"><Icon name="tabler:trash" size="20" aria-hidden="true" /></button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="md-product-cards">
          <article v-for="product in filteredProducts" :key="product.id" class="md-product-card">
            <div class="md-product-card-main">
              <img :src="product.imageURL?.[0] || '/icon.png'" alt="" width="64" height="64" />
              <div>
                <strong class="md-product-card-name">{{ product.name }}</strong>
                <div class="md-list-item-subtitle">{{ product.name_en || "-" }}</div>
              </div>
            </div>
            <div class="md-product-card-meta">
              <div><span class="md-product-card-label">Harga</span><strong>{{ formatPrice(product.price) }}</strong></div>
              <div><span class="md-product-card-label">Kategori</span><span>{{ product.categories?.join(", ") || "Tanpa kategori" }}</span></div>
            </div>
            <div class="md-product-card-actions">
              <NuxtLink :to="`/dashboard/products/edit/${product.id}`" class="md-icon-button" :aria-label="`Edit ${product.name}`" style="text-decoration:none;"><Icon name="tabler:pencil" size="20" aria-hidden="true" /></NuxtLink>
              <button type="button" class="md-icon-button-destructive" :aria-label="`Hapus ${product.name}`" @click="askDelete(product)"><Icon name="tabler:trash" size="20" aria-hidden="true" /></button>
            </div>
          </article>
        </div>
        </template>
      </div>
    </main>
    <ConfirmDialog :open="dialogOpen" title="Hapus produk?" :message="pendingDelete ? `Produk “${pendingDelete.name}” akan dihapus permanen.` : ''" @confirm="deleteProduct" @cancel="dialogOpen = false" />
    <AppSnackbar :visible="snackbar.visible" :message="snackbar.message" />
  </div>
</template>
