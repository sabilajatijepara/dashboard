import admin from "firebase-admin";
import { cachedFirestore, setPublicCacheHeaders } from "../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  const db = admin.firestore();

  const items = await cachedFirestore("products:sitemap", 21600, async () => {
    const totalDocs = await db
      .collection("products")
      .orderBy("createdAt", "desc")
      .select("name", "image", "price", "description", "category")
      .get();

    return totalDocs.docs.map((doc) => ({
      id: doc.id,
      name: doc.data().name,
      image: doc.data().image,
      price: doc.data().price,
      description: doc.data().description,
      category: doc.data().category,
    }));
  });

  setPublicCacheHeaders(event, 21600);
  return items;
});
