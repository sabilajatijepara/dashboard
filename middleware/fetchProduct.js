export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return;

  const productId = to.params.id;
  const db = await useFirebaseDb()();
  const { doc, getDoc } = await import("firebase/firestore");
  const productDoc = await getDoc(doc(db, "products", productId));
  if (!productDoc.exists()) {
    return navigateTo("/404"); // Arahkan ke halaman 404 jika produk tidak ditemukan
  }
});