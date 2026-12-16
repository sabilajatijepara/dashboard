import { createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { cleanupCloudinaryImages } from "../../../utils/cloudinary-cleanup";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import { invalidateSliderCache } from "../../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);
  const id = event.context.params?.id;
  if (!id) throw createError({ statusCode: 400, statusMessage: "ID slider wajib diisi" });

  const docRef = admin.firestore().collection("sliders").doc(id);
  const current = await docRef.get();
  if (!current.exists) throw createError({ statusCode: 404, statusMessage: "Slider tidak ditemukan" });

  const data = current.data() || {};
  await docRef.delete();
  await invalidateSliderCache();
  const cloudinary = await cleanupCloudinaryImages([data.imageURL]);
  await recordAdminAuditLog({
    action: "delete",
    resource: "slider",
    resourceId: id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { title: data.title || null, cleanedImages: cloudinary.deleted.length },
  });

  return { success: true, id, cloudinary };
});
