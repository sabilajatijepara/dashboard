<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "#app";

const email = ref("");
const password = ref("");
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
  <main style="min-height:100vh;display:grid;place-items:center;padding:24px;background:var(--md-surface-container-low);">
    <section class="md-card md-card-filled" style="width:min(440px,100%);padding:32px;" aria-labelledby="login-title">
      <div style="width:56px;height:56px;border-radius:18px;background:var(--md-primary-container);color:var(--md-on-primary-container);display:grid;place-items:center;margin-bottom:24px;">
        <Icon name="tabler:lock" size="28" />
      </div>
      <h1 id="login-title" class="md-page-title" style="font-size:32px;">Masuk</h1>
      <p class="md-page-subtitle">Kelola konten dashboard Sabilajati.</p>
      <form style="display:grid;gap:16px;margin-top:24px;" @submit.prevent="handleLogin">
        <div class="md-text-field">
          <label for="email">Email</label>
          <input id="email" v-model="email" type="email" autocomplete="email" placeholder="nama@email.com" required />
        </div>
        <div class="md-text-field">
          <label for="password">Password</label>
          <input id="password" v-model="password" type="password" autocomplete="current-password" placeholder="Masukkan password" required />
        </div>
        <p v-if="error" class="md-field-error" role="alert">{{ error }}</p>
        <button type="submit" class="md-filled-button" :disabled="isLoading">
          <span v-if="isLoading" class="md-loading" aria-label="Sedang masuk" />
          <span v-else>Masuk</span>
        </button>
      </form>
    </section>
  </main>
</template>
