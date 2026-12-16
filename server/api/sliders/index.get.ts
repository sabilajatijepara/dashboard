import { defineEventHandler } from "h3";
import admin from "firebase-admin";
import { cachedFirestore, setPublicCacheHeaders } from "../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  const db = admin.firestore();

  try {
    const slides = await cachedFirestore("sliders", 3600, async () => {
      const slidersSnapshot = await db.collection("sliders").orderBy("order").get();
      return slidersSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
    });

    setPublicCacheHeaders(event, 3600);
    return { success: true, slides };
  } catch (error: any) {
    console.error("Error fetching slides:", error);
    return { success: false, error: error.message };
  }
});
