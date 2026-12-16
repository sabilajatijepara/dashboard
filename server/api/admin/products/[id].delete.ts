import { createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { cleanupCloudinaryImages } from "../../../utils/cloudinary-cleanup";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import { invalidateProductCache } from "../../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);
  const id = event.context.params?.id;
  if (!id) throw createError({ statusCode: 400, statusMessage: "ID produk wajib diisi" });

  const db = admin.firestore();
  const docRef = db.collection("products").doc(id);
  const current = await docRef.get();
  if (!current.exists) throw createError({ statusCode: 404, statusMessage: "Produk tidak ditemukan" });

  const data = current.data() || {};
  const imageUrls: unknown[] = Array.isArray(data.imageURL) ? [...data.imageURL] : [];
  if (Array.isArray(data.variants)) {
    for (const v of data.variants) {
      if (v && typeof v === "object" && "imageURL" in v && v.imageURL) {
        imageUrls.push(v.imageURL);
      }
    }
  }

  await docRef.delete();
  await invalidateProductCache();
  const cloudinary = await cleanupCloudinaryImages(imageUrls);
  await recordAdminAuditLog({
    action: "delete",
    resource: "product",
    resourceId: id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { name: data.name || null, cleanedImages: cloudinary.deleted.length },
  });

  return { success: true, id, cloudinary };
});
