<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import NavBarDash from "../../../components/NavBarDash";

interface AuditLogItem {
  id: string;
  action: "create" | "update" | "delete" | "bulk_delete" | string | null;
  resource: "product" | "category" | "slider" | "newsletter" | string | null;
  resourceId: string | null;
  adminEmail: string | null;
  details: Record<string, unknown> | null;
  createdAt: string | null;
}

const { request } = useAdminApi();

const logs = ref<AuditLogItem[]>([]);
const loading = ref(true);
const loadError = ref(false);
const search = ref("");
const resourceFilter = ref<"all" | "product" | "category" | "slider" | "newsletter">("all");

const resourceTabs = [
  { key: "all" as const, label: "Semua" },
  { key: "product" as const, label: "Produk" },
  { key: "category" as const, label: "Kategori" },
  { key: "slider" as const, label: "Slider" },
  { key: "newsletter" as const, label: "Newsletter" },
];

const actionMeta = (action: string | null) => {
  switch (action) {
    case "create":
      return { label: "Tambah", cls: "md-chip-tonal" };
    case "update":
      return { label: "Edit", cls: "" };
    case "delete":
    case "bulk_delete":
      return { label: action === "bulk_delete" ? "Hapus Massal" : "Hapus", cls: "md-chip-error" };
    default:
      return { label: action || "-", cls: "" };
  }
};

const resourceLabel = (resource: string | null) => {
  switch (resource) {
    case "product":
      return "Produk";
    case "category":
      return "Kategori";
    case "slider":
      return "Slider";
    case "newsletter":
      return "Newsletter";
    default:
      return resource || "-";
  }
};

const formatDetails = (log: AuditLogItem) => {
  const details = log.details || {};
  if (typeof details.name === "string" && details.name) return details.name;
  if (typeof details.email === "string" && details.email) return details.email;
  if (typeof details.title === "string" && details.title) return details.title;
  if (typeof details.count === "number") return `${details.count} item dihapus`;
  if (log.resourceId) return `ID: ${log.resourceId}`;
  return "-";
};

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

const fetchLogs = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const response = await request<{ success: boolean; logs: AuditLogItem[] }>("/api/admin/audit-logs?limit=100");
    logs.value = response?.logs || [];
  } catch {
    loadError.value = true;
    logs.value = [];
  } finally {
    loading.value = false;
  }
};

const filteredLogs = computed(() => {
  const term = search.value.trim().toLowerCase();
  return logs.value.filter((item) => {
    if (resourceFilter.value !== "all" && item.resource !== resourceFilter.value) return false;
    if (!term) return true;
    return [
      item.action,
      item.resource,
      item.resourceId,
      item.adminEmail,
      formatDetails(item),
    ]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(term));
  });
});

definePageMeta({ middleware: "auth", ssr: false });
onMounted(fetchLogs);
</script>

<template>
  <div class="dashboard-shell">
    <NavBarDash />
    <main class="dashboard-main">
      <div class="md-page space-y-5">
        <header class="md-page-header" style="margin-bottom:0;">
          <div>
            <h1 class="md-page-title">Audit Log</h1>
            <p class="md-page-subtitle">
              <template v-if="loading">Memuat riwayat aktivitas admin…</template>
              <template v-else>{{ filteredLogs.length }} aktivitas tercatat</template>
            </p>
          </div>
          <button
            type="button"
            class="md-outlined-button"
            :disabled="loading"
            @click="fetchLogs"
          >
            <Icon name="tabler:refresh" size="18" :class="{ 'animate-spin': loading }" aria-hidden="true" />
            <span>Segarkan</span>
          </button>
        </header>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="md-search">
            <Icon name="tabler:search" size="18" aria-hidden="true" />
            <input
              v-model="search"
              type="search"
              aria-label="Cari audit log"
              placeholder="Cari nama produk, email, atau aksi..."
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

          <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter modul">
            <button
              v-for="tab in resourceTabs"
              :key="tab.key"
              type="button"
              class="md-chip"
              :class="resourceFilter === tab.key ? 'md-chip-tonal' : ''"
              style="cursor:pointer;"
              @click="resourceFilter = tab.key"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <div v-if="loading" class="md-card p-4 space-y-3" role="status">
          <div v-for="n in 5" :key="n" class="flex items-center justify-between gap-4">
            <div class="sj-skeleton h-6 w-20 rounded-full" />
            <div class="sj-skeleton h-4 w-48 flex-1" />
            <div class="sj-skeleton h-4 w-32 hidden sm:block" />
          </div>
          <span class="sr-only">Memuat audit log</span>
        </div>

        <div v-else-if="loadError" class="md-card md-empty" role="alert">
          <div>
            <h2 style="margin:0 0 4px;">Audit log gagal dimuat</h2>
            <p>Periksa koneksi, lalu coba muat ulang.</p>
            <button type="button" class="md-tonal-button" style="margin-top:8px;" @click="fetchLogs">Coba lagi</button>
          </div>
        </div>

        <div v-else-if="filteredLogs.length === 0" class="md-card md-empty">
          <div>
            <Icon name="tabler:history-off" size="44" aria-hidden="true" />
            <h2 style="margin:12px 0 4px;">Belum ada aktivitas</h2>
            <p>Perubahan produk, kategori, slider, dan newsletter akan tercatat di sini.</p>
          </div>
        </div>

        <template v-else>
          <div class="md-table-wrap">
            <table class="md-table">
              <thead>
                <tr>
                  <th>Aksi</th>
                  <th>Modul</th>
                  <th>Detail</th>
                  <th>Admin</th>
                  <th>Waktu</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="log in filteredLogs" :key="log.id">
                  <td>
                    <span class="md-chip" :class="actionMeta(log.action).cls">
                      {{ actionMeta(log.action).label }}
                    </span>
                  </td>
                  <td><strong>{{ resourceLabel(log.resource) }}</strong></td>
                  <td>
                    <div class="font-medium">{{ formatDetails(log) }}</div>
                    <div v-if="log.resourceId" class="text-xs" style="color:var(--md-sys-color-on-surface-variant);">
                      ID: {{ log.resourceId }}
                    </div>
                  </td>
                  <td>{{ log.adminEmail || "-" }}</td>
                  <td style="white-space:nowrap;">{{ formatDate(log.createdAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="md-product-cards">
            <article v-for="log in filteredLogs" :key="log.id" class="md-product-card">
              <div class="flex items-center justify-between gap-2">
                <span class="md-chip" :class="actionMeta(log.action).cls">
                  {{ actionMeta(log.action).label }}
                </span>
                <span class="text-xs font-semibold" style="color:var(--md-sys-color-on-surface-variant);">
                  {{ resourceLabel(log.resource) }}
                </span>
              </div>
              <div>
                <strong class="block text-sm">{{ formatDetails(log) }}</strong>
                <span class="block text-xs mt-0.5" style="color:var(--md-sys-color-on-surface-variant);">
                  {{ log.adminEmail || "-" }} · {{ formatDate(log.createdAt) }}
                </span>
              </div>
            </article>
          </div>
        </template>
      </div>
    </main>
  </div>
</template>
