export default defineNuxtRouteMiddleware(async () => {
  if (import.meta.server) return navigateTo("/");

  const config = useRuntimeConfig();
  const adminEmail = config.public.adminEmail?.toLowerCase();
  const auth = await useFirebaseAuth()();

  if (!auth) {
    console.error("Firebase auth is not initialized.");
    return navigateTo("/");
  }

  return new Promise((resolve) => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (!user) {
        unsubscribe();
        resolve(navigateTo("/"));
        return;
      }

      try {
        if (user.email?.toLowerCase() !== adminEmail) {
          const { signOut } = await import("firebase/auth");
          await signOut(auth);
          unsubscribe();
          resolve(navigateTo("/"));
          return;
        }
      } catch (error) {
        console.error("Failed to verify admin access:", error);
        unsubscribe();
        resolve(navigateTo("/"));
        return;
      }

      unsubscribe();
      resolve();
    });
  });
});