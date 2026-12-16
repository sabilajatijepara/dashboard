<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import NavBarDash from "../../../components/NavBarDash";

interface NewsletterSubscriber {
  id: string;
  email: string;
  status: string;
  source: string | null;
  createdAt: string | null;
}

const PAGE_SIZE = 20;
const { request } = useAdminApi();

const subscribers = ref<NewsletterSubscriber[]>([]);
const loading = ref(true);
const loadError = ref(false);
const search = ref("");
const statusFilter = ref<"all" | "active" | "inactive">("all");
const currentPage = ref(0);
const snackbar = ref({ visible: false, message: "" });
const pendingDelete = ref<NewsletterSubscriber | null>(null);
const dialogOpen = ref(false);

const addDialogRef = ref<HTMLDialogElement | null>(null);
const addOpen = ref(false);
const newEmail = ref("");
const newSource = ref("Dashboard Admin");
const addError = ref("");
const adding = ref(false);

watch(addOpen, (open) => {
  if (!addDialogRef.value) return;
  if (open && !addDialogRef.value.open) addDialogRef.value.showModal();
  if (!open && addDialogRef.value.open) addDialogRef.value.close();
});

const showSnackbar = (message: string) => {
  snackbar.value = { visible: true, message };
  window.setTimeout(() => {
    snackbar.value.visible = false;
  }, 3200);
};

const fetchSubscribers = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const response = await request<{ success: boolean; subscribers: NewsletterSubscriber[] }>("/api/admin/newsletter");
    subscribers.value = response?.subscribers || [];
  } catch {
    loadError.value = true;
    showSnackbar("Daftar email newsletter gagal dimuat.");
  } finally {
    loading.value = false;
  }
};

const activeCount = computed(() => subscribers.value.filter((item) => !isInactive(item.status)).length);
const inactiveCount = computed(() => subscribers.value.filter((item) => isInactive(item.status)).length);

const filteredSubscribers = computed(() => {
  const term = search.value.trim().toLowerCase();
  return subscribers.value.filter((item) => {
    if (statusFilter.value === "active" && isInactive(item.status)) return false;
    if (statusFilter.value === "inactive" && !isInactive(item.status)) return false;
    if (!term) return true;
    return [item.email, item.source, item.status]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  });
});

const pageCount = computed(() => Math.max(1, Math.ceil(filteredSubscribers.value.length / PAGE_SIZE)));

const visibleSubscribers = computed(() => {
  const start = currentPage.value * PAGE_SIZE;
  return filteredSubscribers.value.slice(start, start + PAGE_SIZE);
});

watch([search, statusFilter], () => {
  currentPage.value = 0;
});

const formatDate = (iso: string | null) => {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const isInactive = (status: string) => status === "unsubscribed" || status === "inactive";
const statusLabel = (status: string) => (isInactive(status) ? "Berhenti" : "Aktif");

const copyEmail = async (email: string) => {
  try {
    await navigator.clipboard.writeText(email);
    showSnackbar(`Email “${email}” disalin.`);
  } catch {
    showSnackbar("Gagal menyalin email.");
  }
};

const toggleStatus = async (item: NewsletterSubscriber) => {
  const nextStatus = isInactive(item.status) ? "subscribed" : "unsubscribed";
  try {
    await request(`/api/admin/newsletter/${encodeURIComponent(item.id)}`, {
      method: "PATCH",
      body: { status: nextStatus },
    });
    item.status = nextStatus;
    showSnackbar(nextStatus === "subscribed" ? "Status diubah menjadi Aktif." : "Status diubah menjadi Berhenti.");
  } catch {
    showSnackbar("Gagal memperbarui status email.");
  }
};

const openAddDialog = () => {
  newEmail.value = "";
  newSource.value = "Dashboard Admin";
  addError.value = "";
  addOpen.value = true;
};

const handleAddEmail = async () => {
  addError.value = "";
  if (!newEmail.value.trim()) {
    addError.value = "Email wajib diisi.";
    return;
  }
  adding.value = true;
  try {
    const response = await request<{ success: boolean; subscriber: NewsletterSubscriber }>("/api/admin/newsletter", {
      method: "POST",
      body: {
        email: newEmail.value.trim(),
        source: newSource.value.trim() || "Dashboard Admin",
      },
    });
    if (response?.subscriber) {
      subscribers.value = [response.subscriber, ...subscribers.value];
    }
    addOpen.value = false;
    showSnackbar("Email berhasil ditambahkan.");
  } catch (err: any) {
    addError.value = err?.data?.statusMessage || "Gagal menambahkan email.";
  } finally {
    adding.value = false;
  }
};

const exportCsv = () => {
  if (!filteredSubscribers.value.length) return;
  const header = ["Email", "Status", "Sumber", "Tanggal Daftar"];
  const rows = filteredSubscribers.value.map((item) => [
    `"${item.email.replaceAll('"', '""')}"`,
    `"${statusLabel(item.status)}"`,
    `"${(item.source || "-").replaceAll('"', '""')}"`,
    `"${formatDate(item.createdAt)}"`,
  ]);
  const csv = [header.join(","), ...rows.map((row) => row.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `newsletter-sabilajati-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showSnackbar("File CSV berhasil diunduh.");
};

const askDelete = (subscriber: NewsletterSubscriber) => {
  pendingDelete.value = subscriber;
  dialogOpen.value = true;
};

const deleteSubscriber = async () => {
  if (!pendingDelete.value) return;
  const target = pendingDelete.value;
  dialogOpen.value = false;
  try {
    await request(`/api/admin/newsletter/${encodeURIComponent(target.id)}`, { method: "DELETE" });
    subscribers.value = subscribers.value.filter((item) => item.id !== target.id);
    if (currentPage.value >= pageCount.value) {
      currentPage.value = Math.max(0, pageCount.value - 1);
    }
    showSnackbar("Email berhasil dihapus dari daftar newsletter.");
  } catch {
    showSnackbar("Email gagal dihapus.");
  } finally {
    pendingDelete.value = null;
  }
};

definePageMeta({ middleware: "auth", ssr: false });
onMounted(fetchSubscribers);
</script>

<template>
  <div class="dashboard-shell">
    <NavBarDash />
    <main class="dashboard-main">
      <div class="md-page">
        <header class="md-page-header">
          <div>
            <h2 class="md-page-title">Newsletter</h2>
            <p class="md-page-subtitle">
              <template v-if="loading">Memuat daftar email…</template>
              <template v-else>{{ filteredSubscribers.length }} email terdaftar</template>
            </p>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
            <button
              type="button"
              class="md-icon-button"
              aria-label="Muat ulang daftar email"
              :disabled="loading"
              @click="fetchSubscribers"
            >
              <Icon name="tabler:refresh" size="22" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="md-outlined-button"
              :disabled="loading || !filteredSubscribers.length"
              @click="exportCsv"
            >
              <Icon name="tabler:download" size="18" aria-hidden="true" />
              Ekspor CSV
            </button>
            <button type="button" class="md-filled-button" @click="openAddDialog">
              <Icon name="tabler:plus" size="18" aria-hidden="true" />
              Tambah email
            </button>
          </div>
        </header>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div class="md-search" style="margin-bottom:0;">
            <Icon name="tabler:search" size="18" aria-hidden="true" />
            <input
              v-model="search"
              type="search"
              aria-label="Cari email newsletter"
              placeholder="Cari alamat email atau sumber..."
            />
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

          <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter status email">
            <button
              type="button"
              class="md-chip"
              :class="statusFilter === 'all' ? 'md-chip-tonal' : ''"
              style="cursor:pointer;"
              @click="statusFilter = 'all'"
            >
              Semua ({{ subscribers.length }})
            </button>
            <button
              type="button"
              class="md-chip"
              :class="statusFilter === 'active' ? 'md-chip-tonal' : ''"
              style="cursor:pointer;"
              @click="statusFilter = 'active'"
            >
              Aktif ({{ activeCount }})
            </button>
            <button
              type="button"
              class="md-chip"
              :class="statusFilter === 'inactive' ? 'md-chip-error' : ''"
              style="cursor:pointer;"
              @click="statusFilter = 'inactive'"
            >
              Berhenti ({{ inactiveCount }})
            </button>
          </div>
        </div>

        <div v-if="loading" class="md-card p-4 space-y-3" role="status">
          <div v-for="n in 4" :key="n" class="flex items-center justify-between gap-4">
            <div class="sj-skeleton h-4 w-56" />
            <div class="sj-skeleton h-6 w-16 rounded-full" />
            <div class="sj-skeleton h-4 w-24 hidden sm:block" />
          </div>
          <span class="sr-only">Memuat daftar email newsletter</span>
        </div>

        <div v-else-if="loadError" class="md-card md-empty" role="alert">
          <div>
            <h3 class="md-title-medium" style="margin:0 0 6px;">Daftar email gagal dimuat</h3>
            <p class="md-body-medium" style="margin:0;">Periksa koneksi atau izin akses admin, lalu coba lagi.</p>
            <button type="button" class="md-tonal-button" style="margin-top:16px;" @click="fetchSubscribers">
              Coba lagi
            </button>
          </div>
        </div>

        <div v-else-if="!search.trim() && subscribers.length === 0" class="md-card md-empty">
          <div>
            <Icon name="tabler:mail-off" size="48" aria-hidden="true" />
            <h3 class="md-title-medium" style="margin:12px 0 4px;">Belum ada email terdaftar</h3>
            <p class="md-body-medium" style="margin:0;">Email pelanggan yang mendaftar newsletter akan tampil di sini.</p>
          </div>
        </div>

        <div v-else-if="search.trim() && filteredSubscribers.length === 0" class="md-card md-empty">
          <div>
            <h3 class="md-title-medium" style="margin:0 0 4px;">Email tidak ditemukan</h3>
            <p class="md-body-medium" style="margin:0;">Coba kata kunci lain atau hapus pencarian.</p>
            <button type="button" class="md-text-button" style="margin-top:12px;" @click="search = ''">
              Hapus pencarian
            </button>
          </div>
        </div>

        <template v-else>
          <div class="md-table-wrap">
            <table class="md-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Sumber</th>
                  <th>Tanggal Daftar</th>
                  <th style="text-align:right;">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in visibleSubscribers" :key="item.id">
                  <td>
                    <span class="md-body-large" style="font-weight:500;">{{ item.email }}</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      class="md-chip"
                      :class="isInactive(item.status) ? 'md-chip-error' : 'md-chip-tonal'"
                      :aria-label="`Ubah status ${item.email}`"
                      style="cursor:pointer;"
                      @click="toggleStatus(item)"
                    >
                      {{ statusLabel(item.status) }}
                    </button>
                  </td>
                  <td>{{ item.source || "Website" }}</td>
                  <td>{{ formatDate(item.createdAt) }}</td>
                  <td style="text-align:right;white-space:nowrap;">
                    <button
                      type="button"
                      class="md-icon-button"
                      :aria-label="`Salin ${item.email}`"
                      @click="copyEmail(item.email)"
                    >
                      <Icon name="tabler:copy" size="20" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="md-icon-button-destructive"
                      :aria-label="`Hapus ${item.email}`"
                      @click="askDelete(item)"
                    >
                      <Icon name="tabler:trash" size="20" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <section class="md-card md-product-cards" style="padding:0;gap:0;">
            <ul class="md-list">
              <li v-for="item in visibleSubscribers" :key="item.id" class="md-list-item">
                <div class="md-home-link-icon" aria-hidden="true">
                  <Icon name="tabler:mail" size="20" />
                </div>
                <div class="md-list-item-copy">
                  <div class="md-list-item-title">{{ item.email }}</div>
                  <div class="md-list-item-subtitle">
                    {{ statusLabel(item.status) }} · {{ formatDate(item.createdAt) }}
                  </div>
                </div>
                <div style="display:flex;align-items:center;">
                  <button
                    type="button"
                    class="md-icon-button"
                    :aria-label="`Ubah status ${item.email}`"
                    @click="toggleStatus(item)"
                  >
                    <Icon :name="isInactive(item.status) ? 'tabler:user-check' : 'tabler:user-off'" size="20" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    class="md-icon-button"
                    :aria-label="`Salin ${item.email}`"
                    @click="copyEmail(item.email)"
                  >
                    <Icon name="tabler:copy" size="20" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    class="md-icon-button-destructive"
                    :aria-label="`Hapus ${item.email}`"
                    @click="askDelete(item)"
                  >
                    <Icon name="tabler:trash" size="20" aria-hidden="true" />
                  </button>
                </div>
              </li>
            </ul>
          </section>

          <nav v-if="pageCount > 1" class="md-pagination" aria-label="Pagination newsletter">
            <button
              type="button"
              class="md-outlined-button"
              :disabled="currentPage === 0"
              @click="currentPage -= 1"
            >
              Sebelumnya
            </button>
            <span aria-live="polite">Halaman {{ currentPage + 1 }} dari {{ pageCount }}</span>
            <button
              type="button"
              class="md-outlined-button"
              :disabled="currentPage >= pageCount - 1"
              @click="currentPage += 1"
            >
              Berikutnya
            </button>
          </nav>
        </template>
      </div>
    </main>

    <dialog ref="addDialogRef" class="md-dialog" @cancel="addOpen = false">
      <h2>Tambah email newsletter</h2>
      <form style="display:grid;gap:14px;" @submit.prevent="handleAddEmail">
        <div class="md-text-field">
          <label for="new-newsletter-email">Alamat email</label>
          <input id="new-newsletter-email" v-model="newEmail" type="email" placeholder="nama@email.com" required />
        </div>
        <div class="md-text-field">
          <label for="new-newsletter-source">Sumber</label>
          <input id="new-newsletter-source" v-model="newSource" type="text" placeholder="Dashboard Admin" />
        </div>
        <p v-if="addError" class="md-field-error" role="alert">{{ addError }}</p>
        <div class="md-dialog-actions" style="margin-top:8px;">
          <button type="button" class="md-text-button" @click="addOpen = false">Batal</button>
          <button type="submit" class="md-filled-button" :disabled="adding">
            <span v-if="adding" class="md-loading" aria-hidden="true" />
            <span v-else>Simpan</span>
          </button>
        </div>
      </form>
    </dialog>

    <ConfirmDialog
      :open="dialogOpen"
      title="Hapus email newsletter?"
      :message="pendingDelete ? `Email “${pendingDelete.email}” akan dihapus dari daftar newsletter.` : ''"
      @confirm="deleteSubscriber"
      @cancel="dialogOpen = false"
    />
    <AppSnackbar :visible="snackbar.visible" :message="snackbar.message" />
  </div>
</template>
