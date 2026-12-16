import admin from "firebase-admin";
import { cachedFirestore, setPublicCacheHeaders } from "../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  try {
    const id = event.context.params?.id;
    if (!id) {
      return { success: false, error: "Product ID is required" };
    }

    const db = admin.firestore();
    const result = await cachedFirestore(`products:detail:${id}`, 3600, async () => {
      const productDoc = await db.collection("products").doc(id).get();
      if (!productDoc.exists) {
        return null;
      }
      return {
        id: productDoc.id,
        ...productDoc.data(),
      };
    });

    if (!result) {
      return { success: false, error: "Product not found" };
    }

    setPublicCacheHeaders(event, 3600);
    return { success: true, product: result };
  } catch (error: any) {
    console.error("Error fetching product:", error);
    return { success: false, error: error.message };
  }
});
