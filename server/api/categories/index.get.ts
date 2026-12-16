import { defineEventHandler } from "h3";
import admin from "firebase-admin";
import { cachedFirestore, setPublicCacheHeaders } from "../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  const db = admin.firestore();

  try {
    const categories = await cachedFirestore("categories", 3600, async () => {
      const categoriesSnapshot = await db.collection("categories").get();
      return categoriesSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
    });

    setPublicCacheHeaders(event, 3600);
    return { success: true, categories };
  } catch (error: any) {
    console.error("Error fetching categories:", error);
    return { success: false, error: error.message };
  }
});
