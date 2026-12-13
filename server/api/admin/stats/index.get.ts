import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = admin.firestore();
  const [productsSnap, categoriesSnap, slidersSnap, newsletterSnap] = await Promise.all([
    db.collection("products").count().get(),
    db.collection("categories").count().get(),
    db.collection("sliders").count().get(),
    db.collection("newsletters").get(),
  ]);

  let newsletterActive = 0;
  for (const doc of newsletterSnap.docs) {
    const data = doc.data() || {};
    const status = String(data.status || (data.active === false ? "unsubscribed" : "subscribed")).toLowerCase();
    if (status !== "unsubscribed" && status !== "inactive") {
      newsletterActive += 1;
    }
  }

  return {
    success: true,
    stats: {
      products: productsSnap.data().count,
      categories: categoriesSnap.data().count,
      sliders: slidersSnap.data().count,
      newsletters: newsletterSnap.size,
      newsletterActive,
    },
  };
});
