export default defineNuxtRouteMiddleware(async () => {
  if (import.meta.server) return;

  const config = useRuntimeConfig();
  const adminEmail = config.public.adminEmail?.toLowerCase();
  const auth = await useFirebaseAuth()();

  if (!auth) {
    console.error("Firebase auth is not initialized.");
    return navigateTo("/");
  }

  await auth.authStateReady();
  const user = auth.currentUser;

  if (!user) return navigateTo("/");

  try {
    if (user.email?.toLowerCase() !== adminEmail) {
      const { signOut } = await import("firebase/auth");
      await signOut(auth);
      return navigateTo("/");
    }

    const { enforceExpiry } = useAdminSession();
    if (!(await enforceExpiry(user.metadata.lastSignInTime))) {
      return navigateTo("/");
    }
  } catch (error) {
    console.error("Failed to verify admin session:", error);
    return navigateTo("/");
  }
});