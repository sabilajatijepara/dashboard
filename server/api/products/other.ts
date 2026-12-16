import admin from "firebase-admin";
import { cachedFirestore, setPublicCacheHeaders } from "../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  try {
    const { id } = getQuery(event);
    const db = admin.firestore();

    const pool = await cachedFirestore("products:other", 3600, async () => {
      const snapshot = await db.collection("products").limit(12).get();
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    });

    const filtered = pool.filter((item) => item.id !== id);
    setPublicCacheHeaders(event, 1800);
    return {
      success: true,
      products: filtered.sort(() => Math.random() - 0.5).slice(0, 4),
    };
  } catch (error: any) {
    console.error("Error fetching other products:", error);
    return { success: false, error: error.message };
  }
});
