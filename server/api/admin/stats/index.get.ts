import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { cachedFirestore } from "../../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = admin.firestore();
  const stats = await cachedFirestore("stats", 300, async () => {
    const [productsSnap, categoriesSnap, slidersSnap, newsletterTotalSnap, newsletterInactiveSnap] =
      await Promise.all([
        db.collection("products").count().get(),
        db.collection("categories").count().get(),
        db.collection("sliders").count().get(),
        db.collection("newsletters").count().get(),
        db
          .collection("newsletters")
          .where("status", "in", ["unsubscribed", "inactive"])
          .count()
          .get(),
      ]);

    const newsletters = newsletterTotalSnap.data().count;
    const inactiveCount = newsletterInactiveSnap.data().count;

    return {
      products: productsSnap.data().count,
      categories: categoriesSnap.data().count,
      sliders: slidersSnap.data().count,
      newsletters,
      newsletterActive: Math.max(0, newsletters - inactiveCount),
    };
  });

  return {
    success: true,
    stats,
  };
});
