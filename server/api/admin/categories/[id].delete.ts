import { createError } from "h3";
import admin from "firebase-admin";
import { requireAdmin } from "../../../utils/admin-auth";
import { recordAdminAuditLog } from "../../../utils/audit-log";
import { invalidateCategoryCache } from "../../../utils/firestore-cache";

export default defineEventHandler(async (event) => {
  const adminUser = await requireAdmin(event);
  const id = event.context.params?.id;
  if (!id) throw createError({ statusCode: 400, statusMessage: "ID kategori wajib diisi" });

  const docRef = admin.firestore().collection("categories").doc(id);
  const current = await docRef.get();
  if (!current.exists) throw createError({ statusCode: 404, statusMessage: "Kategori tidak ditemukan" });
  await docRef.delete();
  await invalidateCategoryCache();
  await recordAdminAuditLog({
    action: "delete",
    resource: "category",
    resourceId: id,
    adminUid: adminUser.uid,
    adminEmail: adminUser.email,
    details: { name: current.data()?.name || null },
  });
  return { success: true, id };
});
