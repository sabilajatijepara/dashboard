<script setup lang="ts">
import { ref, onMounted, computed, watch } from "vue";
import { useRouter } from "#app";
import { collection, getDocs, query, orderBy, limit, startAfter, type QueryConstraint, type QueryDocumentSnapshot } from "firebase/firestore";
import NavBarDash from "../../../components/NavBarDash";
import { getCloudinaryImageUrl } from "../../../utils/cloudinary";

const PAGE_SIZE = 20;
const getDb = useFirebaseDb();
const { request } = useAdminApi();
const products = ref([]);
const loading = ref(true);
const loadError = ref(false);
const search = ref("");
const searchProducts = ref(null);
const currentPage = ref(0);
const pageCursors = ref<(QueryDocumentSnapshot | null)[]>([null]);
const hasNextPage = ref(false);
const snackbar = ref({ visible: false, message: "" });
const dialogOpen = ref(false);
const pendingDelete = ref(null);

const filteredProducts = computed(() => {
  const term = search.value.trim().toLowerCase();
  const source = searchProducts.value ?? products.value;
  if (!term) return source;
  return source.filter((product) =>
    [product.name, product.name_en, ...(product.categories || [])]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term))
  );
});

const visibleProducts = computed(() => {
  if (searchProducts.value === null) return filteredProducts.value;
  const start = currentPage.value * PAGE_SIZE;
  return filteredProducts.value.slice(start, start + PAGE_SIZE);
});
const searchPageCount = computed(() => Math.max(1, Math.ceil(filteredProducts.value.length / PAGE_SIZE)));
const canGoNext = computed(() => searchProducts.value === null
  ? hasNextPage.value
  : currentPage.value < searchPageCount.value - 1);
let searchTimer;
let searchRequestId = 0;

const mapProducts = (snapshot) => snapshot.docs.map((item) => {
  const data = item.data();
  return {
    id: item.id,
    ...data,
    categories: Array.isArray(data.categories) ? data.categories : data.categories ? data.categories.split(",").map((cat) => cat.trim()) : [],
  };
});

const fetchProducts = async (reset = true) => {
  if (search.value.trim()) return fetchSearchProducts();
  if (reset) {
    currentPage.value = 0;
    pageCursors.value = [null];
  }
  loading.value = true;
  loadError.value = false;
  try {
    const db = await getDb();
    const constraints: QueryConstraint[] = [orderBy("createdAt", "desc"), limit(PAGE_SIZE)];
    const cursor = pageCursors.value[currentPage.value];
    if (cursor) constraints.push(startAfter(cursor));
    const snapshot = await getDocs(query(collection(db, "products"), ...constraints));
    products.value = mapProducts(snapshot);
    hasNextPage.value = snapshot.docs.length === PAGE_SIZE;
    if (snapshot.docs.length) pageCursors.value[currentPage.value + 1] = snapshot.docs[snapshot.docs.length - 1];
  } catch (error) {
    loadError.value = true;
    showSnackbar("Produk gagal dimuat.");
  } finally {
    loading.value = false;
  }
};

const fetchSearchProducts = async (requestId = ++searchRequestId) => {
  loading.value = true;
  loadError.value = false;
  try {
    const db = await getDb();
    const snapshot = await getDocs(query(collection(db, "products"), orderBy("createdAt", "desc")));
    if (requestId !== searchRequestId) return;
    searchProducts.value = mapProducts(snapshot);
  } catch (error) {
    if (requestId !== searchRequestId) return;
    loadError.value = true;
    showSnackbar("Produk gagal dimuat.");
  } finally {
    if (requestId === searchRequestId) loading.value = false;
  }
};

watch(search, (value) => {
  if (searchTimer) clearTimeout(searchTimer);
  const requestId = ++searchRequestId;
  currentPage.value = 0;
  loadError.value = false;

  if (!value.trim()) {
    searchProducts.value = null;
    void fetchProducts();
    return;
  }

  searchProducts.value = null;
  loading.value = true;
  searchTimer = setTimeout(() => {
    void fetchSearchProducts(requestId);
  }, 250);
});

const changePage = async (direction) => {
  if (direction < 0 && currentPage.value > 0) {
    currentPage.value -= 1;
    if (searchProducts.value === null) await fetchProducts(false);
    return;
  }
  if (direction > 0 && canGoNext.value) {
    currentPage.value += 1;
    if (searchProducts.value === null) await fetchProducts(false);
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
    if (searchProducts.value !== null) {
      searchProducts.value = searchProducts.value.filter((product) => product.id !== pendingDelete.value.id);
    } else {
      products.value = products.value.filter((product) => product.id !== pendingDelete.value.id);
      if (!products.value.length && currentPage.value > 0) {
        currentPage.value -= 1;
        await fetchProducts(false);
      }
    }
    showSnackbar("Produk berhasil dihapus.");
  } catch {
    showSnackbar("Produk gagal dihapus.");
  } finally {
    pendingDelete.value = null;
  }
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
      <div class="md-page space-y-5">
        <header class="md-page-header" style="margin-bottom:0;">
          <div>
            <h1 class="md-page-title">Produk</h1>
            <p class="md-page-subtitle">
              <template v-if="searchProducts !== null">{{ filteredProducts.length }} hasil, halaman {{ currentPage + 1 }} dari {{ searchPageCount }}</template>
              <template v-else>Halaman {{ currentPage + 1 }}{{ hasNextPage ? "" : " · terakhir" }}</template>
            </p>
          </div>
          <div style="display:flex;gap:8px;">
            <NuxtLink to="/dashboard/products/add" class="md-filled-button"><Icon name="tabler:plus" size="18" /> Tambah produk</NuxtLink>
          </div>
        </header>

        <div class="md-search">
          <Icon name="tabler:search" size="18" aria-hidden="true" />
          <input v-model="search" type="search" aria-label="Cari produk" placeholder="Cari nama atau kategori produk..." />
          <button
            v-if="search"
            type="button"
            class="md-icon-button"
            style="width:32px;height:32px;"
            aria-label="Hapus pencarian"
            @click="search = ''"
          >
            <Icon name="tabler:x" size="16" aria-hidden="true" />
          </button>
        </div>

        <div v-if="loading" class="md-card p-4 space-y-3" role="status">
          <div v-for="n in 4" :key="n" class="flex items-center gap-4">
            <div class="sj-skeleton w-14 h-14 rounded-xl shrink-0" />
            <div class="flex-1 space-y-2">
              <div class="sj-skeleton h-4 w-48" />
              <div class="sj-skeleton h-3 w-28" />
            </div>
            <div class="sj-skeleton h-4 w-24 hidden sm:block" />
          </div>
          <span class="sr-only">Memuat produk</span>
        </div>
        <div v-else-if="loadError" class="md-card md-empty" role="alert">
          <div>
            <h2 style="margin:0 0 4px;">Produk gagal dimuat</h2>
            <p>Periksa koneksi, lalu coba muat ulang daftar produk.</p>
            <button type="button" class="md-tonal-button" style="margin-top:8px;" @click="fetchProducts">Coba lagi</button>
          </div>
        </div>
        <div v-else-if="!search.trim() && products.length === 0" class="md-card md-empty">
          <div>
            <Icon name="tabler:package-off" size="48" />
            <h2 style="margin:12px 0 4px;">Belum ada produk</h2>
            <p>Tambahkan produk pertama untuk mulai mengisi katalog.</p>
            <NuxtLink to="/dashboard/products/add" class="md-tonal-button" style="margin-top:8px;">Tambah produk</NuxtLink>
          </div>
        </div>
        <div v-else-if="search.trim() && filteredProducts.length === 0" class="md-card md-empty">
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
              <tr v-for="product in visibleProducts" :key="product.id">
                <td>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <img :src="getCloudinaryImageUrl(product.imageURL?.[0] || '/icon.png', 128)" alt="" width="64" height="64" loading="lazy" decoding="async" style="object-fit:cover;border-radius:12px;background:var(--md-surface-container-high);" />
                    <div><strong>{{ product.name }}</strong><div style="color:var(--md-on-surface-variant);font-size:13px;margin-top:4px;">{{ product.name_en || "-" }}</div></div>
                  </div>
                </td>
                <td><strong>{{ formatPrice(product.price) }}</strong></td>
                <td>
                  <div class="flex flex-wrap gap-1.5">
                    <span
                      v-for="cat in (product.categories?.length ? product.categories : ['Tanpa kategori'])"
                      :key="cat"
                      class="md-chip"
                      :class="product.categories?.length ? 'md-chip-tonal' : ''"
                    >
                      {{ cat }}
                    </span>
                  </div>
                </td>
                <td style="text-align:right;">
                  <NuxtLink :to="`/dashboard/products/edit/${product.id}`" class="md-icon-button" :aria-label="`Edit ${product.name}`" style="text-decoration:none;"><Icon name="tabler:pencil" size="20" aria-hidden="true" /></NuxtLink>
                  <button type="button" class="md-icon-button-destructive" :aria-label="`Hapus ${product.name}`" @click="askDelete(product)"><Icon name="tabler:trash" size="20" aria-hidden="true" /></button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="md-product-cards">
          <article v-for="product in visibleProducts" :key="product.id" class="md-product-card">
            <div class="md-product-card-main">
              <img :src="getCloudinaryImageUrl(product.imageURL?.[0] || '/icon.png', 128)" alt="" width="64" height="64" loading="lazy" decoding="async" />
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
        <nav v-if="search ? filteredProducts.length > PAGE_SIZE : currentPage > 0 || hasNextPage" class="md-pagination" aria-label="Pagination produk">
          <button type="button" class="md-outlined-button" :disabled="currentPage === 0 || loading" @click="changePage(-1)">Sebelumnya</button>
          <span aria-live="polite">Halaman {{ currentPage + 1 }}<template v-if="searchProducts !== null"> dari {{ searchPageCount }}</template></span>
          <button type="button" class="md-outlined-button" :disabled="!canGoNext || loading" @click="changePage(1)">Berikutnya</button>
        </nav>
        </template>
      </div>
    </main>
    <ConfirmDialog :open="dialogOpen" title="Hapus produk?" :message="pendingDelete ? `Produk “${pendingDelete.name}” akan dihapus permanen.` : ''" @confirm="deleteProduct" @cancel="dialogOpen = false" />
    <AppSnackbar :visible="snackbar.visible" :message="snackbar.message" />
  </div>
</template>
