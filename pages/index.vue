<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "#app";

const email = ref("");
const password = ref("");
const showPassword = ref(false);
const error = ref("");
const isLoading = ref(false);
const router = useRouter();
const config = useRuntimeConfig();
const adminEmail = config.public.adminEmail?.toLowerCase();
const getAuth = useFirebaseAuth();

const handleLogin = async () => {
  if (!email.value.trim() || !password.value.trim()) {
    error.value = "Email dan password wajib diisi.";
    return;
  }
  isLoading.value = true;
  error.value = "";
  try {
    const auth = await getAuth();
    const { browserLocalPersistence, setPersistence, signInWithEmailAndPassword, signOut } = await import("firebase/auth");
    await setPersistence(auth, browserLocalPersistence);
    const { user } = await signInWithEmailAndPassword(auth, email.value.trim(), password.value);
    if (user.email?.toLowerCase() !== adminEmail) {
      await signOut(auth);
      error.value = "Akun ini tidak memiliki akses admin.";
      return;
    }
    await router.push("/dashboard");
  } catch (loginError) {
    error.value = loginError instanceof Error &&
      "code" in loginError &&
      loginError.code === "auth/too-many-requests"
      ? "Terlalu banyak percobaan masuk. Tunggu sebentar lalu coba lagi."
      : "Login gagal. Periksa email dan password Anda.";
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <main class="min-h-screen grid place-items-center p-5 sm:p-8" style="background: var(--md-sys-color-surface);">
    <section
      class="w-full max-w-[420px] rounded-3xl p-7 sm:p-9"
      style="background: var(--md-sys-color-surface-container-lowest); border: 1px solid var(--md-sys-color-outline-variant); box-shadow: 0 12px 32px -12px rgba(28, 25, 23, 0.08);"
      aria-labelledby="login-title"
    >
      <div class="flex items-center gap-3 mb-6">
        <div
          class="w-11 h-11 rounded-2xl grid place-items-center shrink-0"
          style="background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container);"
        >
          <Icon name="tabler:armchair-2" size="22" aria-hidden="true" />
        </div>
        <div>
          <span class="block text-sm font-bold tracking-tight" style="color: var(--md-sys-color-on-surface);">Sabilajati Jepara</span>
          <span class="block text-xs" style="color: var(--md-sys-color-on-surface-variant);">Admin Console</span>
        </div>
      </div>

      <h1 id="login-title" class="text-2xl sm:text-3xl font-bold tracking-tight" style="color: var(--md-sys-color-on-surface);">
        Masuk ke <span style="color: var(--md-sys-color-primary);">Dashboard</span>
      </h1>
      <p class="mt-1.5 text-sm" style="color: var(--md-sys-color-on-surface-variant);">
        Kelola produk, kategori, slider, dan newsletter Sabilajati.
      </p>

      <form class="grid gap-4 mt-6" @submit.prevent="handleLogin">
        <div class="md-text-field">
          <label for="email">Email</label>
          <input id="email" v-model="email" type="email" autocomplete="email" placeholder="nama@email.com" required />
        </div>
        <div class="md-text-field">
          <label for="password">Password</label>
          <div class="relative">
            <input
              id="password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="Masukkan password"
              style="padding-right: 46px;"
              required
            />
            <button
              type="button"
              class="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg grid place-items-center transition"
              style="color: var(--md-sys-color-on-surface-variant); border: 0; background: transparent;"
              :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
              @click="showPassword = !showPassword"
            >
              <Icon :name="showPassword ? 'tabler:eye-off' : 'tabler:eye'" size="18" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p v-if="error" class="md-field-error" role="alert">{{ error }}</p>

        <button
          type="submit"
          class="mt-2 h-11 rounded-full font-semibold text-sm text-white bg-amber-800 hover:bg-amber-900 transition flex items-center justify-center gap-2 disabled:opacity-50"
          :disabled="isLoading"
        >
          <span v-if="isLoading" class="md-loading" aria-label="Sedang masuk" />
          <template v-else>
            <span>Masuk</span>
            <Icon name="tabler:arrow-right" size="16" aria-hidden="true" />
          </template>
        </button>
      </form>
    </section>
  </main>
</template>
