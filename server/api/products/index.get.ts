import { defineEventHandler, getQuery } from "h3";
import admin from "firebase-admin";
import { cachedFirestore, setPublicCacheHeaders } from "../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  const db = admin.firestore();
  const query = getQuery(event);
  const page = Math.max(1, parseInt(query.page as string) || 1);
  const perPage = Math.min(50, Math.max(1, parseInt(query.perPage as string) || 6));

  try {
    const result = await cachedFirestore(`products:list:${page}:${perPage}`, 3600, async () => {
      const offset = (page - 1) * perPage;
      const productsRef = db.collection("products").orderBy("createdAt", "desc");
      const [countSnap, querySnapshot] = await Promise.all([
        productsRef.count().get(),
        productsRef.offset(offset).limit(perPage).get(),
      ]);

      const totalProducts = countSnap.data().count;
      const products = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      return {
        success: true,
        products,
        totalProducts,
        totalPages: Math.ceil(totalProducts / perPage),
      };
    });

    setPublicCacheHeaders(event, 3600);
    return result;
  } catch (error: any) {
    console.error("Error fetching products:", error);
    return { success: false, error: error.message };
  }
});
